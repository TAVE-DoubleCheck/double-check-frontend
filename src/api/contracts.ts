import { apiClient } from '@/api/client';
import type { Contract } from '@/types/contract';

/**
 * 내 계약 API (05 · 13). 개발 모드에서는 MSW(mocks/handlers/insurance.ts)가 응답해요.
 * TODO(백엔드 확인): 엔드포인트 경로를 Swagger 명세에 맞추기
 */
export const contractApi = {
  async getMyContracts(): Promise<Contract[]> {
    const { data } = await apiClient.get<Contract[]>('/api/contracts/me');
    return data;
  },

  /** 보험료 내기 (한 회차) */
  async payPremium(contractId: string, installmentNo: number): Promise<Contract> {
    const { data } = await apiClient.post<Contract>(`/api/contracts/${contractId}/premiums`, {
      installmentNo,
    });
    return data;
  },

  async setAutoTransfer(contractId: string, enabled: boolean): Promise<Contract> {
    const { data } = await apiClient.patch<Contract>(`/api/contracts/${contractId}/auto-transfer`, {
      enabled,
    });
    return data;
  },
};
