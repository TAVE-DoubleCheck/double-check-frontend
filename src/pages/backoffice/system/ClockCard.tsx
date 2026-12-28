import { useState } from 'react';
import { getErrorBody, getErrorMessage } from '@/api/client';
import { Button } from '@/components/common/Button';
import { Card, CardTitle } from '@/components/common/Card';
import { ErrorState, LoadingState } from '@/components/common/StateViews';
import { useSystemClock } from '@/hooks/useSystemDate';
import { useAdvanceClock } from '@/hooks/useSystemQueries';
import { loadLastAdvance, saveLastAdvance } from '@/pages/backoffice/system/lastAdvance';
import { MismatchDialog } from '@/pages/backoffice/system/MismatchDialog';
import { StatTile } from '@/pages/backoffice/system/StatTile';
import type {
  ClockAdvanceRequest,
  ClockAdvanceResponse,
  DailyWorkFailureDetails,
} from '@/types/adminSystem';
import { addDays, addMonths, daysBetween } from '@/utils/date';

const STEPS = [
  { label: '+1일', period: { days: 1 } },
  { label: '+1개월', period: { months: 1 } },
  { label: '+1년', period: { months: 12 } },
];

const targetOf = ({ from, days, months }: ClockAdvanceRequest) =>
  days !== undefined ? addDays(from, days) : addMonths(from, months);

/**
 * 시스템 시계. 앞으로만 이동하고, 서버가 하루씩 처리(청구서·자동이체·미납·실효·만기·장부 검증)해요.
 * 중간에 실패하면 그 전날에서 멈춰요. [이어서 이동]은 처음 요청을 그대로 다시 보내서 남은 날만 처리해요.
 */
export function ClockCard() {
  const { data: clock, isPending, isError, refetch } = useSystemClock();
  const advanceClock = useAdvanceClock();
  const [lastAdvance, setLastAdvance] = useState(loadLastAdvance);
  const [runningLabel, setRunningLabel] = useState<string | null>(null);

  const move = (request: ClockAdvanceRequest, label: string) => {
    if (advanceClock.isPending) return;
    setRunningLabel(label);
    advanceClock.mutate(request, {
      onSuccess: (result) => {
        saveLastAdvance(result);
        setLastAdvance(result);
      },
    });
  };

  return (
    <Card padding="none" className="min-w-0 p-6">
      <CardTitle>
        <span className="text-base">시스템 시계</span>
      </CardTitle>

      {isPending ? (
        <LoadingState message="시스템 날짜를 불러오는 중이에요" />
      ) : isError ? (
        <ErrorState message="시스템 날짜를 불러오지 못했어요." onRetry={() => refetch()} />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="text-[13px] font-semibold">현재 날짜</span>
            <span className="bg-surface flex h-8 items-center rounded-lg px-3 text-[15px] font-bold">
              {clock.businessDate}
            </span>
            <span className="text-ink-sub text-xs">앞으로만 이동할 수 있습니다.</span>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-3">
            {STEPS.map(({ label, period }) => (
              <Button
                key={label}
                className="h-[42px]"
                isLoading={advanceClock.isPending && runningLabel === label}
                disabled={advanceClock.isPending}
                onClick={() =>
                  move({ from: clock.businessDate, ...period } as ClockAdvanceRequest, label)
                }
              >
                {label}
              </Button>
            ))}
          </div>

          {advanceClock.isPending ? (
            <p role="status" className="text-ink-sub mt-5 text-[13px]">
              하루씩 처리하는 중이에요. 기간이 길면 시간이 걸릴 수 있어요.
            </p>
          ) : advanceClock.isError && clock.businessDate < targetOf(advanceClock.variables) ? (
            <AdvanceFailure
              error={advanceClock.error}
              businessDate={clock.businessDate}
              onContinue={() => move(advanceClock.variables, runningLabel ?? '')}
            />
          ) : (
            // 다른 직원이 날짜를 더 옮겼으면 예전 결과라서 안 보여 줌
            <LastResult result={lastAdvance?.to === clock.businessDate ? lastAdvance : null} />
          )}
        </>
      )}
    </Card>
  );
}

function LastResult({ result }: { result: ClockAdvanceResponse | null }) {
  if (!result) {
    return (
      <p className="text-ink-sub mt-5 text-[13px]">
        날짜를 옮기면 처리 결과가 여기에 나와요. 지난 기록은 아래 하루 처리 이력에서 볼 수 있어요.
      </p>
    );
  }
  const { from, to, counts } = result;
  return (
    <div role="status">
      <p className="mt-5 text-[13px] font-semibold">
        마지막 이동 결과 · {from} → {to} ({daysBetween(from, to)}일)
      </p>
      <div className="mt-3 grid grid-cols-3 gap-3">
        <StatTile label="청구서 생성">{counts.billsIssued.toLocaleString('ko-KR')}</StatTile>
        <StatTile label="자동이체">{counts.autoDebited.toLocaleString('ko-KR')}</StatTile>
        <StatTile label="미납">{counts.overdue.toLocaleString('ko-KR')}</StatTile>
        <StatTile label="실효">{counts.lapsed.toLocaleString('ko-KR')}</StatTile>
        <StatTile label="만기">{counts.matured.toLocaleString('ko-KR')}</StatTile>
        {/* 하루라도 실패하면 이동 자체가 오류로 끝나므로 성공 결과에서는 늘 0 */}
        <StatTile label="처리 실패">0</StatTile>
      </div>
    </div>
  );
}

function AdvanceFailure({
  error,
  businessDate,
  onContinue,
}: {
  error: Error;
  businessDate: string;
  onContinue: () => void;
}) {
  const [isMismatchOpen, setIsMismatchOpen] = useState(false);
  const body = getErrorBody(error);
  const { failedDate, stoppedAt, runId } = (body?.details ?? {}) as DailyWorkFailureDetails;
  // 다른 직원이 먼저 옮김: 새 날짜를 이미 다시 불러왔으니 거기서 새로 누르면 됨
  const isConflict = body?.code === 'CLOCK_ADVANCE_CONFLICT';

  return (
    <div role="alert" className="border-danger/40 mt-5 rounded-xl border p-4 text-[13px]">
      <p className="text-danger text-sm font-semibold">
        {isConflict
          ? '그사이 시스템 날짜가 바뀌었어요.'
          : getErrorMessage(error, '서버 응답을 받지 못했어요.')}
      </p>
      <p className="text-ink-sub mt-1 leading-relaxed">
        {isConflict
          ? '최신 날짜로 바꿔 두었어요. 확인하고 다시 이동해 주세요.'
          : failedDate && stoppedAt
            ? businessDate >= failedDate
              ? `실패했던 ${failedDate}은 다시 처리했어요. 이어서 이동하면 남은 날짜를 처리해요.`
              : `${failedDate} 처리에 실패해 ${stoppedAt}에서 멈췄어요. 그 전날까지 처리한 내용은 그대로예요.`
            : '일부 날짜는 이미 처리됐을 수 있어요. 이어서 이동하면 남은 날짜만 처리해요.'}
      </p>
      {!isConflict && (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" onClick={onContinue}>
            이어서 이동
          </Button>
          {runId !== undefined && (
            <Button variant="outline" size="sm" onClick={() => setIsMismatchOpen(true)}>
              불일치 내역 보기
            </Button>
          )}
        </div>
      )}
      {isMismatchOpen && runId !== undefined && (
        <MismatchDialog runId={runId} onClose={() => setIsMismatchOpen(false)} />
      )}
    </div>
  );
}
