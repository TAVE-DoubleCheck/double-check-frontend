import { useState } from 'react';
import { Dialog } from '@/components/common/Dialog';
import { ErrorState, LoadingState } from '@/components/common/StateViews';
import { Table, type TableColumn } from '@/components/common/Table';
import { useMismatches } from '@/hooks/useSystemQueries';
import { Pagination } from '@/pages/backoffice/system/Pagination';
import { contractNo } from '@/types/adminClaim';
import {
  ISSUE_TYPE_LABEL,
  type ReconciliationIssueType,
  type ReconciliationMismatch,
} from '@/types/adminSystem';
import { formatWon } from '@/utils/format';

const SOURCE_LABEL = { PREMIUM_BILL: '보험료 청구서', PAYOUT: '보험금 지급' };

type Values = ReconciliationMismatch['expected'];

/** 문제가 된 항목의 값만 보여 줌 (계약이 다르면 계약번호, 날짜가 다르면 날짜 …) */
const valueText = (type: ReconciliationIssueType, values: Values) => {
  if (Object.values(values).every((value) => value === null)) return '기록 없음';
  if (type === 'CONTRACT_MISMATCH') return values.contractId ? contractNo(values.contractId) : '-';
  if (type === 'DATE_MISMATCH') return values.date ?? '-';
  if (type === 'STATUS_MISMATCH' || type === 'TYPE_MISMATCH') return values.status ?? '-';
  return values.amount === null ? '-' : formatWon(values.amount);
};

const columns: TableColumn<ReconciliationMismatch>[] = [
  { key: 'type', header: '문제', render: ({ type }) => ISSUE_TYPE_LABEL[type] },
  {
    key: 'source',
    header: '원본',
    render: ({ sourceType, sourceId }) => `${SOURCE_LABEL[sourceType]} ${sourceId}`,
  },
  {
    key: 'contract',
    header: '계약번호',
    render: ({ expected, actual }) => {
      const contractId = expected.contractId ?? actual.contractId;
      return contractId ? contractNo(contractId) : '-';
    },
  },
  {
    key: 'expected',
    header: '원본 값',
    align: 'right',
    render: ({ type, expected }) => valueText(type, expected),
  },
  {
    key: 'actual',
    header: '장부 값',
    align: 'right',
    render: ({ type, actual }) => valueText(type, actual),
  },
];

/** 장부 검사 한 번에서 나온 불일치 목록 */
export function MismatchDialog({ runId, onClose }: { runId: number; onClose: () => void }) {
  const [page, setPage] = useState(0);
  const { data, isPending, isError, refetch } = useMismatches(runId, page);
  return (
    <Dialog title="장부 불일치 내역" onClose={onClose} wide>
      {isPending ? (
        <LoadingState />
      ) : isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : (
        <div>
          <Table
            columns={columns}
            rows={data.items}
            rowKey={({ id }) => id}
            emptyMessage="불일치가 없어요."
          />
          <Pagination page={page} total={data.total} onChange={setPage} />
        </div>
      )}
    </Dialog>
  );
}
