import { apiClient } from '@/api/client';
import type {
  AdminClaim,
  AdminClaimDetail,
  Assessment,
  AssessmentRequest,
  ClaimDecisionResponse,
  ContractLookup,
  DeathClaimRequest,
  Payout,
  PayoutExecuteResponse,
  PayoutStatus,
  RejectRequest,
} from '@/types/adminClaim';

/**
 * 직원(백오피스) 청구·지급 API. /api/admin/** 는 직원(ADMIN)만 통과해요.
 * 확정(백엔드 코드 있음): 사망 청구 접수 · 심사 시작 · 판정 기록 · 승인 · 거절 · 지급 실행
 * TODO(백엔드 확인): 목록·상세·계약 찾기·지급 목록은 조회 이슈에서 나오면 경로 맞추기
 */
export const adminClaimApi = {
  async getClaims(): Promise<AdminClaim[]> {
    const { data } = await apiClient.get<AdminClaim[]>('/api/admin/claims');
    return data;
  },

  async getClaim(claimId: number): Promise<AdminClaimDetail> {
    const { data } = await apiClient.get<AdminClaimDetail>(`/api/admin/claims/${claimId}`);
    return data;
  },

  async searchContracts(keyword: string): Promise<ContractLookup[]> {
    const { data } = await apiClient.get<ContractLookup[]>('/api/admin/contracts', {
      params: { keyword },
    });
    return data;
  },

  async receiveDeathClaim(body: DeathClaimRequest): Promise<AdminClaim> {
    const { data } = await apiClient.post<AdminClaim>('/api/admin/claims', body);
    return data;
  },

  async startReview(claimId: number): Promise<AdminClaim> {
    const { data } = await apiClient.post<AdminClaim>(`/api/admin/claims/${claimId}/review`);
    return data;
  },

  async addAssessment(claimId: number, body: AssessmentRequest): Promise<Assessment> {
    const { data } = await apiClient.post<Assessment>(
      `/api/admin/claims/${claimId}/assessments`,
      body,
    );
    return data;
  },

  async approve(claimId: number): Promise<ClaimDecisionResponse> {
    const { data } = await apiClient.post<ClaimDecisionResponse>(
      `/api/admin/claims/${claimId}/approve`,
    );
    return data;
  },

  async reject(claimId: number, body: RejectRequest): Promise<ClaimDecisionResponse> {
    const { data } = await apiClient.post<ClaimDecisionResponse>(
      `/api/admin/claims/${claimId}/reject`,
      body,
    );
    return data;
  },
};

export const adminPayoutApi = {
  async getPayouts(status: PayoutStatus): Promise<Payout[]> {
    const { data } = await apiClient.get<Payout[]>('/api/admin/payouts', { params: { status } });
    return data;
  },

  /** 직원 둘이 동시에 눌러도 한 번만 지급. 늦은 쪽은 409 PAYOUT_ALREADY_PAID */
  async execute(payoutId: number): Promise<PayoutExecuteResponse> {
    const { data } = await apiClient.post<PayoutExecuteResponse>(
      `/api/admin/payouts/${payoutId}/execute`,
    );
    return data;
  },
};
