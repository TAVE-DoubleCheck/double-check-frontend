import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { getErrorMessage, isApiNotReady } from '@/api/client';
import { Button } from '@/components/common/Button';
import { Card, CardTitle } from '@/components/common/Card';
import { InfoBox } from '@/components/common/InfoBox';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState, ErrorState, LoadingState } from '@/components/common/StateViews';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Table, type TableColumn } from '@/components/common/Table';
import { DatePicker } from '@/components/form/DatePicker';
import { Select, type SelectOption } from '@/components/form/Select';
import { TextArea } from '@/components/form/TextArea';
import { myInsurancePath } from '@/constants/routes';
import {
  useMyClaims,
  useMyContracts,
  useRequestDisabilityWaiver,
} from '@/hooks/useInsuranceQueries';
import { useKnownSystemDate } from '@/hooks/useSystemDate';
import { CLAIM_TYPE_LABEL, type MyClaim } from '@/types/claim';
import type { Contract } from '@/types/contract';
import { CONTRACT_STATUS_LABEL, type ContractStatus } from '@/types/status';

/** 장해 납입면제를 신청할 수 없는 계약 상태와 이유 (06-1 목록 아래 안내) */
const NOT_CLAIMABLE_REASON: Partial<Record<ContractStatus, string>> = {
  APPLIED: '청약 상태 계약은 보장이 시작되지 않아 청구할 수 없어요.',
  LAPSED: '실효된 계약은 보장이 멈춰 청구할 수 없어요.',
  PREMIUM_WAIVED: '이미 납입면제 중인 계약은 다시 신청할 필요가 없어요.',
  PAID_UP: '납입이 끝난 계약은 납입면제 대상이 아니에요.',
  TERMINATED: '종료된 계약은 청구할 수 없어요.',
  NOT_ESTABLISHED: '성립하지 않은 계약은 청구할 수 없어요.',
};

const isClaimable = (contract: Contract) => contract.status === 'ACTIVE';

/**
 * 06 보험금 청구 · 06-1 계약 선택 펼침 · 06-2 진단일 달력
 * 고객은 장해(납입면제)만 신청. 사망은 가족 연락 → 직원 접수(09).
 */
export function ClaimNewPage() {
  const contractsQuery = useMyContracts();
  const claimsQuery = useMyClaims();

  return (
    <div className="mx-auto w-full max-w-[1576px]">
      <PageHeader
        title="보험금 청구"
        description="이 상품의 주계약은 사망과 장해(납입면제)만 보장합니다."
      />
      <InfoBox tone="info" title="사망보험금은 수익자(가족)가 보험사에 신청합니다" className="mb-5">
        가족이 우체국에 연락하면 담당 직원이 접수합니다. 이 화면에서는 장해로 인한 보험료 납입면제만
        신청할 수 있습니다.
      </InfoBox>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(20rem,400px)]">
        <Card padding="none" className="min-w-0 p-5 sm:p-6">
          <CardTitle>장해 납입면제 신청</CardTitle>
          {contractsQuery.isPending ? (
            <LoadingState message="계약을 불러오는 중이에요" />
          ) : contractsQuery.isError ? (
            <ErrorState
              message="계약 정보를 불러오지 못했어요."
              onRetry={() => contractsQuery.refetch()}
            />
          ) : (
            <WaiverClaimForm contracts={contractsQuery.data} />
          )}
        </Card>

        <div className="min-w-0 space-y-5">
          {claimsQuery.isPending ? (
            <Card padding="none">
              <LoadingState message="청구 내역을 불러오는 중이에요" />
            </Card>
          ) : isApiNotReady(claimsQuery.error) ? (
            <Card padding="none" className="p-5 sm:p-6">
              <CardTitle>내 청구</CardTitle>
              <EmptyState message="서버에 내 청구 조회 기능이 아직 없어요." />
            </Card>
          ) : claimsQuery.isError ? (
            <Card padding="none">
              <ErrorState
                message="청구 내역을 불러오지 못했어요."
                onRetry={() => claimsQuery.refetch()}
              />
            </Card>
          ) : (
            <MyClaimsPanel claims={claimsQuery.data} />
          )}
        </div>
      </div>
    </div>
  );
}

/* ───────── 신청 폼 (왼쪽) ───────── */

type FormErrors = Partial<
  Record<'contractId' | 'diagnosisDate' | 'description' | 'request', string>
>;

function WaiverClaimForm({ contracts }: { contracts: Contract[] }) {
  const systemDate = useKnownSystemDate();
  const requestWaiver = useRequestDisabilityWaiver();
  const [contractId, setContractId] = useState<string | null>(
    () => contracts.find(isClaimable)?.id ?? null,
  );
  const [diagnosisDate, setDiagnosisDate] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);

  const selectedContract = contracts.find(({ id }) => id === contractId);
  const hasClaimable = contracts.some(isClaimable);

  const options: SelectOption<string>[] = contracts.map((contract) => ({
    value: contract.id,
    label: `${contract.id} ${contract.productName}`,
    meta: CONTRACT_STATUS_LABEL[contract.status],
    disabled: !isClaimable(contract),
  }));
  const footerReasons = [
    ...new Set(
      contracts
        .filter((contract) => !isClaimable(contract))
        .map(({ status }) => NOT_CLAIMABLE_REASON[status])
        .filter(Boolean),
    ),
  ];

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (requestWaiver.isPending) return;

    const inputErrors: FormErrors = {
      contractId: selectedContract ? undefined : '신청할 계약을 선택해 주세요.',
      diagnosisDate: diagnosisDate ? undefined : '장해 진단 확정일을 선택해 주세요.',
      description: description.trim() ? undefined : '사고·질병 경위를 적어 주세요.',
    };
    setErrors(inputErrors);
    if (!selectedContract || !diagnosisDate || !description.trim()) return;

    requestWaiver.mutate(
      { contractId: selectedContract.contractId, diagnosisDate, description: description.trim() },
      {
        onSuccess: () => {
          setSubmittedMessage(
            `${selectedContract.id} 계약의 장해 납입면제 신청을 접수했어요. 심사 결과는 오른쪽 내 청구에서 확인할 수 있어요.`,
          );
          setDiagnosisDate(null);
          setDescription('');
        },
        onError: (error) =>
          setErrors({ request: getErrorMessage(error, '신청하지 못했어요. 다시 시도해 주세요.') }),
      },
    );
  };

  if (contracts.length === 0) {
    return (
      <div className="bg-surface text-ink-sub rounded-xl px-5 py-8 text-center text-sm">
        <p className="text-ink font-semibold">청구할 수 있는 계약이 없어요</p>
        <p className="mt-1.5">보험에 가입하고 첫 보험료를 내면 보장이 시작돼요.</p>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={handleSubmit}>
      <fieldset disabled={requestWaiver.isPending} className="min-w-0 space-y-5">
        <Select
          label="계약"
          options={options}
          value={contractId}
          onChange={(value) => {
            setContractId(value);
            setErrors({});
            setSubmittedMessage(null);
            // 보장 시작 전 날짜가 골라져 있으면 비움
            const contract = contracts.find(({ id }) => id === value);
            if (contract?.contractDate && diagnosisDate && diagnosisDate < contract.contractDate) {
              setDiagnosisDate(null);
            }
          }}
          placeholder="계약을 선택하세요"
          footer={footerReasons.length > 0 ? footerReasons.join(' ') : undefined}
          errorMessage={errors.contractId}
          helperText={
            hasClaimable ? undefined : (
              <>
                지금 청구할 수 있는 계약이 없어요.{' '}
                <Link to={myInsurancePath('contracts')} className="text-primary underline">
                  내 계약 보기
                </Link>
              </>
            )
          }
        />
        <DatePicker
          label="장해 진단 확정일"
          value={diagnosisDate}
          onChange={(value) => {
            setDiagnosisDate(value);
            setErrors((current) => ({ ...current, diagnosisDate: undefined, request: undefined }));
          }}
          maxDate={systemDate ?? undefined}
          minDate={selectedContract?.contractDate ?? undefined}
          helperText="진단서에 적힌 날짜."
          errorMessage={errors.diagnosisDate}
          disabled={!selectedContract}
        />
        <TextArea
          label="사고·질병 경위(참고용)"
          value={description}
          onChange={(event) => {
            setDescription(event.target.value);
            setErrors((current) => ({ ...current, description: undefined, request: undefined }));
          }}
          errorMessage={errors.description}
          placeholder="예) 2026-12-15 교통사고로 오른쪽 다리 수술. 2027-01-20 장해진단."
          maxLength={500}
        />
        <InfoBox tone="neutral">
          장해지급률은 직접 입력하지 않습니다. 담당자가 진단서를 보고 판정합니다.
          <br />
          합산 50% 이상이면 다음 회차부터 납입면제, 보장은 계속됩니다.
        </InfoBox>

        {errors.request && (
          <p role="alert" className="text-danger text-[13px]">
            {errors.request}
          </p>
        )}
        {submittedMessage && (
          <div role="status">
            <InfoBox tone="success">{submittedMessage}</InfoBox>
          </div>
        )}

        <Button
          type="submit"
          size="lg"
          fullWidth
          isLoading={requestWaiver.isPending}
          disabled={!hasClaimable}
        >
          신청하기
        </Button>
      </fieldset>
    </form>
  );
}

/* ───────── 내 청구 + 거절 사유 (오른쪽) ───────── */

function MyClaimsPanel({ claims }: { claims: MyClaim[] }) {
  const [pickedId, setPickedId] = useState<string | null>(null);
  const rejected = claims.filter((claim) => claim.rejection);
  const shownRejection = rejected.find(({ id }) => id === pickedId) ?? rejected[0];

  const columns: TableColumn<MyClaim>[] = [
    { key: 'receivedDate', header: '접수일', render: (claim) => claim.receivedDate },
    { key: 'type', header: '유형', render: (claim) => CLAIM_TYPE_LABEL[claim.type] },
    {
      key: 'status',
      header: '상태',
      render: (claim) => <StatusBadge type="claim" status={claim.status} />,
    },
  ];

  return (
    <>
      <Card padding="none" className="p-5 sm:p-6">
        <CardTitle>내 청구</CardTitle>
        <Table
          columns={columns}
          rows={claims}
          rowKey={(claim) => claim.id}
          highlightRow={(claim) => rejected.length > 1 && claim.id === shownRejection?.id}
          onRowClick={
            rejected.length > 1
              ? (claim) => {
                  if (claim.rejection) setPickedId(claim.id);
                }
              : undefined
          }
          emptyMessage="아직 신청한 청구가 없어요."
        />
      </Card>

      {shownRejection?.rejection && (
        <section
          aria-label="거절 사유"
          className="bg-surface rounded-2xl px-5 py-5 text-[13px] leading-relaxed sm:px-6"
        >
          <h2 className="text-ink mb-2.5 text-base font-bold">
            거절 사유({shownRejection.rejection.decidedDate})
          </h2>
          <p className="text-ink-sub whitespace-pre-line">{shownRejection.rejection.reason}</p>
        </section>
      )}
    </>
  );
}
