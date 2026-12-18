import { delay, HttpResponse } from 'msw';
import { findAccountByToken } from '@/mocks/data/accounts';

/**
 * 목업 핸들러 공통 도구
 *
 * - apiPath('/api/auth/login') → 어떤 서버 주소든 그 경로를 가로챔 ("*\/api/auth/login")
 * - withDelay(): 실제 서버처럼 0.3~0.6초 늦게 응답 (로딩 화면 확인용)
 * - errorResponse(): 백엔드 에러 형식 { code, message } 그대로 흉내
 * - getMockUser(): 요청 헤더의 토큰으로 로그인한 사람 찾기 (없으면 401)
 */
export const apiPath = (path: string) => `*${path}`;

export const withDelay = () => delay(300 + Math.random() * 300);

export const errorResponse = (status: number, code: string, message: string) =>
  HttpResponse.json({ code, message }, { status });

export const getMockUser = (request: Request) => {
  const token = request.headers.get('Authorization')?.replace('Bearer ', '');
  return token ? findAccountByToken(token) : null;
};

export const unauthorized = () =>
  errorResponse(401, 'UNAUTHORIZED', '로그인이 필요합니다. 다시 로그인해 주세요.');

export const forbidden = () => errorResponse(403, 'FORBIDDEN', '이 화면에 접근할 권한이 없습니다.');
