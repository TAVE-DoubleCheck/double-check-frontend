import { http, HttpResponse } from 'msw';
import type {
  RecommendationItem,
  RecommendationRequest,
  RecommendationResult,
} from '@/api/recommendations';
import { MOCK_SYSTEM_DATE } from '@/hooks/useSystemDate';
import {
  apiPath,
  errorResponse,
  forbidden,
  getMockUser,
  unauthorized,
  withDelay,
} from '@/mocks/utils';
import { subscribableProducts } from '@/pages/customer/products/productCatalog';
import { getComparisonExample } from '@/pages/customer/products/productComparison';

// 화면 검증용 예시 보험료. 실제 가입 보험료는 서버가 계산한다.
function calculateRecommendation(request: RecommendationRequest): RecommendationResult {
  const { birthDate, sex, budgetWon, purpose, keepPlan, health } = request;
  const age =
    Number(MOCK_SYSTEM_DATE.slice(0, 4)) -
    Number(birthDate.slice(0, 4)) -
    Number(MOCK_SYSTEM_DATE.slice(5) < birthDate.slice(5));
  const excluded: RecommendationResult['excluded'] = [];

  const candidates = subscribableProducts.flatMap((product) => {
    const amount = 10_000_000;
    const { monthlyPremium } = getComparisonExample(product, {
      age,
      sex,
      amount,
      paymentYears: 20,
    });

    if (monthlyPremium === undefined || age < 15 || age > 70 || monthlyPremium > budgetWon) {
      excluded.push({
        productCode: product.id,
        reasonCodes: [
          monthlyPremium === undefined
            ? 'EXCLUDED_DATA_UNAVAILABLE'
            : age < 15 || age > 70
              ? 'EXCLUDED_AGE'
              : 'EXCLUDED_BUDGET',
        ],
      });
      return [];
    }

    const matchesPurpose = purpose === 'DEATH';
    const matchesEnrollment = product.plan === (health?.medicalHistory === 'YES' ? '2종' : '1종');
    const matchesPlan =
      (keepPlan === 'KEEP_TO_END' && product.refund === '50%형') ||
      (keepPlan === 'MAY_CANCEL' && product.refund === '표준형');
    const reasonTexts = [
      matchesPurpose && '사망 보장',
      product.plan === '2종' && '간편 가입',
      product.refund === '표준형' ? '납입 중 환급금 있음' : '끝까지 유지 시 유리',
    ].filter((reason): reason is string => typeof reason === 'string');
    const reasonCodes = [
      matchesPurpose && 'PURPOSE_DEATH',
      matchesPlan &&
        (product.refund === '50%형' ? 'TYPE_50_KEEP_TO_END' : 'TYPE_STANDARD_MAY_CANCEL'),
    ].filter((code): code is string => typeof code === 'string');
    return [
      {
        score: Number(matchesPurpose) + Number(matchesEnrollment) + Number(matchesPlan),
        item: {
          productCode: product.id,
          monthlyPremium,
          reasonCodes,
          reasonTexts: ['예산 안', ...reasonTexts],
          aiExplanation: null,
          basis: {
            versionId: 1,
            insuranceAge: age,
            amount,
            payTermYears: 20,
            insureTermCode: '99',
            maturityAge: null,
            fullTermPay: false,
            businessDate: MOCK_SYSTEM_DATE,
          },
        },
      },
    ];
  });

  candidates.sort(
    (first, second) =>
      second.score - first.score ||
      first.item.monthlyPremium - second.item.monthlyPremium ||
      first.item.productCode.localeCompare(second.item.productCode),
  );
  const items: RecommendationItem[] = candidates.slice(0, 3).map(({ item }, index) => ({
    ...item,
    rank: index + 1,
  }));
  for (const { item } of candidates.slice(3)) {
    excluded.push({ productCode: item.productCode, reasonCodes: ['OUTSIDE_TOP_THREE'] });
  }

  return {
    ruleVersion: 'v0.1',
    healthInfoUsed: !!health,
    savable: !health,
    items,
    excluded,
    notices: [],
  };
}

export const recommendationHandlers = [
  http.post(apiPath('/api/recommendations'), async ({ request }) => {
    const conditions = (await request.json()) as RecommendationRequest;
    await withDelay();
    return HttpResponse.json(calculateRecommendation(conditions));
  }),

  http.post(apiPath('/api/me/recommendations'), async ({ request }) => {
    const account = getMockUser(request);
    if (!account) return unauthorized();
    if (account.role !== 'CUSTOMER') return forbidden();

    const { health, ...condition } = (await request.json()) as RecommendationRequest;
    if (health) {
      return errorResponse(
        400,
        'HEALTH_INFO_NOT_SAVABLE',
        '건강 정보가 포함된 결과는 저장되지 않아요.',
      );
    }

    await withDelay();
    const { ruleVersion, items } = calculateRecommendation(condition);
    const storageKey = `dc_mock_recommendations_${account.id}`;
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? '[]') as { id: number }[];
    const result = {
      id: (saved.at(-1)?.id ?? 0) + 1,
      createdAt: new Date().toISOString(),
      condition,
      ruleVersion,
      items,
    };
    localStorage.setItem(storageKey, JSON.stringify([...saved, result]));
    return HttpResponse.json(result, { status: 201 });
  }),
];
