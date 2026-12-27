import { Button } from '@/components/common/Button';
import { Card, CardTitle } from '@/components/common/Card';
import { Chip } from '@/components/common/Chip';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Table, type TableColumn } from '@/components/common/Table';
import { Toggle } from '@/components/form/Toggle';
import type { Contract, Installment } from '@/types/contract';
import { CONTRACT_STATUS_LABEL } from '@/types/status';
import { cn } from '@/utils/cn';
import { formatManWon, formatWon } from '@/utils/format';
import {
  INSTALLMENT_STATUS,
  monthDay,
  PAYMENT_METHOD_LABEL,
  payableInstallmentNo,
  paymentProgress,
} from './contractDisplay';

/* ───────── 계약 요약 (왼쪽 위) ───────── */

export function ContractSummaryCard({
  contract,
  onToggleAutoTransfer,
  isTogglingAutoTransfer,
  autoTransferError,
}: {
  contract: Contract;
  onToggleAutoTransfer: (enabled: boolean) => void;
  isTogglingAutoTransfer: boolean;
  autoTransferError?: string;
}) {
  const rows: [string, string][] = [
    ['계약번호', contract.id],
    ['가입금액', formatManWon(contract.sumInsured)],
    ['1회(월) 보험료', formatWon(contract.monthlyPremium)],
    ['계약일(보장 시작)', contract.contractDate ?? '첫 보험료를 낸 날'],
    [
      '납입기간',
      contract.paymentEndMonth
        ? `${contract.paymentYears}년 (${contract.paymentEndMonth}까지 ${contract.totalInstallments}회)`
        : `${contract.paymentYears}년 (${contract.totalInstallments}회)`,
    ],
    ['보험기간', contract.coveragePeriod],
    ['수익자', contract.beneficiary],
  ];
  // 백엔드 규칙: 청약·유지 중에만 바꿀 수 있음
  const canChangeAutoTransfer = contract.status === 'APPLIED' || contract.status === 'ACTIVE';

  return (
    <Card padding="none" className="p-5 sm:p-6">
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <h2 id="contract-title" className="text-ink text-xl font-bold break-keep">
          {contract.productName}
        </h2>
        <StatusBadge type="contract" status={contract.status} />
      </div>

      <dl className="grid gap-x-6 sm:grid-cols-2">
        {rows.map(([label, value]) => (
          <div
            key={label}
            className="border-line grid grid-cols-[7.5rem_minmax(0,1fr)] items-center gap-3 border-b py-3 text-[13px]"
          >
            <dt className="text-ink-sub">{label}</dt>
            <dd className="text-ink font-semibold break-keep">{value}</dd>
          </div>
        ))}
      </dl>

      <PaymentProgress contract={contract} />

      <div className="mt-5">
        <Toggle
          label={
            contract.autoTransferDay ? `자동이체(매월 ${contract.autoTransferDay}일)` : '자동이체'
          }
          checked={contract.autoTransfer}
          disabled={!canChangeAutoTransfer || isTogglingAutoTransfer}
          onChange={onToggleAutoTransfer}
        />
        {autoTransferError ? (
          <p role="alert" className="text-danger mt-1.5 text-[13px]">
            {autoTransferError}
          </p>
        ) : (
          !canChangeAutoTransfer && (
            <p className="text-ink-sub mt-1.5 text-xs">
              {CONTRACT_STATUS_LABEL[contract.status]} 상태인 계약은 자동이체를 바꿀 수 없어요.
            </p>
          )
        )}
      </div>
    </Card>
  );
}

function PaymentProgress({ contract }: { contract: Contract }) {
  const { done, total, percent } = paymentProgress(contract);
  return (
    <div className="bg-surface mt-5 rounded-xl px-4 py-3.5">
      <div className="flex items-baseline justify-between gap-3 text-[13px]">
        <span className="text-ink font-semibold">납입 진행률</span>
        <span className="text-ink-sub tabular-nums">
          <strong className="text-primary font-bold">{done}회</strong> / {total}회 ·{' '}
          {percent.toFixed(1)}%
        </span>
      </div>
      <div
        role="progressbar"
        aria-label="납입 진행률"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
        className="bg-fill mt-2.5 h-2 overflow-hidden rounded-full"
      >
        <div
          className="bg-primary h-full rounded-full"
          style={{ width: `${Math.max(percent, done > 0 ? 1.5 : 0)}%` }}
        />
      </div>
    </div>
  );
}

/* ───────── 보험료 납부 내역 (왼쪽 아래) ───────── */

export function PaymentHistoryCard({
  contract,
  onPay,
}: {
  contract: Contract;
  onPay: (installment: Installment) => void;
}) {
  const payableNo = payableInstallmentNo(contract);

  const columns: TableColumn<Installment>[] = [
    { key: 'no', header: '회차', render: (row) => `${row.no}회`, width: '10%' },
    { key: 'dueDate', header: '납입기일', render: (row) => row.dueDate },
    {
      key: 'amount',
      header: '금액',
      render: (row) => <strong className="font-bold">{formatWon(row.amount)}</strong>,
    },
    {
      key: 'status',
      header: '상태',
      render: (row) => (
        <Chip tone={INSTALLMENT_STATUS[row.status].tone}>
          {INSTALLMENT_STATUS[row.status].label}
        </Chip>
      ),
    },
    { key: 'grace', header: '유예 만료일', render: (row) => row.graceEndDate ?? '—' },
    {
      key: 'pay',
      header: '납부',
      align: 'right',
      render: (row) =>
        row.status === 'PAID' && row.paidDate && row.paymentMethod ? (
          `${monthDay(row.paidDate)} ${PAYMENT_METHOD_LABEL[row.paymentMethod]}`
        ) : row.status === 'PENDING' || row.status === 'OVERDUE' ? (
          <Button
            size="sm"
            variant={row.no === payableNo ? 'primary' : 'secondary'}
            disabled={row.no !== payableNo}
            aria-label={`${row.no}회차 납부하기`}
            onClick={() => onPay(row)}
          >
            납부하기
          </Button>
        ) : (
          '—'
        ),
    },
  ];

  return (
    <Card padding="none" className="p-5 sm:p-6">
      <CardTitle>보험료 납부 내역</CardTitle>
      <Table
        columns={columns}
        rows={contract.installments}
        rowKey={(row) => row.no}
        emptyMessage="아직 납입기일이 된 회차가 없어요."
      />
      {contract.status === 'LAPSED' ? (
        <p className="text-ink-sub mt-3 text-xs">
          실효된 계약은 보험료를 낼 수 없어요. 계약을 되살리려면 고객센터로 부활 신청을 해 주세요.
        </p>
      ) : (
        payableNo !== null &&
        contract.installments.filter((row) => row.status !== 'PAID').length > 1 && (
          <p className="text-ink-sub mt-3 text-xs">밀린 보험료는 오래된 회차부터 차례로 내요.</p>
        )
      )}
    </Card>
  );
}

/* ───────── 계약 목록 (오른쪽 위) ───────── */

export function ContractListCard({
  contracts,
  selectedId,
  onSelect,
}: {
  contracts: Contract[];
  selectedId: string;
  onSelect: (contractId: string) => void;
}) {
  return (
    <Card padding="none" className="p-5 sm:p-6">
      <CardTitle>계약 {contracts.length}건</CardTitle>
      <div role="radiogroup" aria-label="계약 선택" className="space-y-3">
        {contracts.map((contract) => {
          const isSelected = contract.id === selectedId;
          return (
            <button
              key={contract.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onSelect(contract.id)}
              className={cn(
                'flex w-full items-center gap-3 rounded-xl border px-4 py-3.5 text-left transition-colors',
                isSelected
                  ? 'border-primary bg-primary-light/60 border-[1.5px]'
                  : 'border-line hover:bg-surface',
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'flex size-[18px] shrink-0 items-center justify-center rounded-full border-[1.5px]',
                  isSelected ? 'border-primary' : 'border-line',
                )}
              >
                {isSelected && <span className="bg-primary size-2.5 rounded-full" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="text-ink block truncate text-sm font-bold">
                  {contract.shortName}
                </span>
                <span className="text-ink-sub mt-0.5 block text-xs">{contract.id}</span>
              </span>
              <StatusBadge type="contract" status={contract.status} />
            </button>
          );
        })}
      </div>
    </Card>
  );
}

/* ───────── 상태 이력 (오른쪽 아래) ───────── */

export function StatusHistoryCard({ contract }: { contract: Contract }) {
  return (
    <Card padding="none" className="p-5 sm:p-6">
      <CardTitle>상태 이력</CardTitle>
      <ol className="space-y-0">
        {contract.history.map((item, index) => {
          const isLatest = index === 0;
          const isLast = index === contract.history.length - 1;
          return (
            <li
              key={`${item.date}-${item.to}`}
              className="relative grid grid-cols-[1.25rem_1fr] gap-x-2"
            >
              <span aria-hidden="true" className="relative flex justify-center">
                <span
                  className={cn(
                    'mt-1 size-2.5 rounded-full border-2 bg-white',
                    isLatest
                      ? contract.status === 'LAPSED'
                        ? 'border-ink'
                        : 'border-primary'
                      : 'border-line',
                  )}
                />
                {!isLast && <span className="bg-line absolute top-4 bottom-1 w-px" />}
              </span>
              <div className={cn(!isLast && 'pb-5')}>
                <p className="text-ink-sub text-xs">{item.date}</p>
                <p className="text-ink mt-1 text-sm font-bold">
                  {item.from
                    ? `${CONTRACT_STATUS_LABEL[item.from]} → ${CONTRACT_STATUS_LABEL[item.to]}`
                    : '가입 신청'}
                </p>
                <p className="text-ink-sub mt-1 text-xs">{item.reason}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
