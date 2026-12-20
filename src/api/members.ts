import { apiClient } from '@/api/client';
import type { ChangeEmailRequest, ChangePasswordRequest, MyProfile } from '@/types/member';

/**
 * 마이페이지 API (19)
 * TODO(백엔드 확인): 엔드포인트 경로, 현재 비밀번호가 틀렸을 때 상태 코드(401이면 로그아웃돼 버림)
 */
export const memberApi = {
  async getMe(): Promise<MyProfile> {
    const { data } = await apiClient.get<MyProfile>('/api/members/me');
    return data;
  },

  async changeEmail(body: ChangeEmailRequest): Promise<void> {
    await apiClient.patch('/api/members/me/email', body);
  },

  async changePassword(body: ChangePasswordRequest): Promise<void> {
    await apiClient.patch('/api/members/me/password', body);
  },
};
