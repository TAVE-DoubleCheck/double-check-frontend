import type {
  AdminClaim,
  Assessment,
  BeneficiaryRelation,
  ClaimCheck,
  ClaimCheckRow,
  ClaimDecision,
  Payout,
} from '@/types/adminClaim';
import type { ContractStatus } from '@/types/status';

/**
 * 직원 화면 목업 저장소 (07~10·14). 모든 직원이 같은 데이터를 봐요.
 * 처리 결과는 localStorage 'dc_mock_admin'에 남아요. 처음 상태로 되돌리려면 그 키를 지우세요.
 *
 * 시나리오 (시스템 날짜 2027-02-03)
 * - CL-0042 사망 · 심사중   : 08 시안 그대로. 승인하면 지급 대기 P-0019가 생김
 * - CL-0041 장해 · 심사중   : 판정 기록 40% → 점검 4 실패. 50% 이상으로 새 판정을 남기면 승인 가능
 * - CL-0040 사망 · 접수     : [심사 시작] 확인용
 * - CL-0039 사망 · 승인     : 지급 대기 P-0018
 * - CL-0036 사망 · 승인     : 지급 대기 P-0017. [지급 실행]을 누르면 "최직원이 먼저 지급" (14 화면)
 * - CL-0033 사망 · 지급     : 지급 완료 P-0015
 * - C-000044 (한우체)       : 2027-01-10 실효된 계약. 그 뒤 사망일로 접수하면 접수 점검 실패
 */

export interface MockContract {
  contractId: number;
  insuredName: string;
  productName: string;
  productVersion: string;
  sumInsured: number;
  contractDate: string | null;
  payTermYears: number;
  beneficiaryName: string;
  beneficiaryRelation: BeneficiaryRelation;
  status: ContractStatus;
  /** 실효된 날 (이 날부터 보장 안 됨) */
  lapsedOn?: string;
}

export interface MockClaim extends AdminClaim {
  reviewerName: string | null;
  reviewStartedOn: string | null;
  description: string;
  assessments: Assessment[];
  decision: ClaimDecision | null;
}

export interface MockPayout extends Payout {
  /** 14 화면 확인용: 누르면 다른 직원이 먼저 지급한 것으로 처리 */
  raceWith?: { name: string; time: string };
}

interface AdminStore {
  contracts: MockContract[];
  claims: MockClaim[];
  payouts: MockPayout[];
}

const STORAGE_KEY = 'dc_mock_admin';
const PRODUCT = '(무)하나로표준1종종신';

const contract = (overrides: Partial<MockContract> & Pick<MockContract, 'contractId'>) => ({
  insuredName: '이우체',
  productName: PRODUCT,
  productVersion: '2026-09-16',
  sumInsured: 30_000_000,
  contractDate: '2026-09-20',
  payTermYears: 10,
  beneficiaryName: '이가족',
  beneficiaryRelation: 'SPOUSE' as const,
  status: 'ACTIVE' as const,
  ...overrides,
});

const claim = (overrides: Partial<MockClaim> & Pick<MockClaim, 'claimId' | 'contractId'>) => ({
  type: 'DEATH' as const,
  status: 'RECEIVED' as const,
  accidentDate: '2027-01-28',
  claimantName: '이가족',
  claimantRelation: 'SPOUSE' as const,
  intakeChannel: 'STAFF' as const,
  receivedOn: '2027-02-01',
  reviewerName: null,
  reviewStartedOn: null,
  description: '',
  assessments: [],
  decision: null,
  ...overrides,
});

const seed = (): AdminStore => ({
  contracts: [
    contract({ contractId: 98 }),
    contract({
      contractId: 123,
      insuredName: '김우체',
      sumInsured: 50_000_000,
      productVersion: '2026-09-16',
      contractDate: '2026-11-03',
    }),
    contract({
      contractId: 77,
      insuredName: '박우체',
      sumInsured: 20_000_000,
      contractDate: '2026-08-01',
      beneficiaryName: '박가족',
      beneficiaryRelation: 'CHILD',
    }),
    contract({
      contractId: 61,
      insuredName: '최우체',
      sumInsured: 10_000_000,
      contractDate: '2026-07-10',
      beneficiaryName: '최가족',
      beneficiaryRelation: 'PARENT',
    }),
    contract({
      contractId: 55,
      insuredName: '정우체',
      sumInsured: 20_000_000,
      contractDate: '2026-06-15',
      beneficiaryName: '정가족',
      beneficiaryRelation: 'CHILD',
    }),
    contract({
      contractId: 44,
      insuredName: '한우체',
      contractDate: '2026-10-05',
      beneficiaryName: '한가족',
      beneficiaryRelation: 'SIBLING',
      status: 'LAPSED',
      lapsedOn: '2027-01-10',
    }),
    contract({
      contractId: 30,
      insuredName: '윤우체',
      sumInsured: 10_000_000,
      contractDate: '2026-05-02',
      beneficiaryName: '윤가족',
      beneficiaryRelation: 'SPOUSE',
      status: 'TERMINATED',
    }),
  ],
  claims: [
    claim({
      claimId: 42,
      contractId: 98,
      status: 'REVIEWING',
      reviewerName: '박직원',
      reviewStartedOn: '2027-02-02',
    }),
    claim({
      claimId: 41,
      contractId: 123,
      type: 'DISABILITY',
      status: 'REVIEWING',
      accidentDate: '2027-01-20',
      claimantName: '김우체',
      claimantRelation: 'SELF',
      intakeChannel: 'CUSTOMER',
      receivedOn: '2027-01-22',
      reviewerName: '박직원',
      reviewStartedOn: '2027-01-23',
      description: '2026-12-15 교통사고로 오른쪽 다리 수술. 2027-01-20 장해진단.',
      assessments: [
        {
          assessmentId: 1,
          disabilityRate: 40,
          basis: '다리의 장해 · 한 다리의 3대 관절 중 1관절의 기능을 완전히 잃었을 때',
          reason: '장해진단서 기준 오른쪽 무릎 관절 기능 상실. 다른 부위 장해 없음.',
          assessedByName: '박직원',
          assessedOn: '2027-01-25',
        },
      ],
    }),
    claim({
      claimId: 40,
      contractId: 77,
      accidentDate: '2027-01-12',
      claimantName: '박가족',
      claimantRelation: 'CHILD',
      receivedOn: '2027-01-15',
    }),
    claim({
      claimId: 39,
      contractId: 61,
      status: 'APPROVED',
      accidentDate: '2027-01-02',
      claimantName: '최가족',
      claimantRelation: 'PARENT',
      receivedOn: '2027-01-05',
      reviewerName: '박직원',
      reviewStartedOn: '2027-01-06',
      decision: {
        decidedOn: '2027-01-30',
        decidedByName: '박직원',
        rejectReason: null,
        rejectMemo: null,
        payoutId: 18,
      },
    }),
    claim({
      claimId: 36,
      contractId: 55,
      status: 'APPROVED',
      accidentDate: '2026-12-28',
      claimantName: '정가족',
      claimantRelation: 'CHILD',
      receivedOn: '2026-12-30',
      reviewerName: '최직원',
      reviewStartedOn: '2027-01-02',
      decision: {
        decidedOn: '2027-01-27',
        decidedByName: '최직원',
        rejectReason: null,
        rejectMemo: null,
        payoutId: 17,
      },
    }),
    claim({
      claimId: 33,
      contractId: 30,
      status: 'PAID',
      accidentDate: '2026-12-01',
      claimantName: '윤가족',
      claimantRelation: 'SPOUSE',
      receivedOn: '2026-12-03',
      reviewerName: '최직원',
      reviewStartedOn: '2026-12-04',
      decision: {
        decidedOn: '2026-12-20',
        decidedByName: '최직원',
        rejectReason: null,
        rejectMemo: null,
        payoutId: 15,
      },
    }),
  ],
  payouts: [
    {
      payoutId: 18,
      claimId: 39,
      contractId: 61,
      status: 'PENDING',
      amount: 10_000_000,
      recipientName: '최가족',
      recipientRelation: 'PARENT',
      approvedOn: '2027-01-30',
      paidOn: null,
      paidAt: null,
      paidByName: null,
    },
    {
      payoutId: 17,
      claimId: 36,
      contractId: 55,
      status: 'PENDING',
      amount: 20_000_000,
      recipientName: '정가족',
      recipientRelation: 'CHILD',
      approvedOn: '2027-01-27',
      paidOn: null,
      paidAt: null,
      paidByName: null,
      raceWith: { name: '최직원', time: '14:02' },
    },
    {
      payoutId: 15,
      claimId: 33,
      contractId: 30,
      status: 'PAID',
      amount: 10_000_000,
      recipientName: '윤가족',
      recipientRelation: 'SPOUSE',
      approvedOn: '2026-12-20',
      paidOn: '2026-12-21',
      paidAt: '2026-12-21T10:15:00',
      paidByName: '최직원',
    },
  ],
});

export const loadAdmin = (): AdminStore => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as AdminStore;
  } catch {
    // 깨졌으면 시나리오로 다시 채움
  }
  return seed();
};

export const saveAdmin = (store: AdminStore) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
};

/* ───────── 자동 점검 (백엔드 ClaimEligibility 규칙을 그대로 흉내) ───────── */

const COVERED: ContractStatus[] = ['ACTIVE', 'PAID_UP', 'PREMIUM_WAIVED'];

/** 사고일 끝 시점의 계약 상태 */
export const statusOnDate = (c: MockContract, date: string): ContractStatus | null => {
  if (!c.contractDate || date < c.contractDate) return null;
  if (c.lapsedOn && date >= c.lapsedOn) return 'LAPSED';
  // 지급·종료된 계약도 사고 당시에는 유지 중이었음
  return c.status === 'LAPSED' || c.status === 'TERMINATED' ? 'ACTIVE' : c.status;
};

const addYears = (iso: string, years: number) =>
  `${Number(iso.slice(0, 4)) + years}${iso.slice(4)}`;

/** 점검 6가지 결과. intakeOnly면 접수 때 보는 1·2·3·6만 (4·5는 해당 없음 처리) */
export const runChecks = (
  store: AdminStore,
  target: Pick<MockClaim, 'claimId' | 'contractId' | 'type' | 'accidentDate'> &
    Partial<Pick<MockClaim, 'claimantName' | 'claimantRelation' | 'assessments'>>,
  intakeOnly = false,
): ClaimCheckRow[] => {
  const c = store.contracts.find(({ contractId }) => contractId === target.contractId);
  if (!c) return [];
  const isDeath = target.type === 'DEATH';
  const status = statusOnDate(c, target.accidentDate);
  const started = !!c.contractDate && target.accidentDate >= c.contractDate;
  const latestRate = target.assessments?.[0]?.disabilityRate;
  const duplicate = store.claims.some(
    (other) =>
      other.claimId !== target.claimId &&
      other.contractId === target.contractId &&
      other.type === target.type &&
      other.status !== 'REJECTED',
  );

  const rows: [ClaimCheck, ClaimCheckRow['result']][] = [
    ['COVERED_ON_ACCIDENT_DATE', status && COVERED.includes(status) ? 'PASS' : 'FAIL'],
    ['AFTER_CONTRACT_START', started ? 'PASS' : 'FAIL'],
    [
      'WITHIN_PAY_TERM',
      isDeath || !c.contractDate
        ? 'NOT_APPLICABLE'
        : target.accidentDate < addYears(c.contractDate, c.payTermYears)
          ? 'PASS'
          : 'FAIL',
    ],
    [
      'DISABILITY_RATE_50',
      isDeath || intakeOnly
        ? 'NOT_APPLICABLE'
        : latestRate === undefined
          ? 'PENDING'
          : latestRate >= 50
            ? 'PASS'
            : 'FAIL',
    ],
    [
      'BENEFICIARY_MATCH',
      !isDeath || intakeOnly
        ? 'NOT_APPLICABLE'
        : target.claimantName === c.beneficiaryName &&
            target.claimantRelation === c.beneficiaryRelation
          ? 'PASS'
          : 'FAIL',
    ],
    ['NOT_DUPLICATE', duplicate ? 'FAIL' : 'PASS'],
  ];
  return rows.map(([check, result]) => ({ check, result }));
};

/** 시스템 관리(11)에서 날짜를 옮기면 같이 바뀜 */
export { MOCK_SYSTEM_DATE as TODAY } from '@/hooks/useSystemDate';
