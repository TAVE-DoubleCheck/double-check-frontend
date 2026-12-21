import { apiClient } from '@/api/client';
import type { DisabilityClaimRequest, MyClaim } from '@/types/claim';

/**
 * 보험금 청구 API (06). 고객은 장해 납입면제만 신청해요.
 * TODO(백엔드 확인): 엔드포인트 경로를 Swagger 명세에 맞추기
 */
export const claimApi = {
  async getMyClaims(): Promise<MyClaim[]> {
    const { data } = await apiClient.get<MyClaim[]>('/api/claims/me');
    return data;
  },

  async requestDisabilityWaiver(body: DisabilityClaimRequest): Promise<MyClaim> {
    const { data } = await apiClient.post<MyClaim>('/api/claims/disability', body);
    return data;
  },
};
