import { http, HttpResponse } from 'msw';
import { MOCK_SYSTEM_DATE } from '@/hooks/useSystemDate';
import { findAccount, updateAccount } from '@/mocks/data/accounts';
import { apiPath, errorResponse, getMockUser, unauthorized, withDelay } from '@/mocks/utils';
import type { ChangeEmailRequest, ChangePasswordRequest, MyProfile } from '@/types/member';

/**
 * 마이페이지(19) 목업.
 * 현재 비밀번호가 틀리면 400으로 응답해요. (401이면 apiClient가 로그아웃시켜 버리므로)
 */
const wrongPassword = () =>
  errorResponse(400, 'INVALID_PASSWORD', '현재 비밀번호가 올바르지 않습니다.');

export const memberHandlers = [
  http.get(apiPath('/api/members/me'), async ({ request }) => {
    await withDelay();
    const user = getMockUser(request);
    if (!user) return unauthorized();
    return HttpResponse.json<MyProfile>({
      email: user.loginId,
      name: user.name,
      role: user.role,
      birthDate: user.birthDate ?? null,
      gender: user.gender ?? null,
      joinedDate: user.joinedDate ?? null,
      phone: user.phone ?? null,
      passwordChangedDate: user.passwordChangedDate ?? user.joinedDate ?? null,
      lastLoginAt: user.lastLoginAt ?? null,
    });
  }),

  http.patch(apiPath('/api/members/me/email'), async ({ request }) => {
    await withDelay();
    const user = getMockUser(request);
    if (!user) return unauthorized();

    const { newEmail, currentPassword } = (await request.json()) as ChangeEmailRequest;
    if (user.password !== currentPassword) return wrongPassword();
    if (newEmail === user.loginId) {
      return errorResponse(400, 'SAME_EMAIL', '지금 쓰는 이메일과 같아요.');
    }
    if (findAccount(newEmail)) {
      return errorResponse(409, 'DUPLICATE_EMAIL', '이미 가입된 이메일입니다.');
    }

    updateAccount(user.id, { loginId: newEmail });
    return new HttpResponse(null, { status: 204 });
  }),

  http.patch(apiPath('/api/members/me/password'), async ({ request }) => {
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
