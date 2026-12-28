import { useState } from 'react';
import { Dialog } from '@/components/common/Dialog';
import { InfoBox } from '@/components/common/InfoBox';
import { ErrorState, LoadingState } from '@/components/common/StateViews';
import { Table, type TableColumn } from '@/components/common/Table';
import { useBatchItems } from '@/hooks/useSystemQueries';
import { Pagination } from '@/pages/backoffice/system/Pagination';
import { contractNo } from '@/types/adminClaim';
import { OPERATION_LABEL, type DailyWorkItem, type DailyWorkRun } from '@/types/adminSystem';
import { formatWon } from '@/utils/format';

/** 처리 전후 상태 (백엔드 BillStatus · ContractStatus 이름) */
const STATUS_LABEL: Record<string, string> = {
  ISSUED: '납부 대기',
  PAID: '납입 완료',
  OVERDUE: '미납',
  PENDING: '청약',
  ACTIVE: '유지',
  PAID_UP: '납입완료',
  LAPSED: '실효',
  VOID: '불성립',
};

const statusLabel = (status: string) => STATUS_LABEL[status] ?? status;

const columns: TableColumn<DailyWorkItem>[] = [
  { key: 'step', header: '업무', render: ({ step }) => OPERATION_LABEL[step] },
  { key: 'contractId', header: '계약번호', render: ({ contractId }) => contractNo(contractId) },
  {
    key: 'status',
    header: '상태 변경',
    render: ({ fromStatus, toStatus }) =>
      [fromStatus, toStatus]
        .filter((status) => status !== null)
        .map(statusLabel)
        .join(' → ') || '-',
  },
  {
    key: 'amount',
    header: '금액',
    align: 'right',
    render: ({ amount }) => (amount === null ? '-' : formatWon(amount)),
  },
];

/** 하루에 처리한 건 목록 */
export function BatchItemsDialog({ run, onClose }: { run: DailyWorkRun; onClose: () => void }) {
  const [page, setPage] = useState(0);
  const { data, isPending, isError, refetch } = useBatchItems(run, page);
  return (
    <Dialog title={`${run.date} 처리 건`} onClose={onClose} wide>
      {run.status === 'FAILED' && (
        <InfoBox tone="neutral">실패한 날이라 아래 처리는 모두 취소됐어요.</InfoBox>
      )}
      {isPending ? (
        <LoadingState />
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : (
        <div>
          <Table columns={columns} rows={data.items} rowKey={({ id }) => id} />
          <Pagination page={page} total={data.total} onChange={setPage} />
        </div>
      )}
    </Dialog>
  );
}
