import { apiClient } from '@/api/client';
import type { LoginRequest, LoginResponse, SignupRequest } from '@/types/auth';

/**
 * 인증 API. 개발 모드에서 VITE_USE_MOCK=true면 MSW(src/mocks)가 대신 응답해요.
 * TODO(백엔드 확인): 엔드포인트 경로를 Swagger 명세에 맞춰 수정 (mocks/handlers/auth.ts도 같이)
 */
export const authApi = {
  async login(body: LoginRequest): Promise<LoginResponse> {
    const { data } = await apiClient.post<LoginResponse>('/api/auth/login', body);
    return data;
  },

  async signup(body: SignupRequest): Promise<void> {
    await apiClient.post('/api/auth/signup', body);
  },
};
