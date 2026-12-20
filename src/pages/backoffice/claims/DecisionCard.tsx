import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getErrorBody, getErrorMessage } from '@/api/client';
import { Button } from '@/components/common/Button';
import { Card, CardTitle } from '@/components/common/Card';
import { InfoBox } from '@/components/common/InfoBox';
import { Select, type SelectOption } from '@/components/form/Select';
import { TextArea } from '@/components/form/TextArea';
import { ROUTES } from '@/constants/routes';
import { useApproveClaim, useRejectClaim } from '@/hooks/useAdminQueries';
import {
  CHECK_REJECT_REASON,
  payoutNo,
  REJECT_REASON_LABEL,
  REJECT_REASONS_BY_TYPE,
  type AdminClaimDetail,
  type ClaimCheck,
  type RejectReason,
} from '@/types/adminClaim';
import { formatManWon } from '@/utils/format';

/**
 * E 결정 (08) · 거절 사유 펼침 (08-1)
 * - 심사중일 때만 [승인] / [거절]. 승인하면 서버가 자동 점검을 처음부터 다시 해요.
 * - 승인이 점검 실패(409 CLAIM_CHECK_FAILED)로 막히면 실패한 점검에 맞는 거절 사유를 미리 골라 줘요.
 * - 결정이 끝난 청구는 결과만 보여 줘요.
 */
export function DecisionCard({ claim }: { claim: AdminClaimDetail }) {
  return (
    <Card padding="none" className="p-5">
      <CardTitle>E 결정</CardTitle>
      <ExpectedBox claim={claim} />
      {claim.decision ? (
        <DecisionResult claim={claim} />
      ) : (
        <DecisionForm claim={claim} key={claim.status} />
      )}
    </Card>
  );
}

/** 지급 예정액(사망) / 승인 시 처리(장해) */
function ExpectedBox({ claim }: { claim: AdminClaimDetail }) {
  const isDeath = claim.type === 'DEATH';
  return (
    <div className="bg-primary-light mb-4 flex items-center justify-between gap-3 rounded-xl px-4 py-4">
      <div>
        <p className="text-ink text-[13px] font-semibold">
          {isDeath ? '지급 예정액' : '승인 시 처리'}
        </p>
        <p className="text-ink-sub mt-1 text-xs">
          {isDeath ? '가입금액 기준(단순화)' : '다음 회차부터, 보장은 계속'}
        </p>
      </div>
      <p className="text-ink text-xl font-bold">
        {isDeath ? formatManWon(claim.contract.sumInsured) : '보험료 납입면제'}
      </p>
    </div>
  );
}

function DecisionForm({ claim }: { claim: AdminClaimDetail }) {
  const approve = useApproveClaim(claim.claimId);
  const reject = useRejectClaim(claim.claimId);
  const [reason, setReason] = useState<RejectReason | null>(null);
  const [memo, setMemo] = useState('');
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);

  const isReviewing = claim.status === 'REVIEWING';
  const isBusy = approve.isPending || reject.isPending;
  const reasonOptions: SelectOption<RejectReason>[] = REJECT_REASONS_BY_TYPE[claim.type].map(
    (value) => ({ value, label: REJECT_REASON_LABEL[value] }),
  );

  const handleApprove = () => {
    if (isBusy) return;
    setRequestError(null);
    setReasonError(null);
    approve.mutate(undefined, {
      onError: (error) => {
        const body = getErrorBody(error);
        const failed = body?.details?.failedChecks as ClaimCheck[] | undefined;
        if (body?.code === 'CLAIM_CHECK_FAILED' && failed?.length) {
          setReason(CHECK_REJECT_REASON[failed[0]]);
          setRequestError(
            '자동 점검을 통과하지 못해 승인할 수 없어요. B 자동 점검을 확인하고, 맞으면 아래 사유로 거절하세요.',
          );
          return;
        }
        setRequestError(getErrorMessage(error, '승인하지 못했어요. 다시 시도해 주세요.'));
      },
    });
  };

  const handleReject = () => {
    if (isBusy) return;
    setRequestError(null);
    if (!reason) {
      setReasonError('거절 사유를 선택해 주세요.');
      return;
    }
    reject.mutate(
      { reason, memo: memo.trim() || undefined },
      {
        onError: (error) =>
          setRequestError(getErrorMessage(error, '거절하지 못했어요. 다시 시도해 주세요.')),
      },
    );
  };

  return (
    <div className="space-y-4">
      <Button
        size="lg"
        fullWidth
        disabled={!isReviewing || reject.isPending}
        isLoading={approve.isPending}
        onClick={handleApprove}
      >
        승인
      </Button>
      <Select
        label="거절 사유"
        options={reasonOptions}
        value={reason}
        onChange={(value) => {
          setReason(value);
          setReasonError(null);
        }}
        placeholder="선택하세요"
        disabled={!isReviewing || isBusy}
        errorMessage={reasonError}
      />
      {reason && (
        <TextArea
          label="메모 (선택)"
          value={memo}
          onChange={(event) => setMemo(event.target.value)}
          placeholder="고객에게 보일 설명이나 참고 내용"
          maxLength={500}
          rows={2}
          disabled={isBusy}
        />
      )}
      <Button
        variant="outlineDark"
        size="lg"
        fullWidth
        disabled={!isReviewing || approve.isPending}
        isLoading={reject.isPending}
        onClick={handleReject}
      >
        거절
      </Button>
      {requestError && (
        <p role="alert" className="text-danger text-[13px]">
          {requestError}
        </p>
      )}
      <p className="text-ink-sub text-xs break-keep">
        {!isReviewing
          ? '심사를 시작해야 승인·거절할 수 있어요.'
          : claim.type === 'DEATH'
            ? '승인 시 자동 점검을 다시 수행합니다. 승인 후 지급 대기로 이동합니다.'
            : '승인 시 자동 점검을 다시 수행합니다. 승인하면 계약이 납입면제로 바뀝니다.'}
      </p>
    </div>
  );
}

function DecisionResult({ claim }: { claim: AdminClaimDetail }) {
  const decision = claim.decision!;
  if (decision.rejectReason) {
    return (
      <InfoBox tone="alert" title={`거절 · ${decision.decidedOn} · ${decision.decidedByName}`}>
        <p>사유: {REJECT_REASON_LABEL[decision.rejectReason]}</p>
        {decision.rejectMemo && <p className="whitespace-pre-line">메모: {decision.rejectMemo}</p>}
      </InfoBox>
    );
  }
  return (
    <InfoBox tone="success" title={`승인 · ${decision.decidedOn} · ${decision.decidedByName}`}>
      {claim.type === 'DISABILITY' ? (
        '계약을 납입면제로 바꿨어요. 다음 회차부터 보험료를 받지 않아요.'
      ) : decision.payoutId ? (
        <>
          {payoutNo(decision.payoutId)}{' '}
          {claim.status === 'PAID' ? '지급을 마쳤어요.' : '지급 대기 목록에 올렸어요.'}{' '}
          <Link
            to={`${ROUTES.ADMIN_PAYMENTS}${claim.status === 'PAID' ? '?tab=paid' : ''}`}
            className="text-primary font-semibold underline"
          >
            지급 화면으로
          </Link>
        </>
      ) : null}
    </InfoBox>
  );
}
