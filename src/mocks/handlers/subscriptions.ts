import { http, HttpResponse } from 'msw';
import {
  payTermPlanCode,
  type InsuredProfile,
  type PayTermPlan,
  type PremiumQuote,
  type PremiumQuoteRequest,
  type SubscriptionProduct,
  type SubscriptionRequest,
} from '@/api/subscriptions';
import { MOCK_SYSTEM_DATE } from '@/hooks/useSystemDate';
import { loadInsurance, saveInsurance } from '@/mocks/data/insurance';
import {
  apiPath,
  errorResponse,
  forbidden,
  getMockUser,
  unauthorized,
  withDelay,
} from '@/mocks/utils';
import { products } from '@/pages/customer/products/productCatalog';
import type { Contract } from '@/types/contract';

const UNIT_AMOUNT = 10_000_000;
const VERSION = { versionId: 12, effectiveFrom: '2026-09-16' };
const PAYMENT_PLANS: PayTermPlan[] = [
  ...[10, 15, 20, 30].map((years) => ({ type: 'FIXED_YEARS' as const, years })),
  { type: 'TO_AGE', toAge: 80 },
];

const getInsuranceAge = (birthDate: string) => {
  const [year, month, day] = birthDate.split('-').map(Number);
  const [businessYear, businessMonth, businessDay] = MOCK_SYSTEM_DATE.split('-').map(Number);
  const months = (businessYear - year) * 12 + businessMonth - month - Number(businessDay < day);
  return Math.floor((months + 6) / 12);
};

const calculateMockQuote = (
  productCode: string,
  request: PremiumQuoteRequest,
): PremiumQuote | Response => {
  const product = products.find(({ id }) => id === productCode);
  if (!product) return errorResponse(404, 'PRODUCT_NOT_FOUND', '상품을 찾을 수 없어요.');
  if (!product.canSubscribe)
    return errorResponse(409, 'PRODUCT_NOT_SUBSCRIBABLE', '현재 가입할 수 없는 상품이에요.');
  if (
    request.amount < UNIT_AMOUNT ||
    request.amount > UNIT_AMOUNT * 10 ||
    request.amount % UNIT_AMOUNT !== 0
  ) {
    return errorResponse(400, 'AMOUNT_OUT_OF_RANGE', '가입금액을 확인해 주세요.');
  }
  if (request.birthDate > MOCK_SYSTEM_DATE) {
    return errorResponse(400, 'BIRTH_DATE_IN_FUTURE', '생년월일을 확인해 주세요.');
  }

  const plan = PAYMENT_PLANS.find((option) => payTermPlanCode(option) === request.payTermPlan);
  const insuranceAge = getInsuranceAge(request.birthDate);
  const payTermYears = plan?.type === 'FIXED_YEARS' ? plan.years : 80 - insuranceAge;
  const minAge = product.plan === '1종' ? 15 : 20;
  const maxAge = product.plan === '2종' && request.sex === 'M' ? 66 : 70;
  if (
    !plan ||
    request.insureTermCode !== '99' ||
    !Number.isFinite(insuranceAge) ||
    insuranceAge < minAge ||
    insuranceAge > maxAge ||
    insuranceAge + payTermYears > 80 ||
    (plan.type === 'TO_AGE' && product.plan === '2종' && request.sex === 'M' && insuranceAge > 54)
  ) {
    const paymentLabel =
      plan?.type === 'FIXED_YEARS'
        ? `${plan.years}년납`
        : plan
          ? `${plan.toAge}세납`
          : '선택한 납입기간';
    const termLabel = request.insureTermCode === '99' ? '종신' : `${request.insureTermCode}년`;
    return HttpResponse.json(
      {
        code: 'RATE_NOT_FOUND',
        message: `보험나이 ${insuranceAge}세 · ${request.sex === 'M' ? '남' : '여'} · ${paymentLabel} · ${termLabel} 조합의 보험료 표가 없습니다. 납입기간을 바꿔 보세요.`,
        details: { insuranceAge: Number.isFinite(insuranceAge) ? insuranceAge : null },
      },
      { status: 409 },
    );
  }

  // 개발 시 시안의 금액을 재현하는 예시 요율.
  const premiumWonPerUnit = Math.round(
    ((33_070 +
      (insuranceAge - 30) * 390 +
      (request.sex === 'W' ? -2_000 : 0) +
      (product.plan === '2종' ? 4_000 : 0) +
      (product.refund === '50%형' ? -3_000 : 0)) *
      10) /
      payTermYears,
  );
  return {
    ...VERSION,
    insuranceAge,
    payTermYears,
    unitAmountWon: UNIT_AMOUNT,
    premiumWonPerUnit,
    monthlyPremium: premiumWonPerUnit * (request.amount / UNIT_AMOUNT),
  };
};

const insuredProfile = (user: NonNullable<ReturnType<typeof getMockUser>>): InsuredProfile => ({
  birthDate: user.birthDate ?? null,
  sex: user.gender === 'MALE' ? 'M' : user.gender === 'FEMALE' ? 'W' : null,
});

export const subscriptionHandlers = [
  http.get(apiPath('/api/me'), async ({ request }) => {
    await withDelay();
    const user = getMockUser(request);
    return user ? HttpResponse.json(insuredProfile(user)) : unauthorized();
  }),

  http.get(apiPath('/api/products/:productCode'), async ({ params }) => {
    await withDelay();
    const product = products.find(({ id }) => id === params.productCode);
    if (!product) return errorResponse(404, 'PRODUCT_NOT_FOUND', '상품을 찾을 수 없어요.');
    return HttpResponse.json<SubscriptionProduct>({
      productCode: product.id,
      shortName: product.name,
      subscribable: product.canSubscribe,
      version: VERSION,
      unitAmountWon: UNIT_AMOUNT,
      amountRange: { minWon: UNIT_AMOUNT, maxWon: UNIT_AMOUNT * 10 },
      payTermPlans: product.canSubscribe ? PAYMENT_PLANS : [],
      insureTermCodes: product.canSubscribe ? ['99'] : [],
    });
  }),

  http.get(apiPath('/api/products/:productCode/quote'), async ({ params, request }) => {
    await withDelay();
    const search = new URL(request.url).searchParams;
    const sex = search.get('sex');
    if (sex !== 'M' && sex !== 'W') {
      return errorResponse(400, 'VALIDATION_ERROR', '피보험자의 성별을 확인해 주세요.');
    }
    const result = calculateMockQuote(String(params.productCode), {
      birthDate: search.get('birthDate') ?? '',
      sex,
      payTermPlan: search.get('payTermPlan') ?? '',
      insureTermCode: search.get('insureTermCode') ?? '',
      amount: Number(search.get('amount')),
    });
    return result instanceof Response ? result : HttpResponse.json(result);
  }),

  http.post(apiPath('/api/contracts'), async ({ request }) => {
    await withDelay();
    const user = getMockUser(request);
    if (!user) return unauthorized();
    if (user.role !== 'CUSTOMER') return forbidden();

    const { birthDate, sex } = insuredProfile(user);
    const body = (await request.json()) as SubscriptionRequest;
    if (
      !birthDate ||
      !sex ||
      !body.beneficiaryName?.trim() ||
      !['SPOUSE', 'CHILD', 'PARENT', 'SIBLING'].includes(body.beneficiaryRelation)
    ) {
      return errorResponse(400, 'VALIDATION_ERROR', '피보험자와 수익자 정보를 확인해 주세요.');
    }

    const quote = calculateMockQuote(body.productCode, { ...body, birthDate, sex });
    if (quote instanceof Response) return quote;
    if (
      quote.versionId !== body.expectedVersionId ||
      quote.monthlyPremium !== body.expectedMonthlyPremium
    ) {
      return errorResponse(409, 'QUOTE_CHANGED', '보험료가 변경됐어요. 다시 계산해 주세요.');
    }

    const product = products.find(({ id }) => id === body.productCode)!;
    const store = loadInsurance(user.id);
    const nextNumber =
      Math.max(0, ...store.contracts.map(({ id }) => Number(id.split('-')[1]) || 0)) + 1;
    const contractNo = `C-${String(nextNumber).padStart(6, '0')}`;
    const graceEnd = new Date(`${MOCK_SYSTEM_DATE}T00:00:00Z`);
    graceEnd.setUTCDate(graceEnd.getUTCDate() + 30);
    const payBy = graceEnd.toISOString().slice(0, 10);
    const [year, month, day] = MOCK_SYSTEM_DATE.split('-').map(Number);
    const contract: Contract = {
      id: contractNo,
      productId: product.id,
      productName: product.name,
      shortName: product.name.replace('(무)하나로', ''),
      status: 'APPLIED',
      sumInsured: body.amount,
      monthlyPremium: quote.monthlyPremium,
      contractDate: MOCK_SYSTEM_DATE,
      paymentYears: quote.payTermYears,
      paymentEndMonth: new Date(Date.UTC(year + quote.payTermYears, month - 2, 1))
        .toISOString()
        .slice(0, 7),
      totalInstallments: quote.payTermYears * 12,
      coveragePeriod: '종신',
      beneficiary: body.beneficiaryName.trim(),
      autoTransfer: false,
      autoTransferDay: day,
      installments: [
        {
          no: 1,
          dueDate: MOCK_SYSTEM_DATE,
          amount: quote.monthlyPremium,
          status: 'PENDING',
          graceEndDate: payBy,
          paidDate: null,
          paymentMethod: null,
        },
      ],
      history: [{ date: MOCK_SYSTEM_DATE, from: null, to: 'APPLIED', reason: '가입 신청' }],
      lapse: null,
    };
    store.contracts.unshift(contract);
    saveInsurance(user.id, store);
    return HttpResponse.json({ contractNo }, { status: 201 });
  }),
];
