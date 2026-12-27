import { apiClient } from '@/api/client';
import type { DisabilityClaimRequest, MyClaim } from '@/types/claim';

/** 보험금 청구 API (06). 고객은 장해 납입면제만 신청해요. */
export const claimApi = {
  /** TODO(백엔드 확인): 내 청구 목록 조회는 아직 없음(405). 나오면 응답 모양 맞추기 */
  async getMyClaims(): Promise<MyClaim[]> {
    const { data } = await apiClient.get<MyClaim[]>('/api/claims');
    return data;
  },

  async requestDisabilityWaiver({
    contractId,
    diagnosisDate,
    description,
  }: DisabilityClaimRequest): Promise<void> {
    await apiClient.post('/api/claims', {
      contractId,
      type: 'DISABILITY',
      accidentDate: diagnosisDate,
      accidentDescription: description,
    });
  },
};
