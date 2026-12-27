import { useState } from 'react';
import { getErrorMessage } from '@/api/client';
import { Button } from '@/components/common/Button';
import { Card, CardTitle } from '@/components/common/Card';
import { EmptyState, ErrorState, LoadingState } from '@/components/common/StateViews';
import {
  useContractMatch,
  useLatestReconciliation,
  useRunReconciliation,
} from '@/hooks/useSystemQueries';
import { MismatchDialog } from '@/pages/backoffice/system/MismatchDialog';
import { StatTile } from '@/pages/backoffice/system/StatTile';
import { cn } from '@/utils/cn';
import { formatWon } from '@/utils/format';

/** 장부 대사 결과: 가장 최근 검사. 날짜를 옮기면 자동으로 검사되고, [다시 검사]로 지금 다시 돌릴 수 있음 */
export function LedgerCard() {
  const { data, isPending, isError, refetch } = useLatestReconciliation();
  const { data: match } = useContractMatch();
  const runReconciliation = useRunReconciliation();
  const [isMismatchOpen, setIsMismatchOpen] = useState(false);
  const isBalanced = data?.mismatchCount === 0;

  return (
    <Card padding="none" className="p-6">
      <CardTitle
        action={
          !isPending &&
          !isError && (
            <Button
              variant="secondary"
              size="sm"
              isLoading={runReconciliation.isPending}
              onClick={() => runReconciliation.mutate()}
            >
              {data ? '다시 검사' : '지금 검사'}
            </Button>
          )
        }
      >
        <span className="text-base">장부 대사 결과{data && ` · ${data.throughDate} 기준`}</span>
      </CardTitle>

      {isPending ? (
        <LoadingState message="장부를 확인하는 중이에요" />
      ) : isError ? (
        <ErrorState message="장부 대사 결과를 불러오지 못했어요." onRetry={() => refetch()} />
      ) : !data ? (
        <EmptyState message="아직 장부 검사 기록이 없어요. 날짜를 옮기거나 [지금 검사]를 눌러 주세요." />
      ) : (
        <>
          <div className="grid items-center gap-3.5 md:grid-cols-3 xl:grid-cols-[minmax(200px,0.85fr)_1fr_1fr_1fr]">
            <div className="flex flex-wrap items-center gap-3 md:col-span-3 xl:col-span-1">
              <p
                className={cn(
                  'text-[32px] leading-10 font-bold whitespace-nowrap',
                  isBalanced ? 'text-primary' : 'text-danger',
                )}
              >
                불일치 {data.mismatchCount.toLocaleString('ko-KR')}건
              </p>
              {!isBalanced && (
                <Button variant="outline" size="sm" onClick={() => setIsMismatchOpen(true)}>
                  내역 보기
                </Button>
              )}
            </div>
            <StatTile size="lg" label="받은 보험료 합">
              {formatWon(data.premiumInTotal)}
            </StatTile>
            <StatTile size="lg" label="지급한 보험금 합">
              {formatWon(data.claimOutTotal)}
            </StatTile>
            <StatTile size="lg" label="잔액">
              {formatWon(data.balance)}
            </StatTile>
          </div>
          <p className="text-ink-sub mt-5 text-[13px]">
            받은 보험료 합 − 지급한 보험금 합 = 잔액
            {match && ` · ${match.matched}/${match.total} 계약 일치`}
          </p>
        </>
      )}

      {runReconciliation.isError && (
        <p role="alert" className="text-danger mt-3 text-[13px]">
          {getErrorMessage(
            runReconciliation.error,
            '장부를 검사하지 못했어요. 다시 시도해 주세요.',
          )}
        </p>
      )}
      {isMismatchOpen && data && (
        <MismatchDialog runId={data.runId} onClose={() => setIsMismatchOpen(false)} />
      )}
    </Card>
  );
}
