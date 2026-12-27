import { toRole } from '@/api/auth';
import { apiClient } from '@/api/client';
import type { ServerUser } from '@/types/auth';
import type { ChangeEmailRequest, ChangePasswordRequest, MyProfile } from '@/types/member';
import { toLocalDate } from '@/utils/date';

/**
 * 마이페이지 API (19). 현재 비밀번호가 틀리면 400 CURRENT_PASSWORD_MISMATCH (로그아웃되지 않음)
 * 휴대폰·비밀번호 변경일·최근 로그인은 백엔드 응답에 없어서 화면에 '—'로 나와요.
 */
export const memberApi = {
  async getMe(): Promise<MyProfile> {
    const { data } = await apiClient.get<ServerUser & Partial<MyProfile>>('/api/me');
    return {
      email: data.email,
      name: data.name,
      role: toRole(data.role),
      birthDate: data.birthDate,
      gender: data.sex && (data.sex === 'M' ? 'MALE' : 'FEMALE'),
      joinedDate: toLocalDate(data.createdAt),
      phone: data.phone ?? null,
      passwordChangedDate: data.passwordChangedDate ?? null,
      lastLoginAt: data.lastLoginAt ?? null,
    };
  },

  async changeEmail(body: ChangeEmailRequest): Promise<void> {
    await apiClient.patch('/api/me/email', body);
  },

  async changePassword(body: ChangePasswordRequest): Promise<void> {
    await apiClient.patch('/api/me/password', body);
  },
};
