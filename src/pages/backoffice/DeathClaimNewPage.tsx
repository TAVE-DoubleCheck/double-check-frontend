import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { getErrorMessage, isApiNotReady } from '@/api/client';
import { Button } from '@/components/common/Button';
import { Card, CardTitle } from '@/components/common/Card';
import { InfoBox } from '@/components/common/InfoBox';
import { PageHeader } from '@/components/common/PageHeader';
import { Spinner } from '@/components/common/Spinner';
import { StatusBadge } from '@/components/common/StatusBadge';
import { DatePicker } from '@/components/form/DatePicker';
import { Select, type SelectOption } from '@/components/form/Select';
import { TextField } from '@/components/form/TextField';
import { ROUTES } from '@/constants/routes';
import { useContractSearch, useReceiveDeathClaim } from '@/hooks/useAdminQueries';
import { useKnownSystemDate } from '@/hooks/useSystemDate';
import {
  contractNo,
  personWithRelation,
  RELATION_LABEL,
  type BeneficiaryRelation,
  type ContractLookup,
} from '@/types/adminClaim';
import { cn } from '@/utils/cn';
import { ClaimReviewTabs } from './claims/ClaimReviewTabs';
import { selectedClaim } from './claims/selectedClaim';

/** 09-2 피보험자와의 관계 (백엔드가 받는 4개 = 계약 수익자 관계 코드) */
const RELATION_OPTIONS: SelectOption<BeneficiaryRelation>[] = (
  ['SPOUSE', 'CHILD', 'PARENT', 'SIBLING'] as const
).map((value) => ({ value, label: RELATION_LABEL[value] }));

type FormErrors = Partial<
  Record<'keyword' | 'contract' | 'deathDate' | 'claimantName' | 'relation' | 'request', string>
>;

/** 접수 직후 청구 목록에서 보여 줄 안내 (navigate state) */
export interface ReceivedState {
  receivedClaimId: number;
}

/**
 * 09 사망 청구 접수 · 09-1 사망일 달력 · 09-2 관계 선택 · 09-A 긴 버튼 개선안(A안)
 * 유족이 연락하면 직원이 대신 접수. 계약을 찾고 → 사망일·청구인을 넣고 → [접수하기]
 * 청구인이 지정 수익자와 달라도 접수는 됨 (심사 때 점검 5에서 확인)
 */
export function DeathClaimNewPage() {
  const navigate = useNavigate();
  const systemDate = useKnownSystemDate();
  const receiveClaim = useReceiveDeathClaim();

  const [keywordInput, setKeywordInput] = useState('');
  const [keyword, setKeyword] = useState('');
  const [contract, setContract] = useState<ContractLookup | null>(null);
  const [deathDate, setDeathDate] = useState<string | null>(null);
  const [claimantName, setClaimantName] = useState('');
  const [relation, setRelation] = useState<BeneficiaryRelation | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});

  const searchQuery = useContractSearch(keyword);
  const results = searchQuery.data ?? [];

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = keywordInput.trim();
    if (!trimmed) {
      setErrors({ keyword: '계약번호나 피보험자 이름을 입력해 주세요.' });
      return;
    }
    setErrors({});
    setContract(null);
    if (trimmed === keyword) searchQuery.refetch();
    setKeyword(trimmed);
  };

  // 결과가 딱 1건이면 바로 고름
  const shownContract = contract ?? (results.length === 1 ? results[0] : null);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (receiveClaim.isPending) return;
    const name = claimantName.trim();
    const inputErrors: FormErrors = {
      contract: shownContract ? undefined : '먼저 계약을 찾아 골라 주세요.',
      deathDate: deathDate ? undefined : '사망일을 선택해 주세요.',
      claimantName: name ? undefined : '청구인 이름을 입력해 주세요.',
      relation: relation ? undefined : '피보험자와의 관계를 선택해 주세요.',
    };
    setErrors(inputErrors);
    if (!shownContract || !deathDate || !name || !relation) return;

    receiveClaim.mutate(
      {
        contractId: shownContract.contractId,
        deathDate,
        claimantName: name,
        claimantRelation: relation,
      },
      {
        onSuccess: (created) => {
          selectedClaim.set(created.claimId);
          navigate(ROUTES.ADMIN_CLAIMS, {
            state: { receivedClaimId: created.claimId } satisfies ReceivedState,
          });
        },
        onError: (error) =>
          setErrors({ request: getErrorMessage(error, '접수하지 못했어요. 다시 시도해 주세요.') }),
      },
    );
  };

  return (
    <div className="mx-auto w-full max-w-[1576px]">
      <PageHeader
        title="사망 청구 접수"
        description="유족이 우체국에 연락하면 직원이 대신 접수합니다."
      />
      <ClaimReviewTabs value="death" />

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(20rem,360px)]">
        <Card padding="none" className="min-w-0 p-5 sm:p-6">
          <CardTitle>계약 찾기</CardTitle>

          {/* 계약 찾기 */}
          <form noValidate onSubmit={handleSearch} className="flex items-start gap-2.5">
            <TextField
              aria-label="계약번호 또는 피보험자 이름"
              value={keywordInput}
              onChange={(event) => setKeywordInput(event.target.value)}
              placeholder="C-000098"
              helperText="계약번호 또는 피보험자 이름"
              errorMessage={errors.keyword}
              className="min-w-0 flex-1"
            />
            <Button type="submit" size="lg" className="w-[4.5rem] px-0">
              찾기
            </Button>
          </form>

          <div className="mt-4">
            {searchQuery.isFetching ? (
              <div className="bg-surface text-ink-sub flex items-center gap-2 rounded-xl px-4 py-5 text-sm">
                <Spinner size={16} className="text-primary" /> 계약을 찾는 중이에요
              </div>
            ) : searchQuery.isError ? (
              <p role="alert" className="text-danger text-[13px]">
                {isApiNotReady(searchQuery.error)
                  ? '서버에 계약 찾기 기능이 아직 없어요.'
                  : getErrorMessage(searchQuery.error, '계약을 찾지 못했어요. 다시 시도해 주세요.')}
              </p>
            ) : keyword && results.length === 0 ? (
              <div className="bg-surface text-ink-sub rounded-xl px-4 py-5 text-sm">
                ‘{keyword}’에 해당하는 계약이 없어요. 계약번호나 이름을 다시 확인해 주세요.
              </div>
            ) : shownContract ? (
              <ContractSummary
                contract={shownContract}
                onChange={results.length > 1 ? () => setContract(null) : undefined}
              />
            ) : results.length > 1 ? (
              <ContractChoices
                contracts={results}
                onPick={(picked) => {
                  setContract(picked);
                  setErrors((current) => ({ ...current, contract: undefined }));
                }}
              />
            ) : null}
            {errors.contract && (
              <p role="alert" className="text-danger mt-1.5 text-[13px]">
                {errors.contract}
              </p>
            )}
          </div>

          {/* 접수 내용 */}
          <form noValidate onSubmit={handleSubmit} className="mt-6">
            <fieldset disabled={receiveClaim.isPending} className="min-w-0 space-y-5">
              <DatePicker
                label="사망일"
                value={deathDate}
                onChange={(value) => {
                  setDeathDate(value);
                  setErrors((current) => ({
                    ...current,
                    deathDate: undefined,
                    request: undefined,
                  }));
                }}
                maxDate={systemDate ?? undefined}
                errorMessage={errors.deathDate}
                className="max-w-[15rem]"
              />
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField
                  label="청구인 이름"
                  value={claimantName}
                  onChange={(event) => {
                    setClaimantName(event.target.value);
                    setErrors((current) => ({ ...current, claimantName: undefined }));
                  }}
                  placeholder="유족 이름"
                  maxLength={30}
                  errorMessage={errors.claimantName}
                />
                <Select
                  label="피보험자와의 관계"
                  options={RELATION_OPTIONS}
                  value={relation}
                  onChange={(value) => {
                    setRelation(value);
                    setErrors((current) => ({ ...current, relation: undefined }));
                  }}
                  placeholder="선택하세요"
                  errorMessage={errors.relation}
                />
              </div>

              {errors.request && (
                <p role="alert" className="text-danger text-[13px]">
                  {errors.request}
                </p>
              )}

              {/* 09-A: 구분선 + 왼쪽 안내 한 줄 + 오른쪽 고정 폭 버튼 */}
              <div className="border-line flex flex-col gap-3 border-t pt-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-ink-sub text-[13px]">
                  입력한 내용으로 사망 청구를 접수해요. 접수 후 청구 목록에서 확인할 수 있어요.
                </p>
                <Button
                  type="submit"
                  size="lg"
                  isLoading={receiveClaim.isPending}
                  className="w-full shrink-0 sm:w-40"
                >
                  접수하기
                </Button>
              </div>
            </fieldset>
          </form>
        </Card>

        <InfoBox tone="info" title="청구인이 지정 수익자와 다르면" className="rounded-2xl p-5">
          접수는 가능합니다. 심사 화면 자동 점검에서 청구인과 수익자의 일치 여부를 확인합니다.
        </InfoBox>
      </div>
    </div>
  );
}

/** 찾은 계약 한 건 (피보험자 · 상품 · 상태 · 지정 수익자) */
function ContractSummary({
  contract,
  onChange,
}: {
  contract: ContractLookup;
  onChange?: () => void;
}) {
  const cells = [
    { label: '피보험자', value: contract.insuredName },
    { label: '상품', value: contract.productName },
    { label: '상태', value: <StatusBadge type="contract" status={contract.status} /> },
    {
      label: '지정 수익자',
      value: personWithRelation(contract.beneficiaryName, contract.beneficiaryRelation),
    },
  ];
  return (
    <div className="bg-surface rounded-xl px-4 py-4">
      <div className="flex items-start justify-between gap-3">
        <dl className="grid flex-1 grid-cols-2 gap-x-4 gap-y-3 md:grid-cols-[1fr_1fr_0.8fr_1fr]">
          {cells.map((cell) => (
            <div key={cell.label} className="min-w-0">
              <dt className="text-ink-sub text-xs">{cell.label}</dt>
              <dd className="text-ink mt-1 truncate text-sm font-semibold">{cell.value}</dd>
            </div>
          ))}
        </dl>
        {onChange && (
          <Button variant="ghost" size="sm" onClick={onChange}>
            다시 고르기
          </Button>
        )}
      </div>
      <p className="text-ink-muted mt-3 text-xs">{contractNo(contract.contractId)}</p>
    </div>
  );
}

/** 이름으로 찾아 여러 건이 나오면 고르기 */
function ContractChoices({
  contracts,
  onPick,
}: {
  contracts: ContractLookup[];
  onPick: (contract: ContractLookup) => void;
}) {
  return (
    <div className="border-line rounded-xl border">
      <p className="text-ink-sub border-line border-b px-4 py-2.5 text-xs">
        계약 {contracts.length}건이 있어요. 접수할 계약을 고르세요.
      </p>
      <ul>
        {contracts.map((contract, index) => (
          <li key={contract.contractId}>
            <button
              type="button"
              onClick={() => onPick(contract)}
              className={cn(
                'hover:bg-surface flex w-full items-center gap-4 px-4 py-3 text-left text-sm',
                index > 0 && 'border-line border-t',
              )}
            >
              <span className="text-ink w-24 font-semibold">{contractNo(contract.contractId)}</span>
              <span className="text-ink w-16">{contract.insuredName}</span>
              <span className="text-ink-sub min-w-0 flex-1 truncate">{contract.productName}</span>
              <StatusBadge type="contract" status={contract.status} />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
