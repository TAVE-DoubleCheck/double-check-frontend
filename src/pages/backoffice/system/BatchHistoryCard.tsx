import { useState } from 'react';
import { getErrorMessage } from '@/api/client';
import { Button } from '@/components/common/Button';
import { Card, CardTitle } from '@/components/common/Card';
import { Chip } from '@/components/common/Chip';
import { ErrorState, LoadingState } from '@/components/common/StateViews';
import { Table, type TableColumn } from '@/components/common/Table';
import { useSystemClock } from '@/hooks/useSystemDate';
import { useBatchRuns, useRetryBatch } from '@/hooks/useSystemQueries';
import { BatchItemsDialog } from '@/pages/backoffice/system/BatchItemsDialog';
import { Pagination } from '@/pages/backoffice/system/Pagination';
import { FAILED_STAGE_LABEL, type DailyWorkCounts, type DailyWorkRun } from '@/types/adminSystem';
import { addDays } from '@/utils/date';
import { formatDateTime } from '@/utils/format';

const COUNT_COLUMNS: { key: keyof DailyWorkCounts; header: string }[] = [
  { key: 'billsIssued', header: '청구서 생성' },
  { key: 'autoDebited', header: '자동이체' },
  { key: 'overdue', header: '미납' },
  { key: 'lapsed', header: '실효' },
  { key: 'voided', header: '불성립' },
  { key: 'matured', header: '만기' },
];

/**
 * 하루 처리 이력 (최근 30일). 시안에는 없고 분담 문서의 "하루 처리 이력" 항목이라 표로 추가함.
 * 실패한 날은 [다시 시도]로 그 하루만 다시 처리해요.
 */
export function BatchHistoryCard() {
  const [page, setPage] = useState(0);
  const [selectedRun, setSelectedRun] = useState<DailyWorkRun | null>(null);
  const { data: clock } = useSystemClock();
  const { data, isPending, isError, refetch } = useBatchRuns(page);
  const retryBatch = useRetryBatch();

  // 다시 시도할 수 있는 건 "현재 날짜 다음 날"의 가장 최근 시도뿐
  const nextDate = clock && addDays(clock.businessDate, 1);
  const latestOfNextDate = data?.items.find(({ date }) => date === nextDate);
  const retryableRunId =
    page === 0 && latestOfNextDate?.status === 'FAILED' ? latestOfNextDate.runId : null;

  const columns: TableColumn<DailyWorkRun>[] = [
    { key: 'date', header: '날짜', render: ({ date }) => date },
    {
      key: 'status',
      header: '결과',
      render: ({ status, failedStage }) =>
        status === 'SUCCEEDED' ? (
          <Chip>성공</Chip>
        ) : (
          <span className="flex items-center gap-2 whitespace-nowrap">
            <Chip tone="dark">실패</Chip>
            {failedStage && (
              <span className="text-ink-sub text-xs">{FAILED_STAGE_LABEL[failedStage]} 단계</span>
            )}
          </span>
        ),
    },
    ...COUNT_COLUMNS.map(({ key, header }): TableColumn<DailyWorkRun> => ({
      key,
      header,
      align: 'right',
      render: ({ counts }) =>
        counts[key] === 0 ? (
          <span className="text-ink-muted">0</span>
        ) : (
          <span className="font-semibold">{counts[key].toLocaleString('ko-KR')}</span>
        ),
    })),
    {
      key: 'finishedAt',
      header: '처리 시각',
      align: 'right',
      render: ({ finishedAt }) => (
        <span className="text-ink-sub whitespace-nowrap">{formatDateTime(finishedAt)}</span>
      ),
    },
    {
      key: 'action',
      header: '처리 건',
      align: 'right',
      render: (run) => (
        <span className="flex justify-end gap-2">
          {run.runId === retryableRunId && (
            <Button
              size="sm"
              isLoading={retryBatch.isPending}
              onClick={() => retryBatch.mutate(run.date)}
            >
              다시 시도
            </Button>
          )}
          {run.steps.some(({ itemCount }) => itemCount > 0) ? (
            <Button variant="secondary" size="sm" onClick={() => setSelectedRun(run)}>
              보기
            </Button>
          ) : (
            run.runId !== retryableRunId && <span className="text-ink-muted">없음</span>
          )}
        </span>
      ),
    },
  ];

  return (
    <Card padding="none" className="p-6">
      <CardTitle action={<span className="text-ink-sub text-xs">최근 30일</span>}>
        <span className="text-base">하루 처리 이력</span>
      </CardTitle>
      {retryBatch.isError && (
        <p role="alert" className="text-danger mb-3 text-[13px]">
          {getErrorMessage(retryBatch.error, '다시 처리하지 못했어요. 잠시 뒤 시도해 주세요.')}
        </p>
      )}
      {isPending ? (
        <LoadingState message="처리 이력을 불러오는 중이에요" />
      ) : isError ? (
        <ErrorState message="처리 이력을 불러오지 못했어요." onRetry={() => refetch()} />
      ) : (
        <>
          <Table
            columns={columns}
            rows={data.items}
            rowKey={({ runId }) => runId}
            emptyMessage="아직 처리한 날이 없어요. 날짜를 옮기면 하루씩 기록돼요."
          />
          <Pagination page={page} total={data.total} onChange={setPage} />
        </>
      )}
      {selectedRun && <BatchItemsDialog run={selectedRun} onClose={() => setSelectedRun(null)} />}
    </Card>
  );
}
