import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getErrorBody, getErrorMessage, isApiNotReady } from '@/api/client';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { InfoBox } from '@/components/common/InfoBox';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState, ErrorState, LoadingState } from '@/components/common/StateViews';
import { Table, type TableColumn } from '@/components/common/Table';
import { Tabs, type TabItem } from '@/components/common/Tabs';
import { CheckCircleIcon } from '@/components/icons';
import { useExecutePayout, usePayouts } from '@/hooks/useAdminQueries';
import { claimNo, contractNo, payoutNo, personWithRelation, type Payout } from '@/types/adminClaim';
import { formatWon } from '@/utils/format';

type PaymentTab = 'pending' | 'paid';

/** 방금 처리된 건: 목록에서 바로 빼지 않고 "지급 완료"로 남겨 보여 줌 (14) */
interface HandledRow {
  payout: Payout;
  byOther: boolean;
  message: string;
}

/** 받침 있으면 "이", 없으면 "가" (최직원이 / 김하나가) */
const subjectParticle = (name: string) => {
  const code = name.charCodeAt(name.length - 1) - 0xac00;
  return code >= 0 && code <= 11171 && code % 28 !== 0 ? '이' : '가';
};

/** 지급번호 뒤 조사: 끝 숫자를 읽었을 때 받침이 있으면 "은" (P-0017은 / P-0019는) */
const topicParticle = (no: string) => ('013678'.includes(no.slice(-1)) ? '은' : '는');

/** "2027-02-03T14:02:00" → "14:02" */
const timeOf = (iso: unknown) => (typeof iso === 'string' ? iso.slice(11, 16) : null);

/**
 * 10 지급 · 14 이미 지급된 건
 * - 승인된 사망 청구만 지급 대기에 올라와요. [지급 실행] → 청구는 지급, 계약은 종료.
 * - 다른 직원이 먼저 지급했으면(409 PAYOUT_ALREADY_PAID) 안내를 띄우고 그 행을 "지급 완료"로 바꿔요.
 * - ?tab=paid 면 지급 완료 탭
 */
export function PaymentPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tab: PaymentTab = searchParams.get('tab') === 'paid' ? 'paid' : 'pending';
  const pendingQuery = usePayouts('PENDING');
  const paidQuery = usePayouts('PAID');

  const tabs: TabItem<PaymentTab>[] = [
    { value: 'pending', label: `지급 대기 ${pendingQuery.data?.length ?? '-'}건` },
    { value: 'paid', label: `지급 완료 ${paidQuery.data?.length ?? '-'}건` },
  ];
  const query = tab === 'pending' ? pendingQuery : paidQuery;

  return (
    <div className="mx-auto w-full max-w-[1576px]">
      <PageHeader title="지급" description="승인된 사망 청구만 이 목록에 올라옵니다." />
      <Tabs
        items={tabs}
        value={tab}
        onChange={(value) =>
          setSearchParams(value === 'paid' ? { tab: 'paid' } : {}, { replace: true })
        }
      />
      <Card padding="none" className="p-5 sm:p-6">
        {query.isPending ? (
          <LoadingState message="지급 목록을 불러오는 중이에요" />
        ) : isApiNotReady(query.error) ? (
          <EmptyState message="서버에 지급 목록 조회 기능이 아직 없어요." />
        ) : query.isError ? (
          <ErrorState message="지급 목록을 불러오지 못했어요." onRetry={() => query.refetch()} />
        ) : tab === 'pending' ? (
          <PendingTable payouts={query.data} />
        ) : (
          <PaidTable payouts={query.data} />
        )}
      </Card>
    </div>
  );
}

const baseColumns: TableColumn<Payout>[] = [
  { key: 'payoutId', header: '지급번호', render: (p) => payoutNo(p.payoutId) },
  {
    key: 'recipient',
    header: '받는 사람',
    render: (p) => (
      <span className="font-semibold">
        {personWithRelation(p.recipientName, p.recipientRelation)}
      </span>
    ),
  },
  {
    key: 'amount',
    header: '지급액',
    render: (p) => <span className="font-bold">{formatWon(p.amount)}</span>,
  },
  { key: 'claimId', header: '청구번호', render: (p) => claimNo(p.claimId) },
  { key: 'contractId', header: '계약번호', render: (p) => contractNo(p.contractId) },
  { key: 'approvedOn', header: '승인일', render: (p) => p.approvedOn },
];

function PendingTable({ payouts }: { payouts: Payout[] }) {
  const executePayout = useExecutePayout();
  const [runningId, setRunningId] = useState<number | null>(null);
  const [handled, setHandled] = useState<HandledRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  const handledIds = new Set(handled.map(({ payout }) => payout.payoutId));
  const rows = [
    ...handled.map(({ payout }) => payout),
    ...payouts.filter(({ payoutId }) => !handledIds.has(payoutId)),
  ];
  const latest = handled[0];

  const handleExecute = (payout: Payout) => {
    if (executePayout.isPending) return;
    setError(null);
    setRunningId(payout.payoutId);
    executePayout.mutate(payout.payoutId, {
      onSuccess: () =>
        setHandled((current) => [
          {
            payout,
            byOther: false,
            message: `${payoutNo(payout.payoutId)} 지급을 마쳤습니다. 청구는 지급, 계약은 종료로 바뀌었고 이 건은 지급 완료 목록으로 이동합니다.`,
          },
          ...current,
        ]),
      onError: (err) => {
        const body = getErrorBody(err);
        if (body?.code === 'PAYOUT_ALREADY_PAID') {
          const by = body.details?.paidByName;
          const at = timeOf(body.details?.paidAt);
          const who = typeof by === 'string' ? `${by}${subjectParticle(by)} ` : '다른 직원이 ';
          setHandled((current) => [
            {
              payout,
              byOther: true,
              message: `${payoutNo(payout.payoutId)}${topicParticle(payoutNo(payout.payoutId))} ${who}${at ? `${at}에 ` : ''}지급했습니다. 처리 상태를 갱신했고, 이 건은 지급 완료 목록으로 이동합니다.`,
            },
            ...current,
          ]);
          return;
        }
        setError(
          `${payoutNo(payout.payoutId)}: ${getErrorMessage(err, '지급하지 못했어요. 다시 시도해 주세요.')}`,
        );
      },
      onSettled: () => setRunningId(null),
    });
  };

  const columns: TableColumn<Payout>[] = [
    ...baseColumns,
    {
      key: 'action',
      header: handled.length > 0 ? '처리 상태' : '처리',
      align: 'right',
      render: (payout) =>
        handledIds.has(payout.payoutId) ? (
          <span className="text-ink inline-flex items-center gap-2 text-[13px] font-semibold">
            <CheckCircleIcon size={16} />
            지급 완료
          </span>
        ) : (
          <Button
            size="sm"
            isLoading={runningId === payout.payoutId}
            disabled={executePayout.isPending && runningId !== payout.payoutId}
            onClick={() => handleExecute(payout)}
          >
            지급 실행
          </Button>
        ),
    },
  ];

  return (
    <div className="space-y-5">
      {latest && (
        <div role="status" className="max-w-4xl">
          <InfoBox tone="info">
            <span className="text-ink font-medium">{latest.message}</span>
          </InfoBox>
        </div>
      )}
      {error && (
        <p role="alert" className="text-danger text-[13px]">
          {error}
        </p>
      )}
      <Table
        columns={columns}
        rows={rows}
        rowKey={(payout) => payout.payoutId}
        highlightRow={(payout) => handledIds.has(payout.payoutId)}
        emptyMessage="지급을 기다리는 건이 없어요."
      />
      <InfoBox tone="plain">지급이 완료되면 해당 청구와 계약 상태가 함께 변경됩니다.</InfoBox>
    </div>
  );
}

function PaidTable({ payouts }: { payouts: Payout[] }) {
  const columns: TableColumn<Payout>[] = [
    ...baseColumns,
    { key: 'paidOn', header: '지급일', render: (p) => p.paidOn ?? '-' },
    {
      key: 'paidBy',
      header: '처리',
      align: 'right',
      render: (p) => (
        <span className="text-ink-sub text-[13px]">
          {p.paidByName ?? '-'}
          {timeOf(p.paidAt) && ` · ${timeOf(p.paidAt)}`}
        </span>
      ),
    },
  ];
  return (
    <div className="space-y-5">
      <Table
        columns={columns}
        rows={payouts}
        rowKey={(payout) => payout.payoutId}
        emptyMessage="아직 지급한 건이 없어요."
      />
      <InfoBox tone="plain">
        지급 완료된 청구는 상태가 ‘지급’, 계약은 ‘종료’로 바뀌어 있어요.
      </InfoBox>
    </div>
  );
}
