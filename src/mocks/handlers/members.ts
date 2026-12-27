import { http, HttpResponse } from 'msw';
import { MOCK_SYSTEM_DATE } from '@/hooks/useSystemDate';
import { findAccount, updateAccount, type MockAccount } from '@/mocks/data/accounts';
import { apiPath, errorResponse, getMockUser, unauthorized, withDelay } from '@/mocks/utils';
import type { ServerUser } from '@/types/auth';
import type { ChangeEmailRequest, ChangePasswordRequest } from '@/types/member';

/**
 * 마이페이지(19) 목업.
 * 현재 비밀번호가 틀리면 400으로 응답해요. (401이면 apiClient가 로그아웃시켜 버리므로)
 */
const wrongPassword = () =>
  errorResponse(400, 'CURRENT_PASSWORD_MISMATCH', '현재 비밀번호가 올바르지 않습니다.');

export const toServerUser = (account: MockAccount): ServerUser => ({
  id: account.id,
  email: account.loginId,
  name: account.name,
  birthDate: account.birthDate ?? null,
  sex: account.gender ? (account.gender === 'MALE' ? 'M' : 'W') : null,
  role: account.role === 'STAFF' ? 'ADMIN' : 'CUSTOMER',
  createdAt: `${account.joinedDate ?? '2026-11-01'}T00:00:00`,
});

export const memberHandlers = [
  http.get(apiPath('/api/me'), async ({ request }) => {
    await withDelay();
    const user = getMockUser(request);
    if (!user) return unauthorized();
    return HttpResponse.json({
      ...toServerUser(user),
      // 시안(19)에 있지만 백엔드 응답에는 아직 없는 칸
      phone: user.phone ?? null,
      passwordChangedDate: user.passwordChangedDate ?? user.joinedDate ?? null,
      lastLoginAt: user.lastLoginAt ?? null,
    });
  }),

  http.patch(apiPath('/api/me/email'), async ({ request }) => {
    await withDelay();
    const user = getMockUser(request);
    if (!user) return unauthorized();

    const { newEmail, currentPassword } = (await request.json()) as ChangeEmailRequest;
    if (user.password !== currentPassword) return wrongPassword();
    if (newEmail === user.loginId) {
      return errorResponse(400, 'SAME_EMAIL', '지금 쓰는 이메일과 같아요.');
    }
    if (findAccount(newEmail)) {
      return errorResponse(409, 'EMAIL_ALREADY_EXISTS', '이미 가입된 이메일입니다.');
    }

    updateAccount(user.id, { loginId: newEmail });
    return new HttpResponse(null, { status: 204 });
  }),

  http.patch(apiPath('/api/me/password'), async ({ request }) => {
    await withDelay();
    const user = getMockUser(request);
    if (!user) return unauthorized();

    const { currentPassword, newPassword } = (await request.json()) as ChangePasswordRequest;
    if (user.password !== currentPassword) return wrongPassword();
    if (newPassword === currentPassword) {
      return errorResponse(400, 'SAME_PASSWORD', '지금 쓰는 비밀번호와 다르게 정해 주세요.');
    }

    updateAccount(user.id, { password: newPassword, passwordChangedDate: MOCK_SYSTEM_DATE });
    return new HttpResponse(null, { status: 204 });
  }),
];
