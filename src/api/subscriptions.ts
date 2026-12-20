import { apiClient } from '@/api/client';

export type InsuredSex = 'M' | 'W';
export type BeneficiaryRelation = 'SPOUSE' | 'CHILD' | 'PARENT' | 'SIBLING';

export interface InsuredProfile {
  birthDate: string | null;
  sex: InsuredSex | null;
}

export type PayTermPlan =
  { type: 'FIXED_YEARS'; years: number } | { type: 'TO_AGE'; toAge: number };

export const payTermPlanCode = (plan: PayTermPlan) =>
  plan.type === 'FIXED_YEARS' ? `FIXED_YEARS_${plan.years}` : `TO_AGE_${plan.toAge}`;

export interface SubscriptionProduct {
  productCode: string;
  shortName: string;
  subscribable: boolean;
  version: { versionId: number; effectiveFrom: string };
  unitAmountWon: number;
  amountRange: { minWon: number; maxWon: number };
  payTermPlans: PayTermPlan[];
  insureTermCodes: string[];
}

export interface CoverageSelection {
  payTermPlan: string;
  insureTermCode: string;
  amount: number;
}

export interface PremiumQuoteRequest extends CoverageSelection {
  birthDate: string;
  sex: InsuredSex;
}

export interface PremiumQuote {
  versionId: number;
  effectiveFrom: string;
  insuranceAge: number;
  payTermYears: number;
  unitAmountWon: number;
  premiumWonPerUnit: number;
  monthlyPremium: number;
}

export interface SubscriptionRequest extends CoverageSelection {
  productCode: string;
  beneficiaryName: string;
  beneficiaryRelation: BeneficiaryRelation;
  expectedVersionId: number;
  expectedMonthlyPremium: number;
}

export const subscriptionApi = {
  async getInsuredProfile() {
    const { data } = await apiClient.get<InsuredProfile>('/api/me');
    return data;
  },

  async getProduct(productCode: string) {
    const { data } = await apiClient.get<SubscriptionProduct>(`/api/products/${productCode}`);
    return data;
  },

  async getQuote(productCode: string, params: PremiumQuoteRequest, signal?: AbortSignal) {
    const { data } = await apiClient.get<PremiumQuote>(`/api/products/${productCode}/quote`, {
      params,
      signal,
    });
    return data;
  },

  async postSubscription(body: SubscriptionRequest) {
    const { data } = await apiClient.post<{ contractNo: string }>('/api/contracts', body);
    return data;
  },
};
