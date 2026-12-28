import type { InsuredSex } from '@/api/subscriptions';
import { products, type InsuranceProduct } from './productCatalog';

export const COMPARE_MINIMUM = 2;
export const COMPARE_LIMIT = 3;

export interface ComparisonConditions {
  age: number;
  sex: InsuredSex;
  amount: number;
  paymentYears: number;
}

export const defaultComparisonConditions: ComparisonConditions = {
  age: 40,
  sex: 'M',
  amount: 50_000_000,
  paymentYears: 20,
};

export function findComparedProducts(productIds: string[]) {
  if (
    productIds.length < COMPARE_MINIMUM ||
    productIds.length > COMPARE_LIMIT ||
    new Set(productIds).size !== productIds.length
  ) {
    return undefined;
  }

  const selectedProducts = productIds.map((id) => products.find((product) => product.id === id));
  return selectedProducts.every((product) => product !== undefined) ? selectedProducts : undefined;
}

// Figma 16 예시 조건의 목업 값. 실제 요율이나 해약환급금 산정에 사용하지 않는다.
const comparisonExamples: Partial<
  Record<string, { monthlyPremium: number; refundAfterTenYears?: number }>
> = {
  '4008300': { monthlyPremium: 142_800, refundAfterTenYears: 4_060_000 },
  '4008400': { monthlyPremium: 165_350, refundAfterTenYears: 8_120_000 },
  '4008500': { monthlyPremium: 159_080 }, // 표준 2종 예시에 seed의 50%형 요율 비율을 적용
  '4008600': { monthlyPremium: 171_900 },
};

export function getComparisonExample(product: InsuranceProduct, conditions: ComparisonConditions) {
  const example = comparisonExamples[product.id];
  if (!example) return {};

  const { age, amount, paymentYears, sex } = conditions;
  const ageFactor = 1 + (age - defaultComparisonConditions.age) * 0.025;
  const amountFactor = amount / defaultComparisonConditions.amount;
  const paymentFactor = defaultComparisonConditions.paymentYears / paymentYears;
  const sexFactor = sex === 'W' ? 0.9 : 1;
  const factor = ageFactor * amountFactor * paymentFactor * sexFactor;

  return {
    monthlyPremium: Math.round(example.monthlyPremium * factor),
    refundAfterTenYears:
      example.refundAfterTenYears === undefined
        ? undefined
        : Math.round(example.refundAfterTenYears * factor),
  };
}
