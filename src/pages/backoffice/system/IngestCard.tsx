import axios from 'axios';
import { getErrorMessage } from '@/api/client';
import { Button } from '@/components/common/Button';
import { Card, CardTitle } from '@/components/common/Card';
import { Chip, type ChipTone } from '@/components/common/Chip';
import { EmptyState, ErrorState, LoadingState } from '@/components/common/StateViews';
import { Table, type TableColumn } from '@/components/common/Table';
import { useIngestLogs, useRunIngest } from '@/hooks/useSystemQueries';
import { INGEST_API_LABEL, type IngestLog } from '@/types/adminSystem';
import { formatDateTime } from '@/utils/format';

const STATUS: Record<IngestLog['status'], { label: string; tone: ChipTone }> = {
  RUNNING: { label: '진행 중', tone: 'info' },
  SUCCESS: { label: '성공', tone: 'neutral' },
  FAILED: { label: '실패', tone: 'dark' },
};

const columns: TableColumn<IngestLog>[] = [
  { key: 'api', header: 'API', render: ({ api }) => INGEST_API_LABEL[api] },
  { key: 'startedAt', header: '실행', render: ({ startedAt }) => formatDateTime(startedAt) },
  {
    key: 'callCount',
    header: '호출',
    align: 'right',
    render: ({ callCount }) => callCount.toLocaleString('ko-KR'),
  },
  {
    key: 'rowCount',
    header: '행',
    align: 'right',
    render: ({ rowCount }) => rowCount.toLocaleString('ko-KR'),
  },
  {
    key: 'status',
    header: '결과',
    align: 'right',
    render: ({ status }) => <Chip tone={STATUS[status].tone}>{STATUS[status].label}</Chip>,
  },
];

/** 공공 API(보험료·보장내용·약관) 적재 기록과 다시 적재 */
export function IngestCard() {
  const { data, isPending, isError, error, refetch } = useIngestLogs();
  const runIngest = useRunIngest();
  const premiumRows = data?.find(({ api }) => api === 'PREMIUM')?.rowCount;
  // TODO(백엔드 확인): 적재 API가 아직 없어서 실제 서버에서는 404가 와요
  const isNotReady = axios.isAxiosError(error) && error.response?.status === 404;

  return (
    <Card padding="none" className="min-w-0 p-6">
      <CardTitle>
        <span className="text-base">공공 API 적재 기록</span>
      </CardTitle>
      {isPending ? (
        <LoadingState message="적재 기록을 불러오는 중이에요" />
      ) : isNotReady ? (
        <EmptyState message="서버에 적재 기록 조회 기능이 아직 없어요." />
      ) : isError ? (
        <ErrorState message="적재 기록을 불러오지 못했어요." onRetry={() => refetch()} />
      ) : (
        <>
          <Table
            columns={columns}
            rows={data}
            rowKey={({ api }) => api}
            emptyMessage="아직 적재한 기록이 없어요."
          />
          <div className="mt-[18px] flex flex-wrap items-center gap-x-4 gap-y-2">
            <Button
              className="h-[42px] px-5"
              isLoading={runIngest.isPending}
              onClick={() => runIngest.mutate()}
            >
              다시 적재
            </Button>
            <p className="text-ink-sub text-xs">
              다시 적재해도 데이터가 늘어나지 않습니다
              {premiumRows !== undefined && `(${premiumRows.toLocaleString('ko-KR')}행 그대로)`}.
            </p>
          </div>
          {runIngest.isError && (
            <p role="alert" className="text-danger mt-3 text-[13px]">
              {getErrorMessage(runIngest.error, '다시 적재하지 못했어요. 잠시 뒤 시도해 주세요.')}
            </p>
          )}
        </>
      )}
    </Card>
  );
}
