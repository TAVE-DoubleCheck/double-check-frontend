import { useState, type FormEvent, type ReactNode } from 'react';
import { getErrorMessage } from '@/api/client';
import { Button } from '@/components/common/Button';
import { Card, CardTitle } from '@/components/common/Card';
import { Chip, type ChipTone } from '@/components/common/Chip';
import { StatusBadge } from '@/components/common/StatusBadge';
import { TextArea } from '@/components/form/TextArea';
import { TextField } from '@/components/form/TextField';
import {
  AlertCircleIcon,
  CheckCircleIcon,
  CheckIcon,
  MinusCircleIcon,
  XCircleIcon,
} from '@/components/icons';
import { useAddAssessment } from '@/hooks/useAdminQueries';
import {
  contractNo,
  INTAKE_CHANNEL_LABEL,
  personWithRelation,
  type AdminClaimDetail,
  type CheckResult,
  type ClaimCheck,
} from '@/types/adminClaim';
import { CLAIM_TYPE_LABEL } from '@/types/claim';
import { cn } from '@/utils/cn';
import { formatManWon } from '@/utils/format';

/* ───────── 공통: 카드 안 "이름 | 값" 줄 ───────── */

function InfoRows({ rows }: { rows: { label: string; value: ReactNode }[] }) {
  return (
    <dl>
      {rows.map((row) => (
        <div
          key={row.label}
          className="border-line flex min-h-11 items-center gap-4 border-b py-2.5 text-[13px] last:border-b-0"
        >
          <dt className="text-ink-sub w-24 shrink-0">{row.label}</dt>
          <dd className="text-ink min-w-0 font-semibold break-keep">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

const accidentLabel = (claim: AdminClaimDetail) => (claim.type === 'DEATH' ? '사망일' : '사고일');

/* ───────── A 청구 정보 ───────── */

export function ClaimInfoCard({ claim }: { claim: AdminClaimDetail }) {
  return (
    <Card padding="none" className="p-5">
      <CardTitle>A 청구 정보</CardTitle>
      <InfoRows
        rows={[
          { label: '유형', value: CLAIM_TYPE_LABEL[claim.type] },
          { label: accidentLabel(claim), value: claim.accidentDate },
          {
            label: '청구인',
            value: personWithRelation(claim.claimantName, claim.claimantRelation),
          },
          { label: '접수경로', value: INTAKE_CHANNEL_LABEL[claim.intakeChannel] },
          ...(claim.type === 'DISABILITY'
            ? [
                { label: '접수일', value: claim.receivedOn },
                {
                  label: '경위(참고용)',
                  value: (
                    <span className="font-normal whitespace-pre-line">
                      {claim.description || '적지 않음'}
                    </span>
                  ),
                },
              ]
            : []),
        ]}
      />
    </Card>
  );
}

/* ───────── 계약 정보 · 가입 시점 그대로 ───────── */

export function ContractInfoCard({ claim }: { claim: AdminClaimDetail }) {
  const { contract } = claim;
  return (
    <Card padding="none" className="p-5">
      <CardTitle>계약 정보 · 가입 시점 그대로</CardTitle>
      <InfoRows
        rows={[
          { label: '계약번호', value: contractNo(contract.contractId) },
          { label: '상품명', value: contract.productName },
          { label: '상품 버전', value: contract.productVersion },
          { label: '가입금액', value: formatManWon(contract.sumInsured) },
          { label: '계약일', value: contract.contractDate ?? '성립 전' },
          {
            label: '수익자',
            value: personWithRelation(contract.beneficiaryName, contract.beneficiaryRelation),
          },
          {
            label: `${accidentLabel(claim)} 시점`,
            value: contract.statusOnAccidentDate ? (
              <StatusBadge type="contract" status={contract.statusOnAccidentDate} />
            ) : (
              <span className="text-ink-sub font-normal">계약 전</span>
            ),
          },
        ]}
      />
    </Card>
  );
}

/* ───────── B 자동 점검 ───────── */

/** 시안 순서: 1 보장 → 2 계약 시작 → 5 수익자 → 6 중복 → 3 납입기간 → 4 지급률 */
const CHECK_ORDER: ClaimCheck[] = [
  'COVERED_ON_ACCIDENT_DATE',
  'AFTER_CONTRACT_START',
  'BENEFICIARY_MATCH',
  'NOT_DUPLICATE',
  'WITHIN_PAY_TERM',
  'DISABILITY_RATE_50',
];

const checkLabel = (check: ClaimCheck, claim: AdminClaimDetail) =>
  ({
    COVERED_ON_ACCIDENT_DATE: `${accidentLabel(claim)}에 보장 중이었음`,
    AFTER_CONTRACT_START: '계약 시작 이후 사고',
    BENEFICIARY_MATCH: '청구인 = 지정 수익자',
    NOT_DUPLICATE: '진행 중 중복 청구 없음',
    WITHIN_PAY_TERM: '장해 납입기간 중 사고',
    DISABILITY_RATE_50: '장해 지급률 50% 이상',
  })[check];

const RESULT_VIEW: Record<
  CheckResult,
  { label: string; tone: ChipTone; Icon: typeof CheckCircleIcon; iconClass: string }
> = {
  PASS: { label: '통과', tone: 'neutral', Icon: CheckCircleIcon, iconClass: 'text-ink' },
  NOT_APPLICABLE: {
    label: '해당 없음',
    tone: 'muted',
    Icon: MinusCircleIcon,
    iconClass: 'text-ink-sub',
  },
  FAIL: { label: '실패', tone: 'dark', Icon: XCircleIcon, iconClass: 'text-danger' },
  PENDING: {
    label: '판정 필요',
    tone: 'outline',
    Icon: AlertCircleIcon,
    iconClass: 'text-ink-sub',
  },
};

export function AutoCheckCard({ claim }: { claim: AdminClaimDetail }) {
  const rows = CHECK_ORDER.map((check) => claim.checks.find((row) => row.check === check)).filter(
    (row) => row !== undefined,
  );
  return (
    <Card padding="none" className="p-5">
      <h2 className="text-ink text-lg font-bold">B 자동 점검</h2>
      <p className="text-ink-sub mt-1.5 mb-3 text-xs">
        시스템 계산 결과이며 승인 여부는 담당자가 결정합니다.
      </p>
      <ul>
        {rows.map(({ check, result }) => {
          const view = RESULT_VIEW[result];
          return (
            <li
              key={check}
              className="border-line flex min-h-11 items-center gap-2.5 border-b py-2 text-[13px]"
            >
              <view.Icon size={16} className={cn('shrink-0', view.iconClass)} />
              <span
                className={cn(
                  'text-ink min-w-0 flex-1',
                  result === 'FAIL' && 'text-danger font-semibold',
                )}
              >
                {checkLabel(check, claim)}
              </span>
              <Chip tone={view.tone}>{view.label}</Chip>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

/* ───────── C 판정 기록 ───────── */

export function AssessmentCard({ claim }: { claim: AdminClaimDetail }) {
  if (claim.type === 'DEATH') {
    return (
      <Card padding="none" className="p-5">
        <CardTitle>C 판정 기록</CardTitle>
        <p className="bg-surface text-ink-sub rounded-xl px-4 py-5 text-center text-[13px]">
          사망 청구는 장해 판정 기록이 필요하지 않습니다.
        </p>
      </Card>
    );
  }

  return (
    <Card padding="none" className="p-5">
      <CardTitle>C 판정 기록</CardTitle>
      {claim.assessments.length === 0 ? (
        <p className="bg-surface text-ink-sub rounded-xl px-4 py-5 text-center text-[13px]">
          아직 판정 기록이 없어요. 진단서를 보고 합산 장해지급률을 남겨 주세요.
        </p>
      ) : (
        <ol className="space-y-2.5">
          {claim.assessments.map((assessment, index) => (
            <li
              key={assessment.assessmentId}
              className={cn(
                'rounded-xl px-4 py-3 text-[13px]',
                index === 0 ? 'bg-primary-light' : 'bg-surface text-ink-sub',
              )}
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-ink font-bold">
                  합산 장해지급률 {assessment.disabilityRate}%
                  {index === 0 && (
                    <span className="text-primary ml-2 text-xs font-semibold">현재 값</span>
                  )}
                </p>
                <span className="text-ink-sub text-xs">
                  {assessment.assessedOn} · {assessment.assessedByName}
                </span>
              </div>
              <p className="mt-1.5">근거: {assessment.basis}</p>
              <p className="mt-0.5">이유: {assessment.reason}</p>
            </li>
          ))}
        </ol>
      )}
      {claim.status === 'REVIEWING' && <AssessmentForm claimId={claim.claimId} />}
    </Card>
  );
}

type AssessmentErrors = Partial<Record<'rate' | 'basis' | 'reason' | 'request', string>>;

function AssessmentForm({ claimId }: { claimId: number }) {
  const addAssessment = useAddAssessment(claimId);
  const [rate, setRate] = useState('');
  const [basis, setBasis] = useState('');
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<AssessmentErrors>({});

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (addAssessment.isPending) return;
    const rateNumber = Number(rate);
    const inputErrors: AssessmentErrors = {
      rate:
        rate.trim() !== '' && Number.isInteger(rateNumber) && rateNumber >= 0 && rateNumber <= 100
          ? undefined
          : '0~100 사이 정수로 입력해 주세요.',
      basis: basis.trim() ? undefined : '장해분류표 항목을 적어 주세요.',
      reason: reason.trim() ? undefined : '판정 이유를 적어 주세요.',
    };
    setErrors(inputErrors);
    if (inputErrors.rate || inputErrors.basis || inputErrors.reason) return;

    addAssessment.mutate(
      { disabilityRate: rateNumber, basis: basis.trim(), reason: reason.trim() },
      {
        onSuccess: () => {
          setRate('');
          setBasis('');
          setReason('');
        },
        onError: (error) =>
          setErrors({ request: getErrorMessage(error, '판정 기록을 남기지 못했어요.') }),
      },
    );
  };

  return (
    <form noValidate onSubmit={handleSubmit} className="border-line mt-5 border-t pt-5">
      <fieldset disabled={addAssessment.isPending} className="min-w-0 space-y-4">
        <p className="text-ink text-sm font-semibold">새 판정 남기기</p>
        <div className="grid gap-4 sm:grid-cols-[8rem_minmax(0,1fr)]">
          <TextField
            label="합산 지급률"
            inputMode="numeric"
            value={rate}
            onChange={(event) => setRate(event.target.value.replace(/[^0-9]/g, '').slice(0, 3))}
            suffix="%"
            placeholder="0"
            errorMessage={errors.rate}
          />
          <TextField
            label="근거 (장해분류표 항목)"
            value={basis}
            onChange={(event) => setBasis(event.target.value)}
            placeholder="예) 다리의 장해 · 한 다리를 무릎관절 이상에서 잃었을 때"
            maxLength={200}
            errorMessage={errors.basis}
          />
        </div>
        <TextArea
          label="판정 이유"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder="진단서에서 확인한 내용과 합산 방법"
          maxLength={500}
          rows={2}
          errorMessage={errors.reason}
        />
        {errors.request && (
          <p role="alert" className="text-danger text-[13px]">
            {errors.request}
          </p>
        )}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-ink-sub text-xs">
            기록은 고치지 않고 새로 쌓여요. 가장 최근 기록이 현재 값이에요.
          </p>
          <Button
            type="submit"
            variant="outline"
            isLoading={addAssessment.isPending}
            className="shrink-0"
          >
            판정 기록 추가
          </Button>
        </div>
      </fieldset>
    </form>
  );
}

/* ───────── D 서류 확인 ───────── */

/** TODO(백엔드 확인): 서류 수령 기록 API가 없어 지금은 이 화면에서만 체크해요 (새로고침하면 초기화) */
export function DocumentCheckCard({ documents }: { documents: string[] }) {
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const toggle = (name: string) =>
    setChecked((current) => {
      const next = new Set(current);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });

  return (
    <Card padding="none" className="p-5">
      <CardTitle>D 서류 확인</CardTitle>
      <ul className="space-y-2.5">
        {documents.map((name) => {
          const isChecked = checked.has(name);
          return (
            <li key={name}>
              <label className="text-ink flex cursor-pointer items-center gap-2.5 text-[13px]">
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => toggle(name)}
                  className="peer sr-only"
                />
                <span
                  className={cn(
                    'peer-focus-visible:ring-primary/40 flex size-[18px] items-center justify-center rounded-[5px] border-[1.5px] peer-focus-visible:ring-2',
                    isChecked ? 'border-primary bg-primary text-white' : 'border-line bg-white',
                  )}
                >
                  {isChecked && <CheckIcon size={12} strokeWidth={3} />}
                </span>
                {name}
              </label>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
