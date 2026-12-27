import { http, HttpResponse } from 'msw';
import { MOCK_SYSTEM_DATE } from '@/hooks/useSystemDate';
import { addAccount, createToken, findAccount, updateAccount } from '@/mocks/data/accounts';
import { apiPath, errorResponse, withDelay } from '@/mocks/utils';
import { toServerUser } from '@/mocks/handlers/members';
import type { ServerLoginResponse, ServerSignupRequest } from '@/types/auth';

/** 로그인·회원가입 목업. 요청·응답은 백엔드 모양(src/types/auth.ts의 Server~)이에요. */
export const authHandlers = [
  http.post(apiPath('/api/auth/login'), async ({ request }) => {
    await withDelay();
    const { email, password } = (await request.json()) as { email: string; password: string };
    const account = findAccount(email);

    if (!account || account.password !== password) {
      return errorResponse(401, 'INVALID_CREDENTIALS', '이메일 또는 비밀번호가 올바르지 않습니다.');
    }

    const now = new Date();
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    updateAccount(account.id, { lastLoginAt: `${MOCK_SYSTEM_DATE} ${time}` });

    return HttpResponse.json<ServerLoginResponse>({
      accessToken: createToken(account),
      tokenType: 'Bearer',
      expiresIn: 7200,
      user: toServerUser(account),
    });
  }),

  http.post(apiPath('/api/auth/signup'), async ({ request }) => {
    await withDelay();
    const body = (await request.json()) as ServerSignupRequest;

    if (!body.email || !body.password || !body.name) {
      return errorResponse(400, 'VALIDATION_ERROR', '필수 항목을 모두 입력해 주세요.');
    }
    if (findAccount(body.email)) {
      return errorResponse(409, 'EMAIL_ALREADY_EXISTS', '이미 가입된 이메일입니다.');
    }

    const { email, password, name, birthDate, sex } = body;
    addAccount({
      loginId: email,
      password,
      name,
      birthDate,
      gender: sex === 'M' ? 'MALE' : 'FEMALE',
    });
    return new HttpResponse(null, { status: 201 });
  }),
];
