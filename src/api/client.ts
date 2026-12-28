import axios, { AxiosError } from 'axios';
import { tokenStorage } from '@/auth/tokenStorage';
import { ROUTES } from '@/constants/routes';

/** 모든 API 호출은 이 인스턴스를 사용하세요. */
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 10_000,
  headers: { 'Content-Type': 'application/json' },
});

// 요청마다 JWT 토큰 첨부
apiClient.interceptors.request.use((config) => {
  const token = tokenStorage.getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// 401(토큰 만료·무효)이면 로그아웃 후 랜딩 화면으로
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401 && tokenStorage.getToken()) {
      tokenStorage.clear();
      window.location.replace(ROUTES.LANDING);
    }
    return Promise.reject(error);
  },
);

/**
 * 백엔드 에러 응답에서 사용자에게 보여줄 메시지를 꺼냅니다.
 * TODO(백엔드 확인): 에러 응답 형식 { code, message } 맞는지
 */
export function getErrorMessage(error: unknown, fallback = '요청 처리 중 문제가 발생했습니다.') {
  if (axios.isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message ?? fallback;
  }
  return fallback;
}

/** 백엔드 에러 응답 { code, message, details } 그대로 꺼내기 (409 분기 등) */
export interface ApiErrorBody {
  code?: string;
  message?: string;
  details?: Record<string, unknown>;
}

export function getErrorBody(error: unknown): ApiErrorBody | null {
  if (axios.isAxiosError<ApiErrorBody>(error)) {
    return error.response?.data ?? null;
  }
  return null;
}

/**
 * 서버에 아직 없는 API인지 (주소가 없으면 404 NOT_FOUND, 조회만 없으면 405).
 * 청구·계약을 못 찾은 404(CLAIM_NOT_FOUND 등)와는 달라요.
 */
export function isApiNotReady(error: unknown) {
  const code = getErrorBody(error)?.code;
  return code === 'NOT_FOUND' || code === 'METHOD_NOT_ALLOWED';
}
