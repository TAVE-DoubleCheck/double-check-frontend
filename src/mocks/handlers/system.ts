import { http, HttpResponse } from 'msw';
import { MOCK_SYSTEM_DATE } from '@/hooks/useSystemDate';
import {
  advanceMockClock,
  loadSystem,
  MOCK_CONTRACT_COUNT,
  runMockReconciliation,
  saveSystem,
  sumMockCounts,
  type AdvanceResult,
} from '@/mocks/data/system';
import {
  apiPath,
  errorResponse,
  forbidden,
  getMockUser,
  unauthorized,
  withDelay,
} from '@/mocks/utils';
import type {
  ClockAdvanceRequest,
  ClockAdvanceResponse,
  ClockResponse,
  DailyWorkItem,
  DailyWorkRun,
  IngestLog,
  PageResponse,
  ReconciliationMismatch,
  ReconciliationSummary,
} from '@/types/adminSystem';
import { addDays, addMonths } from '@/utils/date';

/** 시스템 관리(11) 목업. 경로·에러 코드는 백엔드 AdminClock·AdminReconciliation·AdminBatch와 같아요. */
const rejectUnlessStaff = (request: Request) => {
  const user = getMockUser(request);
  if (!user) return unauthorized();
  return user.role === 'STAFF' ? null : forbidden();
};

const paginate = <T>(all: T[], request: Request): PageResponse<T> => {
  const search = new URL(request.url).searchParams;
  const page = Number(search.get('page') ?? 0);
  const size = Number(search.get('size') ?? 20);
  return { items: all.slice(page * size, (page + 1) * size), page, size, total: all.length };
};

const toSummary = (run: ReturnType<typeof runMockReconciliation>): ReconciliationSummary => {
  const { mismatches, ...summary } = run;
  return { ...summary, mismatchCount: mismatches.length };
};

const toRun = (run: DailyWorkRun & { items?: DailyWorkItem[] }): DailyWorkRun => {
  const copy = { ...run };
  delete copy.items;
  return copy;
};

const failureResponse = (
  from: string,
  targetDate: string,
  { failedDate, runId, batchRunId }: Extract<AdvanceResult, { isFailed: true }>,
) =>
  HttpResponse.json(
    {
      code: 'RECONCILIATION_FAILED',
      message: '장부 검사 불일치로 날짜 이동을 중단했습니다.',
      details: {
        from,
        targetDate,
        failedDate,
        stoppedAt: addDays(failedDate, -1),
        batchRunId,
        runId,
      },
    },
    { status: 409 },
  );

export const systemHandlers = [
  http.get(apiPath('/api/admin/clock'), async ({ request }) => {
    await withDelay();
    return (
      rejectUnlessStaff(request) ??
      HttpResponse.json<ClockResponse>({ businessDate: MOCK_SYSTEM_DATE })
    );
  }),

  http.post(apiPath('/api/admin/clock/advance'), async ({ request }) => {
    await withDelay();
    const rejected = rejectUnlessStaff(request);
    if (rejected) return rejected;

    const { from, days, months } = (await request.json()) as ClockAdvanceRequest;
    if (!from || (days === undefined) === (months === undefined)) {
      return errorResponse(400, 'VALIDATION_ERROR', 'days 또는 months 중 하나만 입력하세요');
    }
    const target = days !== undefined ? addDays(from, days) : addMonths(from, months ?? 0);
    if (MOCK_SYSTEM_DATE < from || MOCK_SYSTEM_DATE > target) {
      return errorResponse(
        409,
        'CLOCK_ADVANCE_CONFLICT',
        '현재 업무 날짜와 이동 요청이 맞지 않습니다. 날짜를 다시 조회하세요.',
      );
    }
    const result = advanceMockClock(target);
    if (result.isFailed) return failureResponse(from, target, result);
    return HttpResponse.json<ClockAdvanceResponse>({
      from,
      to: target,
      counts: sumMockCounts(from, target),
    });
  }),

  http.get(apiPath('/api/admin/reconciliation'), async ({ request }) => {
    await withDelay();
    const rejected = rejectUnlessStaff(request);
    if (rejected) return rejected;
    const latest = loadSystem().reconciliations.at(-1);
    return latest
      ? HttpResponse.json(toSummary(latest))
      : errorResponse(404, 'RECONCILIATION_RUN_NOT_FOUND', '아직 장부 검사 기록이 없습니다.');
  }),

  http.post(apiPath('/api/admin/reconciliation/run'), async ({ request }) => {
    await withDelay();
    return rejectUnlessStaff(request) ?? HttpResponse.json(toSummary(runMockReconciliation()));
  }),

  http.get(apiPath('/api/admin/reconciliation/contracts'), async ({ request }) => {
    await withDelay();
    const rejected = rejectUnlessStaff(request);
    if (rejected) return rejected;
    // 화면은 total만 써요
    const onlyMismatch = new URL(request.url).searchParams.get('onlyMismatch') === 'true';
    return HttpResponse.json({
      items: [],
      page: 0,
      size: 1,
      total: onlyMismatch ? 0 : MOCK_CONTRACT_COUNT,
    });
  }),

  http.get(
    apiPath('/api/admin/reconciliation/runs/:runId/mismatches'),
    async ({ request, params }) => {
      await withDelay();
      const rejected = rejectUnlessStaff(request);
      if (rejected) return rejected;
      const found = loadSystem().reconciliations.find(
        ({ runId }) => runId === Number(params.runId),
      );
      return found
        ? HttpResponse.json<PageResponse<ReconciliationMismatch>>(
            paginate(found.mismatches, request),
          )
        : errorResponse(404, 'RECONCILIATION_RUN_NOT_FOUND', '장부 검사 기록이 없습니다.');
    },
  ),

  http.get(apiPath('/api/admin/batch/runs'), async ({ request }) => {
    await withDelay();
    const rejected = rejectUnlessStaff(request);
    if (rejected) return rejected;
    const end = addDays(MOCK_SYSTEM_DATE, 1);
    const start = addDays(end, -30);
    const runs = loadSystem()
      .runs.filter(({ date }) => date >= start && date <= end)
      .reverse()
      .map(toRun);
    return HttpResponse.json(paginate(runs, request));
  }),

  http.get(apiPath('/api/admin/batch/runs/:date/items'), async ({ request, params }) => {
    await withDelay();
    const rejected = rejectUnlessStaff(request);
    if (rejected) return rejected;
    const runId = new URL(request.url).searchParams.get('runId');
    const found = loadSystem()
      .runs.filter((run) => run.date === params.date && (!runId || run.runId === Number(runId)))
      .at(-1);
    return found
      ? HttpResponse.json(paginate(found.items, request))
      : errorResponse(404, 'BATCH_RUN_NOT_FOUND', '하루 처리 이력이 없습니다.');
  }),

  http.post(apiPath('/api/admin/batch/runs/:date/retry'), async ({ request, params }) => {
    await withDelay();
    const rejected = rejectUnlessStaff(request);
    if (rejected) return rejected;
    const date = String(params.date);
    const attempts = loadSystem().runs.filter((run) => run.date === date);
    if (attempts.length === 0) {
      return errorResponse(404, 'BATCH_RUN_NOT_FOUND', '하루 처리 이력이 없습니다.');
    }
    const succeeded = attempts.find(({ status }) => status === 'SUCCEEDED');
    if (succeeded) return HttpResponse.json(toRun(succeeded));
    if (date !== addDays(MOCK_SYSTEM_DATE, 1)) {
      return errorResponse(
        409,
        'BATCH_RETRY_NOT_ALLOWED',
        '현재 업무 날짜의 다음 날만 다시 시도할 수 있습니다.',
      );
    }
    const result = advanceMockClock(date);
    if (result.isFailed) return failureResponse(addDays(date, -1), date, result);
    return HttpResponse.json(toRun(loadSystem().runs.at(-1)!));
  }),

  http.get(apiPath('/api/admin/ingest'), async ({ request }) => {
    await withDelay();
    return rejectUnlessStaff(request) ?? HttpResponse.json<IngestLog[]>(loadSystem().ingest);
  }),

  /* 다시 적재: 실행 시각만 바뀌고 행 수는 그대로 */
  http.post(apiPath('/api/admin/ingest'), async ({ request }) => {
    await withDelay();
    const rejected = rejectUnlessStaff(request);
    if (rejected) return rejected;
    const store = loadSystem();
    const startedAt = new Date().toISOString();
    store.ingest = store.ingest.map((log) => ({ ...log, startedAt }));
    saveSystem(store);
    return HttpResponse.json<IngestLog[]>(store.ingest);
  }),
];
