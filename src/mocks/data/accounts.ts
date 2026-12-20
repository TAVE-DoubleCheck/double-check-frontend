import { MOCK_SYSTEM_DATE } from '@/hooks/useSystemDate';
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
  joinedDate?: string;
  phone?: string;
  passwordChangedDate?: string;
  lastLoginAt?: string;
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
    joinedDate: '2026-11-01',
    phone: '010-****-1234',
    passwordChangedDate: '2026-11-03',
  },
  {
    id: 2,
    loginId: 'staff@test.com',
    password: 'test1234',
    name: '박직원',
    role: 'STAFF',
  },
  // 13 계약 실효 화면 확인용 (보험료 미납으로 실효된 계약)
  {
    id: 3,
    loginId: 'lapsed@test.com',
    password: 'test1234',
    name: '이실효',
    role: 'CUSTOMER',
    birthDate: '1990-05-20',
    gender: 'FEMALE',
    joinedDate: '2026-11-01',
  },
  // 빈 상태 확인용 (계약·청구 없음)
  {
    id: 4,
    loginId: 'new@test.com',
    password: 'test1234',
    name: '최신규',
    role: 'CUSTOMER',
    birthDate: '2000-01-15',
    gender: 'MALE',
    joinedDate: '2027-02-03',
  },
];

const STORAGE_KEY = 'dc_mock_accounts';
/** 마이페이지에서 바꾼 이메일·비밀번호 (테스트 계정도 바꿀 수 있게 따로 저장) */
const OVERRIDE_KEY = 'dc_mock_account_overrides';
type AccountOverride = Partial<
  Pick<MockAccount, 'loginId' | 'password' | 'passwordChangedDate' | 'lastLoginAt'>
>;

const loadOverrides = (): Record<number, AccountOverride> => {
  try {
    return JSON.parse(localStorage.getItem(OVERRIDE_KEY) ?? '{}') as Record<
      number,
      AccountOverride
    >;
  } catch {
    return {};
  }
};

export const updateAccount = (id: number, change: AccountOverride) => {
  const overrides = loadOverrides();
  overrides[id] = { ...overrides[id], ...change };
  localStorage.setItem(OVERRIDE_KEY, JSON.stringify(overrides));
};

const loadSignedUp = (): MockAccount[] => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') as MockAccount[];
  } catch {
    return [];
  }
};

export const getAccounts = () => {
  const overrides = loadOverrides();
  return [...TEST_ACCOUNTS, ...loadSignedUp()].map((account) => ({
    ...account,
    ...overrides[account.id],
  }));
};

export const findAccount = (loginId: string) =>
  getAccounts().find((account) => account.loginId === loginId);

export const addAccount = (body: SignupRequest): MockAccount => {
  const signedUp = loadSignedUp();
  const account: MockAccount = {
    ...body,
    id: Date.now(),
    role: 'CUSTOMER',
    joinedDate: MOCK_SYSTEM_DATE,
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...signedUp, account]));
  return account;
};

/** 목업 토큰 = "mock-token-{계정 id}" */
export const createToken = (account: MockAccount) => `mock-token-${account.id}`;

export const findAccountByToken = (token: string) =>
  getAccounts().find((account) => createToken(account) === token) ?? null;
