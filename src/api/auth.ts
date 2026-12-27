import { apiClient } from '@/api/client';
import type {
  LoginRequest,
  LoginResponse,
  Role,
  ServerLoginResponse,
  ServerSignupRequest,
  ServerUser,
  SignupRequest,
} from '@/types/auth';

/** 백엔드는 직원을 ADMIN이라고 불러요 */
export const toRole = (role: ServerUser['role']): Role => (role === 'ADMIN' ? 'STAFF' : 'CUSTOMER');

/** 인증 API. 개발 모드에서 VITE_USE_MOCK=true면 MSW(src/mocks)가 같은 모양으로 대신 응답해요. */
export const authApi = {
  async login({ loginId, password }: LoginRequest): Promise<LoginResponse> {
    const { data } = await apiClient.post<ServerLoginResponse>('/api/auth/login', {
      email: loginId,
      password,
    });
    return { accessToken: data.accessToken, role: toRole(data.user.role), name: data.user.name };
  },

  async signup({ loginId, password, name, birthDate, gender }: SignupRequest): Promise<void> {
    const body: ServerSignupRequest = {
      email: loginId,
      password,
      name,
      birthDate,
      sex: gender === 'MALE' ? 'M' : 'W',
    };
    await apiClient.post('/api/auth/signup', body);
  },
};
