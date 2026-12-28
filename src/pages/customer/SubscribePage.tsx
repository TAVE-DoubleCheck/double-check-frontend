import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { skipToken, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getErrorBody, getErrorMessage } from '@/api/client';
import {
  payTermPlanCode,
  subscriptionApi,
  type BeneficiaryRelation,
  type InsuredProfile,
  type SubscriptionProduct,
} from '@/api/subscriptions';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { ErrorState, LoadingState } from '@/components/common/StateViews';
import { Select } from '@/components/form/Select';
import { TextField } from '@/components/form/TextField';
import { AlertCircleIcon } from '@/components/icons';
import { myInsurancePath, ROUTES } from '@/constants/routes';
import { queryKeys } from '@/hooks/useInsuranceQueries';
import { formatManWon, formatWon } from '@/utils/format';

const RELATION_OPTIONS: { value: BeneficiaryRelation; label: string }[] = [
  { value: 'SPOUSE', label: '배우자' },
  { value: 'CHILD', label: '자녀' },
  { value: 'PARENT', label: '부모' },
  { value: 'SIBLING', label: '형제자매' },
];

const INELIGIBLE_CODES = new Set([
  'RATE_NOT_FOUND',
  'PRODUCT_NOT_SUBSCRIBABLE',
  'NO_EFFECTIVE_VERSION',
  'AMOUNT_OUT_OF_RANGE',
  'AMOUNT_NOT_UNIT_MULTIPLE',
]);

const formatInsureTerm = (code: string) => (code === '99' ? '종신' : `${code}년`);

function SubscriptionSection({
  number,
  title,
  children,
}: {
  number: number;
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-[22px]">
      <h2 className="text-ink flex items-center gap-3 text-lg leading-7 font-bold">
        <span className="bg-primary grid size-7 place-items-center rounded-lg text-sm text-white">
          {number}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function SubscriptionForm({
  product,
  profile,
}: {
  product: SubscriptionProduct;
  profile: InsuredProfile;
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const submitLock = useRef(false);
  const paymentOptions = product.payTermPlans.map((plan) => ({
    value: payTermPlanCode(plan),
    label: plan.type === 'FIXED_YEARS' ? `${plan.years}년납` : `${plan.toAge}세납`,
  }));
  const termOptions = product.insureTermCodes.map((code) => ({
    value: code,
    label: formatInsureTerm(code),
  }));
  const { minWon, maxWon } = product.amountRange;
  const amountOptions = Array.from(
    { length: Math.floor((maxWon - minWon) / product.unitAmountWon) + 1 },
    (_, index) => {
      const amount = minWon + index * product.unitAmountWon;
      return { value: amount, label: formatManWon(amount) };
    },
  );
  const [paymentPlan, setPaymentPlan] = useState(paymentOptions[0]?.value ?? '');
  const [insureTermCode, setInsureTermCode] = useState(termOptions[0]?.value ?? '');
  const [amount, setAmount] = useState(
    amountOptions.find(({ value }) => value === 50_000_000)?.value ?? minWon,
  );
  const [beneficiaryName, setBeneficiaryName] = useState('');
  const [beneficiaryRelation, setBeneficiaryRelation] = useState<BeneficiaryRelation>('SPOUSE');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasChangedQuote, setHasChangedQuote] = useState(false);
  const [applicationError, setApplicationError] = useState<string | null>(null);

  const { birthDate, sex } = profile;
  const { productCode } = product;
  const coverage = { payTermPlan: paymentPlan, insureTermCode, amount };
  const quoteRequest = birthDate && sex ? { ...coverage, birthDate, sex } : null;
  const quoteQuery = useQuery({
    queryKey: ['subscription-quote', productCode, quoteRequest],
    queryFn:
      product.subscribable && quoteRequest && paymentPlan && insureTermCode
        ? ({ signal }) => subscriptionApi.getQuote(productCode, quoteRequest, signal)
        : skipToken,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  const quote =
    product.subscribable && quoteQuery.isSuccess && !quoteQuery.isFetching ? quoteQuery.data : null;
  const quoteError = getErrorBody(quoteQuery.error);
  const errorCode = quoteError?.code;
  const insuranceAge = quote?.insuranceAge ?? quoteError?.details?.insuranceAge;
  const isIneligible =
    !product.subscribable || Boolean(errorCode && INELIGIBLE_CODES.has(errorCode));

  const handleCoverageChange = <T,>(setValue: (value: T) => void, value: T) => {
    setApplicationError(null);
    setHasChangedQuote(false);
    setValue(value);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submitLock.current || !quote || !beneficiaryName.trim()) return;
    submitLock.current = true;
    setIsSubmitting(true);
    setApplicationError(null);
    try {
      const { contractNo } = await subscriptionApi.postSubscription({
        ...coverage,
        productCode,
        beneficiaryName: beneficiaryName.trim(),
        beneficiaryRelation,
        expectedVersionId: quote.versionId,
        expectedMonthlyPremium: quote.monthlyPremium,
      });
      void queryClient.invalidateQueries({ queryKey: queryKeys.myContracts });
      navigate(myInsurancePath('contracts', contractNo), { replace: true });
    } catch (error) {
      const code = getErrorBody(error)?.code;
      if (code === 'QUOTE_CHANGED' || (code && INELIGIBLE_CODES.has(code))) {
        setHasChangedQuote(code === 'QUOTE_CHANGED');
        await quoteQuery.refetch();
      } else {
        setApplicationError(getErrorMessage(error, '가입 신청을 처리하지 못했어요.'));
      }
    } finally {
      submitLock.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(300px,30.46%)]"
    >
      <Card
        padding="none"
        className="rounded-[20px]! p-5 shadow-[0_8px_24px_#172b4d0f]! 2xl:p-[27px]"
      >
        <fieldset disabled={isSubmitting} className="min-w-0">
          <SubscriptionSection number={1} title="피보험자">
            <div className="grid gap-x-4 gap-y-[22px] sm:grid-cols-2">
              <TextField
                label="생년월일"
                value={birthDate ? `${birthDate.slice(0, 10)} · 회원정보에서 가져옴` : '—'}
                readOnly
              />
              <TextField label="성별" value={sex ? (sex === 'M' ? '남' : '여') : '—'} readOnly />
            </div>
          </SubscriptionSection>

          <div className="mt-8">
            <SubscriptionSection number={2} title="보장 조건">
              <div className="grid gap-x-4 gap-y-[22px] sm:grid-cols-2">
                <Select
                  label="납입기간"
                  options={paymentOptions}
                  value={paymentPlan}
                  onChange={(value) => handleCoverageChange(setPaymentPlan, value)}
                />
                <Select
                  label="보험기간"
                  options={termOptions}
                  value={insureTermCode}
                  onChange={(value) => handleCoverageChange(setInsureTermCode, value)}
                />
                <Select
                  label="가입금액 (사망 시 받는 금액)"
                  options={amountOptions}
                  value={amount}
                  onChange={(value) => handleCoverageChange(setAmount, value)}
                  helperText={`${formatManWon(product.unitAmountWon)} 단위`}
                  className="sm:col-span-2"
                />
              </div>
            </SubscriptionSection>
          </div>
          <div className="mt-[38px]">
            <SubscriptionSection number={3} title="보험금 받을 사람(수익자)">
              <div className="grid gap-x-4 gap-y-[22px] sm:grid-cols-2">
                <TextField
                  label="이름"
                  value={beneficiaryName}
                  onChange={(event) => setBeneficiaryName(event.target.value)}
                  placeholder="수익자 이름"
                  required
                />
                <Select
                  label="관계"
                  options={RELATION_OPTIONS}
                  value={beneficiaryRelation}
                  onChange={setBeneficiaryRelation}
                />
              </div>
            </SubscriptionSection>
          </div>
        </fieldset>
      </Card>

      <Card
        padding="none"
        className="rounded-[20px]! p-5 shadow-[0_8px_24px_#172b4d0f]! 2xl:p-[27px]"
      >
        {isIneligible ? (
          <div role="alert" className="min-h-32 rounded-2xl bg-[#f1f4f9] p-6">
            <p className="text-ink flex items-center gap-2.5 text-lg leading-7 font-bold">
              <AlertCircleIcon size={22} className="shrink-0" />이 조합으로는 가입할 수 없습니다
            </p>
            <p className="text-ink-sub mt-2 text-sm leading-[22px] font-medium">
              {product.subscribable
                ? getErrorMessage(quoteQuery.error, '보장 조건을 바꿔 보세요.')
                : '현재 가입할 수 없는 상품이에요.'}
            </p>
          </div>
        ) : quoteQuery.isFetching ? (
          <p role="status" className="bg-surface text-ink-sub rounded-xl p-4 text-sm">
            보험료를 계산하는 중이에요.
          </p>
        ) : quote ? (
          <div aria-live="polite" className="bg-primary-light rounded-2xl p-6">
            <p className="text-ink text-sm leading-[26px] font-bold">1회(월) 보험료</p>
            <p className="text-ink mt-1 text-4xl leading-[48px] font-bold tracking-[-0.03em] tabular-nums">
              {formatWon(quote.monthlyPremium)}
            </p>
            <p className="text-ink-sub mt-1 text-sm leading-[22px] font-medium">
              {quote.payTermYears}년간 매달 · {quote.payTermYears * 12}회
            </p>
          </div>
        ) : quoteQuery.isError ? (
          <ErrorState
            message={getErrorMessage(quoteQuery.error, '보험료를 계산하지 못했어요.')}
            onRetry={() => quoteQuery.refetch()}
          />
        ) : (
          <p role="status" className="text-ink-sub text-sm">
            {quoteRequest
              ? '선택할 수 있는 보장 조건이 없어요.'
              : '회원정보에 생년월일과 성별이 필요해요.'}
          </p>
        )}

        <div className="mt-5">
          <h2 className="text-ink text-lg leading-7 font-bold">계산 근거</h2>
          <dl className="mt-1 space-y-1 text-sm">
            {[
              ['보험나이', typeof insuranceAge === 'number' ? `${insuranceAge}세` : '-'],
              [
                '요율',
                quote
                  ? `${formatWon(quote.premiumWonPerUnit)}/${formatManWon(quote.unitAmountWon)}`
                  : '-',
              ],
              [
                '계산',
                quote
                  ? `${quote.premiumWonPerUnit.toLocaleString('ko-KR')} × ${formatManWon(amount).replace(/ 원$/, '')} ÷ ${formatManWon(quote.unitAmountWon).replace(/ 원$/, '')}`
                  : '-',
              ],
              ['상품 버전', (quote?.effectiveFrom ?? product.version.effectiveFrom).slice(0, 10)],
            ].map(([label, value]) => (
              <div
                key={label}
                className="border-line flex min-h-11 items-center justify-between gap-3 border-b py-2"
              >
                <dt className="text-ink-sub shrink-0 leading-[22px] font-medium">{label}</dt>
                <dd className="text-ink text-right leading-[26px] font-bold tabular-nums">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
          <p className="text-ink-sub mt-5 text-xs leading-5">
            고액계약 할인은 반영하지 않았습니다(단순화).
          </p>
        </div>

        {hasChangedQuote && quote && (
          <p role="status" className="bg-primary-light text-ink mt-5 rounded-lg p-3 text-sm">
            보험료 계산 결과가 변경됐어요. 새 월 보험료를 확인한 뒤 다시 가입 신청해 주세요.
          </p>
        )}
        {applicationError && (
          <p role="alert" className="text-danger mt-5 text-sm">
            {applicationError}
          </p>
        )}
        <div className="mt-5 space-y-3">
          <Button
            type="submit"
            size="lg"
            variant={isIneligible ? 'secondary' : 'primary'}
            fullWidth
            isLoading={isSubmitting}
            disabled={!quote || !beneficiaryName.trim()}
          >
            {hasChangedQuote && quote ? '변경된 보험료로 가입 신청' : '가입 신청'}
          </Button>
          <p className="text-ink-sub text-center text-xs leading-5">
            계약은 청약 상태로 생성되며, 첫 보험료 납부 후 보장이 시작됩니다.
          </p>
        </div>
      </Card>
    </form>
  );
}

export function SubscribePage() {
  const { productId = '' } = useParams();
  const productQuery = useQuery({
    queryKey: ['subscription-product', productId],
    queryFn: () => subscriptionApi.getProduct(productId),
    retry: false,
  });
  const profileQuery = useQuery({
    queryKey: ['subscription-insured'],
    queryFn: subscriptionApi.getInsuredProfile,
    staleTime: 0,
    retry: false,
  });

  return (
    <div className="relative mx-auto w-full max-w-[1576px]">
      <Link
        to={`${ROUTES.PRODUCTS}?${new URLSearchParams({ productId })}`}
        className="text-ink-sub hover:text-primary mb-5 inline-flex h-11 items-center gap-3.5 text-base 2xl:absolute 2xl:-top-[78px] 2xl:left-0 2xl:mb-0"
      >
        <span
          aria-hidden="true"
          className="border-line text-ink grid size-11 place-items-center rounded-full border text-[22px]"
        >
          ←
        </span>
        보험 상품으로 돌아가기
      </Link>
      <header className="pt-1 pb-5">
        <h1 className="text-ink text-[32px] leading-[48px] font-bold tracking-[-0.03em]">
          가입하기
        </h1>
        {productQuery.data && (
          <p className="text-ink-sub mt-1 text-base leading-[26px]">
            {productQuery.data.shortName} · {productQuery.data.productCode}
          </p>
        )}
      </header>
      {productQuery.isError || profileQuery.isError ? (
        <Card padding="none">
          <ErrorState
            message={getErrorMessage(
              productQuery.error ?? profileQuery.error,
              '가입 정보를 불러오지 못했어요.',
            )}
            onRetry={() => {
              if (productQuery.isError) void productQuery.refetch();
              if (profileQuery.isError) void profileQuery.refetch();
            }}
          />
        </Card>
      ) : productQuery.isPending || profileQuery.isPending ? (
        <Card padding="none">
          <LoadingState message="가입 정보를 불러오는 중이에요" />
        </Card>
      ) : (
        <SubscriptionForm key={productId} product={productQuery.data} profile={profileQuery.data} />
      )}
    </div>
  );
}
