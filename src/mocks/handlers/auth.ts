import { http, HttpResponse } from 'msw';
import { MOCK_SYSTEM_DATE } from '@/hooks/useSystemDate';
import { addAccount, createToken, findAccount, updateAccount } from '@/mocks/data/accounts';
import { apiPath, errorResponse, withDelay } from '@/mocks/utils';
import type { LoginRequest, LoginResponse, SignupRequest } from '@/types/auth';

/** 로그인·회원가입 목업. 응답 모양은 src/types/auth.ts와 같아요. */
export const authHandlers = [
  http.post(apiPath('/api/auth/login'), async ({ request }) => {
    await withDelay();
    const { loginId, password } = (await request.json()) as LoginRequest;
    const account = findAccount(loginId);

    if (!account || account.password !== password) {
      return errorResponse(401, 'INVALID_CREDENTIALS', '이메일 또는 비밀번호가 올바르지 않습니다.');
    }

    const now = new Date();
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    updateAccount(account.id, { lastLoginAt: `${MOCK_SYSTEM_DATE} ${time}` });

    return HttpResponse.json<LoginResponse>({
      accessToken: createToken(account),
      role: account.role,
      name: account.name,
    });
  }),

  http.post(apiPath('/api/auth/signup'), async ({ request }) => {
    await withDelay();
    const body = (await request.json()) as SignupRequest;

    if (!body.loginId || !body.password || !body.name) {
      return errorResponse(400, 'INVALID_INPUT', '필수 항목을 모두 입력해 주세요.');
    }
    if (findAccount(body.loginId)) {
      return errorResponse(409, 'DUPLICATE_EMAIL', '이미 가입된 이메일입니다.');
    }

    addAccount(body);
    return new HttpResponse(null, { status: 201 });
  }),
];
