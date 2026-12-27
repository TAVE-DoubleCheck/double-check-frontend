/**
 * 인증 관련 화면용 타입. 백엔드 이름(email, sex, ADMIN)과의 변환은 api/auth.ts에서 해요.
 */

/** 고객은 회원가입으로 생성, 직원은 백엔드에서 별도 계정 부여 */
export type Role = 'CUSTOMER' | 'STAFF';

export interface LoginRequest {
  loginId: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  role: Role;
  name: string;
}

/** 회원가입은 고객 전용 */
export interface SignupRequest {
  loginId: string;
  password: string;
  name: string;
  birthDate: string; // YYYY-MM-DD
  gender: 'MALE' | 'FEMALE';
}

export interface AuthUser {
  name: string;
  role: Role;
}

/* ───────── 백엔드 (auth 패키지) ───────── */

/** 로그인 응답의 user, GET /api/me */
export interface ServerUser {
  id: number;
  email: string;
  name: string;
  birthDate: string | null; // 직원은 null
  sex: 'M' | 'W' | null;
  role: 'CUSTOMER' | 'ADMIN';
  createdAt: string;
}

export interface ServerLoginResponse {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
  user: ServerUser;
}

export interface ServerSignupRequest {
  email: string;
  password: string;
  name: string;
  birthDate: string;
  sex: 'M' | 'W';
}
