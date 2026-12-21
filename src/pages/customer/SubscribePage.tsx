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
import { PageHeader } from '@/components/common/PageHeader';
import { ErrorState, LoadingState } from '@/components/common/StateViews';
import { Select } from '@/components/form/Select';
import { TextField } from '@/components/form/TextField';
import { AlertCircleIcon } from '@/components/icons';
import { myInsurancePath, ROUTES } from '@/constants/routes';
import { queryKeys } from '@/hooks/useInsuranceQueries';
import { formatDate, formatManWon, formatWon } from '@/utils/format';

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
    <section className="space-y-3">
      <h2 className="text-ink flex items-center gap-2.5 text-base font-bold">
        <span className="bg-primary grid size-6 place-items-center rounded-md text-xs text-white">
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
  const errorCode = getErrorBody(quoteQuery.error)?.code;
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
      className="grid items-start gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)]"
    >
      <Card>
        <fieldset disabled={isSubmitting} className="min-w-0 space-y-6">
          <SubscriptionSection number={1} title="피보험자">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label="생년월일"
                value={birthDate ? `${formatDate(birthDate)} · 회원정보에서 가져옴` : '—'}
                readOnly
              />
              <TextField label="성별" value={sex ? (sex === 'M' ? '남' : '여') : '—'} readOnly />
            </div>
          </SubscriptionSection>

          <SubscriptionSection number={2} title="보장 조건">
            <div className="grid gap-4 sm:grid-cols-2">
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

          <SubscriptionSection number={3} title="보험금 받을 사람 (수익자)">
            <div className="grid gap-4 sm:grid-cols-2">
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
        </fieldset>
      </Card>

      <Card className="space-y-5">
        {isIneligible ? (
          <div role="alert" className="text-danger flex gap-2 rounded-xl bg-red-50 p-4 text-sm">
            <AlertCircleIcon size={18} className="shrink-0" />
            <div>
              <p className="font-bold">이 조합으로는 가입할 수 없습니다</p>
              <p className="text-ink-sub mt-1">
                {product.subscribable
                  ? getErrorMessage(quoteQuery.error, '보장 조건을 바꿔 보세요.')
                  : '현재 가입할 수 없는 상품이에요.'}
              </p>
            </div>
          </div>
        ) : quoteQuery.isFetching ? (
          <p role="status" className="bg-surface text-ink-sub rounded-xl p-4 text-sm">
            보험료를 계산하는 중이에요.
          </p>
        ) : quote ? (
          <div aria-live="polite" className="bg-primary-light rounded-xl p-4">
            <p className="text-ink text-sm font-semibold">1회(월) 보험료</p>
            <p className="text-ink text-[30px] leading-tight font-bold tabular-nums">
              {formatWon(quote.monthlyPremium)}
            </p>
            <p className="text-ink-sub mt-1 text-xs">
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

        <div>
          <h2 className="text-ink text-base font-bold">계산 근거</h2>
          <dl className="divide-line divide-y text-sm">
            {[
              ['보험나이', quote ? `${quote.insuranceAge}세` : '—'],
              [
                '요율',
                quote
                  ? `${formatWon(quote.premiumWonPerUnit)} / ${formatManWon(quote.unitAmountWon)}`
                  : '—',
              ],
              [
                '계산',
                quote
                  ? `${formatWon(quote.premiumWonPerUnit)} × ${formatManWon(amount)} ÷ ${formatManWon(quote.unitAmountWon)}`
                  : '—',
              ],
              ['상품 버전', formatDate(quote?.effectiveFrom ?? product.version.effectiveFrom)],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-3 py-2.5">
                <dt className="text-ink-sub shrink-0">{label}</dt>
                <dd className="text-ink text-right font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="text-ink-sub mt-2 text-xs">고액계약 할인은 반영하지 않았어요.</p>
        </div>

        {hasChangedQuote && quote && (
          <p role="status" className="bg-primary-light text-ink rounded-lg p-3 text-sm">
            보험료 계산 결과가 변경됐어요. 새 월 보험료를 확인한 뒤 다시 가입 신청해 주세요.
          </p>
        )}
        {applicationError && (
          <p role="alert" className="text-danger text-sm">
            {applicationError}
          </p>
        )}
        <div className="space-y-2">
          <Button
            type="submit"
            size="lg"
            fullWidth
            isLoading={isSubmitting}
            disabled={!quote || !beneficiaryName.trim()}
          >
            {hasChangedQuote && quote ? '변경된 보험료로 가입 신청' : '가입 신청'}
          </Button>
          <p className="text-ink-sub text-center text-xs">
            신청하면 청약 상태가 되며, 1회차 보험료를 낸 날부터 보장이 시작돼요.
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
    <div className="mx-auto w-full max-w-[1576px]">
      <Link
        to={`${ROUTES.PRODUCTS}?${new URLSearchParams({ productId })}`}
        className="text-ink-sub hover:text-primary mb-6 inline-flex min-h-10 items-center gap-2 text-sm font-semibold"
      >
        <span aria-hidden="true">←</span> 보험 상품으로 돌아가기
      </Link>
      <PageHeader title="가입하기" description={productQuery.data?.shortName} />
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
