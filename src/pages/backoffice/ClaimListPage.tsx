import { useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { getErrorMessage, isApiNotReady } from '@/api/client';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { FilterPills, type FilterOption } from '@/components/common/FilterPills';
import { InfoBox } from '@/components/common/InfoBox';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState, ErrorState, LoadingState } from '@/components/common/StateViews';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Table, type TableColumn } from '@/components/common/Table';
import { claimDetailPath } from '@/constants/routes';
import { useAdminClaims, useStartReview } from '@/hooks/useAdminQueries';
import {
  claimNo,
  contractNo,
  INTAKE_CHANNEL_LABEL,
  personWithRelation,
  type AdminClaim,
} from '@/types/adminClaim';
import { CLAIM_TYPE_LABEL } from '@/types/claim';
import { CLAIM_STATUS_LABEL, type ClaimStatus } from '@/types/status';
import { ClaimReviewTabs } from './claims/ClaimReviewTabs';
import { selectedClaim } from './claims/selectedClaim';
import type { ReceivedState } from './DeathClaimNewPage';

type StatusFilter = 'ALL' | ClaimStatus;

/** 시안의 필터 3개는 항상, 나머지 상태는 해당 건이 있을 때만 보여 줌 */
const ALWAYS_SHOWN: ClaimStatus[] = ['RECEIVED', 'REVIEWING', 'APPROVED'];
const SOMETIMES_SHOWN: ClaimStatus[] = ['REJECTED', 'PAID', 'CLOSED'];

/** 처리 칸 버튼 글자: 접수 → 심사 시작, 심사중 → 심사하기, 그 밖 → 상세보기 */
const actionLabel = (status: ClaimStatus) =>
  status === 'RECEIVED' ? '심사 시작' : status === 'REVIEWING' ? '심사하기' : '상세보기';

/**
 * 07 청구 목록 · 07-1 프로필 메뉴(공통 ProfileMenu)
 * - ?status=REVIEWING 처럼 필터가 주소에 남아요
 * - 행을 누르면 선택(연한 파랑) → [심사 상세] 탭이 그 청구를 열어요
 * - [심사 시작]은 접수 → 심사중으로 바꾼 뒤 심사 상세로 이동
 */
export function ClaimListPage() {
  const claimsQuery = useAdminClaims();

  return (
    <div className="mx-auto w-full max-w-[1576px]">
      <PageHeader title="청구 심사" description="접수된 청구를 확인하고 심사를 진행하세요." />
      <ClaimReviewTabs value="list" />
      <Card padding="none" className="p-5 sm:p-6">
        {claimsQuery.isPending ? (
          <LoadingState message="청구 목록을 불러오는 중이에요" />
        ) : isApiNotReady(claimsQuery.error) ? (
          <EmptyState message="서버에 청구 목록 조회 기능이 아직 없어요." />
        ) : claimsQuery.isError ? (
          <ErrorState
            message="청구 목록을 불러오지 못했어요."
            onRetry={() => claimsQuery.refetch()}
          />
        ) : (
          <ClaimTable claims={claimsQuery.data} />
        )}
      </Card>
    </div>
  );
}

function ClaimTable({ claims }: { claims: AdminClaim[] }) {
  const navigate = useNavigate();
  const location = useLocation();
  const receivedClaimId = (location.state as ReceivedState | null)?.receivedClaimId;
  const [searchParams, setSearchParams] = useSearchParams();
  const startReview = useStartReview();
  const [startingId, setStartingId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(
    () => selectedClaim.get() ?? claims[0]?.claimId ?? null,
  );

  const rawFilter = searchParams.get('status') as StatusFilter | null;
  const filter: StatusFilter = rawFilter && rawFilter in CLAIM_STATUS_LABEL ? rawFilter : 'ALL';
  const countOf = (status: ClaimStatus) => claims.filter((claim) => claim.status === status).length;

  const filterOptions: FilterOption<StatusFilter>[] = [
    { value: 'ALL', label: '전체', count: claims.length },
    ...[...ALWAYS_SHOWN, ...SOMETIMES_SHOWN.filter((status) => countOf(status) > 0)].map(
      (status) => ({ value: status, label: CLAIM_STATUS_LABEL[status], count: countOf(status) }),
    ),
  ];
  const rows = filter === 'ALL' ? claims : claims.filter((claim) => claim.status === filter);

  const select = (claimId: number) => {
    setSelectedId(claimId);
    selectedClaim.set(claimId);
  };

  const openDetail = (claim: AdminClaim) => {
    select(claim.claimId);
    navigate(claimDetailPath(claim.claimId));
  };

  const handleAction = (claim: AdminClaim) => {
    setActionError(null);
    if (claim.status !== 'RECEIVED') {
      openDetail(claim);
      return;
    }
    if (startReview.isPending) return;
    setStartingId(claim.claimId);
    startReview.mutate(claim.claimId, {
      onSuccess: () => openDetail(claim),
      onError: (error) =>
        setActionError(
          `${claimNo(claim.claimId)}: ${getErrorMessage(error, '심사를 시작하지 못했어요.')}`,
        ),
      onSettled: () => setStartingId(null),
    });
  };

  const columns: TableColumn<AdminClaim>[] = [
    {
      key: 'claimId',
      header: '청구번호',
      render: (claim) => <span className="font-bold">{claimNo(claim.claimId)}</span>,
    },
    {
      key: 'claimant',
      header: '청구인',
      render: (claim) => (
        <span className="font-semibold">
          {personWithRelation(claim.claimantName, claim.claimantRelation)}
        </span>
      ),
    },
    { key: 'type', header: '유형', render: (claim) => CLAIM_TYPE_LABEL[claim.type] },
    { key: 'contractId', header: '계약번호', render: (claim) => contractNo(claim.contractId) },
    { key: 'receivedOn', header: '접수일', render: (claim) => claim.receivedOn },
    {
      key: 'intakeChannel',
      header: '접수 경로',
      render: (claim) => INTAKE_CHANNEL_LABEL[claim.intakeChannel],
    },
    {
      key: 'status',
      header: '상태',
      render: (claim) => <StatusBadge type="claim" status={claim.status} />,
    },
    {
      key: 'action',
      header: '처리',
      align: 'right',
      render: (claim) => (
        <Button
          size="sm"
          isLoading={startingId === claim.claimId}
          disabled={startReview.isPending && startingId !== claim.claimId}
          onClick={(event) => {
            event.stopPropagation();
            handleAction(claim);
          }}
        >
          {actionLabel(claim.status)}
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <FilterPills
        options={filterOptions}
        value={filter}
        onChange={(value) => {
          const next = new URLSearchParams(searchParams);
          if (value === 'ALL') next.delete('status');
          else next.set('status', value);
          setSearchParams(next, { replace: true });
        }}
      />
      {receivedClaimId && (
        <div role="status">
          <InfoBox tone="success">
            {claimNo(receivedClaimId)} 사망 청구를 접수했어요. [심사 시작]을 누르면 심사를 시작해요.
          </InfoBox>
        </div>
      )}
      {actionError && (
        <p role="alert" className="text-danger text-[13px]">
          {actionError}
        </p>
      )}
      <Table
        columns={columns}
        rows={rows}
        rowKey={(claim) => claim.claimId}
        highlightRow={(claim) => claim.claimId === selectedId}
        onRowClick={(claim) => select(claim.claimId)}
        emptyMessage={
          filter === 'ALL'
            ? '접수된 청구가 없어요.'
            : `${CLAIM_STATUS_LABEL[filter]} 상태인 청구가 없어요.`
        }
      />
      <InfoBox tone="plain">청구 건을 선택해 계약 정보와 자동 점검 결과를 확인하세요.</InfoBox>
    </div>
  );
}
