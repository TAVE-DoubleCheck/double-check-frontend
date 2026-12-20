import type { Role, SignupRequest } from '@/types/auth';

/**
 * 마이페이지 (19) 내 정보
 * TODO(백엔드 확인): 엔드포인트와 필드 이름 (/api/members/me 가정)
 */
export interface MyProfile {
  email: string;
  name: string;
  role: Role;
  birthDate: string | null;
  gender: SignupRequest['gender'] | null;
  joinedDate: string | null; // 회원가입일
  phone: string | null; // 가운데 가린 번호 (010-****-1234). 회원가입에서 안 받으면 null
  passwordChangedDate: string | null; // 비밀번호 마지막 변경일
  lastLoginAt: string | null; // 최근 로그인 "YYYY-MM-DD HH:mm"
}

export interface ChangeEmailRequest {
  newEmail: string;
  currentPassword: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}
