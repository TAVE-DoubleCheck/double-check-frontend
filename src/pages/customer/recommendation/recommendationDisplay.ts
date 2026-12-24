import type {
  HealthAnswer,
  RecommendationKeepPlan,
  RecommendationPurpose,
  RecommendationResult,
} from '@/api/recommendations';
import type { InsuredSex } from '@/api/subscriptions';
import { DIABETES_PRODUCT_CODE, subscribableProducts } from '../products/productCatalog';

export const RECOMMENDATION_ICONS = '/images/product-recommendation';
export const DEMO_NOTICE = '모의 서비스입니다 · 실제 가입 권유가 아닙니다';

const subscribableCodes = new Set(subscribableProducts.map(({ id }) => id));

export function filterSubscribableRecommendations(result: RecommendationResult) {
  return {
    ...result,
    items: result.items
      .filter(({ productCode }) => subscribableCodes.has(productCode))
      .map((item, index) => ({ ...item, rank: index + 1 })),
    excluded: result.excluded.filter(({ productCode }) => subscribableCodes.has(productCode)),
    notices: result.notices.filter((notice) => {
      const productCode = /^(\d{7}):/.exec(notice)?.[1];
      if (productCode) return subscribableCodes.has(productCode);
      return (
        subscribableCodes.has(DIABETES_PRODUCT_CODE) ||
        !/당뇨안심|가족력이 있다면 당뇨 관련 보장/.test(notice)
      );
    }),
  };
}

export const SEX_OPTIONS = { M: '남성', W: '여성' } satisfies Record<InsuredSex, string>;

export const PURPOSE_OPTIONS = {
  DEATH: '사망 보장',
  DIABETES: '질병(당뇨) 대비',
  UNKNOWN: '잘 모르겠음',
} satisfies Record<RecommendationPurpose, string>;

export const KEEP_PLAN_OPTIONS = {
  KEEP_TO_END: '끝까지 유지',
  MAY_CANCEL: '중간 해지 가능',
  UNKNOWN: '모르겠음',
} satisfies Record<RecommendationKeepPlan, string>;

export const HEALTH_OPTIONS = {
  YES: '있음',
  NO: '없음',
  NOT_PROVIDED: '입력 안 함',
} satisfies Record<HealthAnswer, string>;
