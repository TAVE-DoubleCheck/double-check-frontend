import type { Role, SignupRequest } from '@/types/auth';

/**
 * 목업 계정 저장소.
 * 회원가입한 계정은 localStorage에 남아서 새로고침해도 로그인할 수 있어요.
 * 초기화하려면 개발자도구에서 localStorage의 'dc_mock_accounts'를 지우세요.
 */
export interface MockAccount extends Omit<SignupRequest, 'gender' | 'birthDate'> {
  id: number;
  role: Role;
  birthDate?: string;
  gender?: SignupRequest['gender'];
}

/** 바로 쓸 수 있는 테스트 계정 (비밀번호 모두 test1234) */
export const TEST_ACCOUNTS: MockAccount[] = [
  {
    id: 1,
    loginId: 'customer@test.com',
    password: 'test1234',
    name: '김우체',
    role: 'CUSTOMER',
    birthDate: '1996-11-01',
    gender: 'MALE',
  },
  {
    id: 2,
    loginId: 'staff@test.com',
    password: 'test1234',
    name: '박직원',
    role: 'STAFF',
  },
];

const STORAGE_KEY = 'dc_mock_accounts';

const loadSignedUp = (): MockAccount[] => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') as MockAccount[];
  } catch {
    return [];
  }
};

export const getAccounts = () => [...TEST_ACCOUNTS, ...loadSignedUp()];

export const findAccount = (loginId: string) =>
  getAccounts().find((account) => account.loginId === loginId);

export const addAccount = (body: SignupRequest): MockAccount => {
  const signedUp = loadSignedUp();
  const account: MockAccount = { ...body, id: Date.now(), role: 'CUSTOMER' };
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...signedUp, account]));
  return account;
};

/** 목업 토큰 = "mock-token-{계정 id}" */
export const createToken = (account: MockAccount) => `mock-token-${account.id}`;

export const findAccountByToken = (token: string) =>
  getAccounts().find((account) => createToken(account) === token) ?? null;
