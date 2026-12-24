import { apiClient } from '@/api/client';
import type { InsuredSex } from '@/api/subscriptions';

export type RecommendationPurpose = 'DEATH' | 'DIABETES' | 'UNKNOWN';
export type RecommendationKeepPlan = 'KEEP_TO_END' | 'MAY_CANCEL' | 'UNKNOWN';
export type HealthAnswer = 'YES' | 'NO' | 'NOT_PROVIDED';

export interface RecommendationConditions {
  birthDate: string;
  sex: InsuredSex;
  budgetWon: number;
  purpose: RecommendationPurpose;
  keepPlan: RecommendationKeepPlan;
}

export interface RecommendationRequest extends RecommendationConditions {
  health?: { medicalHistory: HealthAnswer; familyHistoryDiabetes: HealthAnswer };
}

export interface RecommendationItem {
  rank: number;
  productCode: string;
  monthlyPremium: number;
  reasonCodes: string[];
  reasonTexts: string[];
  aiExplanation: string | null;
  basis: {
    versionId: number;
    insuranceAge: number;
    amount: number;
    payTermYears: number;
    insureTermCode: string;
    maturityAge: number | null;
    fullTermPay: boolean;
    businessDate: string;
  };
}

export interface RecommendationResult {
  ruleVersion: string;
  healthInfoUsed: boolean;
  savable: boolean;
  items: RecommendationItem[];
  excluded: { productCode: string; reasonCodes: string[] }[];
  notices: string[];
}

export const recommendationApi = {
  async postRecommendation(request: RecommendationRequest, signal: AbortSignal) {
    const { data } = await apiClient.post<RecommendationResult>('/api/recommendations', request, {
      signal,
    });
    return data;
  },

  async postSavedRecommendation(conditions: RecommendationConditions, signal: AbortSignal) {
    await apiClient.post('/api/me/recommendations', conditions, { signal });
  },
};
