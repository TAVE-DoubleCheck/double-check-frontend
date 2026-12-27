import { useEffect, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getErrorBody, getErrorMessage, isApiNotReady } from '@/api/client';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState, ErrorState, LoadingState } from '@/components/common/StateViews';
import { StatusBadge } from '@/components/common/StatusBadge';
import { ROUTES } from '@/constants/routes';
import { useAdminClaim, useStartReview } from '@/hooks/useAdminQueries';
import { claimNo, type AdminClaimDetail } from '@/types/adminClaim';
import { CLAIM_TYPE_LABEL } from '@/types/claim';
import { ClaimReviewTabs } from './claims/ClaimReviewTabs';
import { DecisionCard } from './claims/DecisionCard';
import {
  AssessmentCard,
  AutoCheckCard,
  ClaimInfoCard,
  ContractInfoCard,
  DocumentCheckCard,
} from './claims/ReviewPanels';
import { selectedClaim } from './claims/selectedClaim';

/**
 * 08 심사 상세 · 08-1 거절 사유 펼침
 * 3단: [A 청구 정보 · 계약 정보] [B 자동 점검 · C 판정 기록] [D 서류 확인 · E 결정]
 * 접수 상태면 제목 옆 [심사 시작]으로 심사중으로 바꾼 뒤 결정할 수 있어요.
 */
export function ClaimDetailPage() {
  const claimId = Number(useParams().claimId);
  const claimQuery = useAdminClaim(claimId);

  useEffect(() => {
    if (Number.isFinite(claimId)) selectedClaim.set(claimId);
  }, [claimId]);

  if (claimQuery.isPending) {
    return (
      <Shell title="심사 상세">
        <Card padding="none">
          <LoadingState message="청구를 불러오는 중이에요" />
        </Card>
      </Shell>
    );
  }

  if (claimQuery.isError) {
    const notFound = getErrorBody(claimQuery.error)?.code === 'CLAIM_NOT_FOUND';
    return (
      <Shell title="심사 상세">
        <Card padding="none">
          {notFound ? (
            <div className="text-ink-sub flex flex-col items-center gap-3 py-16 text-sm">
              <p>청구를 찾을 수 없어요. 청구 목록에서 다시 골라 주세요.</p>
              <Link to={ROUTES.ADMIN_CLAIMS} className="text-primary font-semibold underline">
                청구 목록으로
              </Link>
            </div>
          ) : isApiNotReady(claimQuery.error) ? (
            <EmptyState message="서버에 청구 상세 조회 기능이 아직 없어요." />
          ) : (
            <ErrorState
              message={getErrorMessage(claimQuery.error, '청구를 불러오지 못했어요.')}
              onRetry={() => claimQuery.refetch()}
            />
          )}
        </Card>
      </Shell>
    );
  }

  return <ClaimReview claim={claimQuery.data} />;
}

function Shell({
  title,
  description,
  badge,
  action,
  children,
}: {
  title: string;
  description?: string;
  badge?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-[1576px]">
      <PageHeader title={title} description={description} badge={badge} action={action} />
      <ClaimReviewTabs value="detail" />
      {children}
    </div>
  );
}

function ClaimReview({ claim }: { claim: AdminClaimDetail }) {
  const startReview = useStartReview();
  const [startError, setStartError] = useState<string | null>(null);

  const description = claim.reviewerName
    ? `담당 ${claim.reviewerName} · 심사 시작 ${claim.reviewStartedOn}`
    : `접수 ${claim.receivedOn} · 아직 심사를 시작하지 않았어요`;

  return (
    <Shell
      title={`${claimNo(claim.claimId)} ${CLAIM_TYPE_LABEL[claim.type]} 청구 심사`}
      description={description}
      badge={<StatusBadge type="claim" status={claim.status} />}
      action={
        claim.status === 'RECEIVED' && (
          <div className="flex flex-col items-end gap-1.5">
            <Button
              isLoading={startReview.isPending}
              onClick={() => {
                setStartError(null);
                startReview.mutate(claim.claimId, {
                  onError: (error) =>
                    setStartError(getErrorMessage(error, '심사를 시작하지 못했어요.')),
                });
              }}
            >
              심사 시작
            </Button>
            {startError && (
              <p role="alert" className="text-danger text-[13px]">
                {startError}
              </p>
            )}
          </div>
        )
      }
    >
      <div className="grid items-start gap-5 lg:grid-cols-2 xl:grid-cols-3">
        <div className="min-w-0 space-y-5">
          <ClaimInfoCard claim={claim} />
          <ContractInfoCard claim={claim} />
        </div>
        <div className="min-w-0 space-y-5">
          <AutoCheckCard claim={claim} />
          <AssessmentCard claim={claim} />
        </div>
        <div className="min-w-0 space-y-5">
          <DocumentCheckCard documents={claim.documents} key={claim.claimId} />
          <DecisionCard claim={claim} />
        </div>
      </div>
    </Shell>
  );
}
