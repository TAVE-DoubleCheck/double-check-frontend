import type { ClaimType } from '@/types/claim';
import type { ClaimStatus, ContractStatus } from '@/types/status';

/**
 * 직원 화면 (07 청구 목록 · 08 심사 상세 · 09 사망 청구 접수 · 10/14 지급) 타입
 *
 * 이름은 백엔드 double-check-backend 의 claim 패키지를 그대로 따랐어요.
 *   - ClaimResponse / DeathClaimRequest / AssessmentRequest / RejectRequest
 *   - ClaimDecisionResponse / PayoutExecuteResponse
 *   - enum: ClaimantRelation, IntakeChannel, ClaimCheck, RejectReason, PayoutStatus
 * 목록·상세·계약 검색·지급 목록은 백엔드에 아직 조회 API가 없어서 (조회 이슈 예정)
 * 화면에 필요한 칸을 먼저 정해 두었어요. TODO(백엔드 확인) 표시된 칸은 명세가 나오면 맞추기.
 */

/* ───────── 공통 코드 ───────── */

/** 청구인과 피보험자의 관계. 사망 청구는 SELF 제외 4개 (계약 수익자 관계와 같은 코드) */
export type ClaimantRelation = 'SELF' | 'SPOUSE' | 'CHILD' | 'PARENT' | 'SIBLING';
export type BeneficiaryRelation = Exclude<ClaimantRelation, 'SELF'>;

export const RELATION_LABEL: Record<ClaimantRelation, string> = {
  SELF: '본인',
  SPOUSE: '배우자',
  CHILD: '자녀',
  PARENT: '부모',
  SIBLING: '형제자매',
};

/** 누가 접수했나: 고객 직접(장해) / 직원 대리(사망) */
export type IntakeChannel = 'CUSTOMER' | 'STAFF';

export const INTAKE_CHANNEL_LABEL: Record<IntakeChannel, string> = {
  CUSTOMER: '고객',
  STAFF: '직원 접수',
};

/** 자동 점검 6가지 (백엔드 ClaimCheck, 선언 순서 = 점검 번호) */
export type ClaimCheck =
  | 'COVERED_ON_ACCIDENT_DATE'
  | 'AFTER_CONTRACT_START'
  | 'WITHIN_PAY_TERM'
  | 'DISABILITY_RATE_50'
  | 'BENEFICIARY_MATCH'
  | 'NOT_DUPLICATE';

/** 점검 결과. NOT_APPLICABLE = 이 청구 종류에는 해당 없음, PENDING = 판정 기록이 아직 없음 */
export type CheckResult = 'PASS' | 'FAIL' | 'NOT_APPLICABLE' | 'PENDING';

/** 거절 사유 7개 (백엔드 RejectReason). 6개는 점검 실패와 1:1, 마지막은 심사자 판단 */
export type RejectReason =
  | 'NOT_COVERED'
  | 'BEFORE_CONTRACT'
  | 'AFTER_PAY_TERM'
  | 'DISABILITY_RATE_UNDER_50'
  | 'BENEFICIARY_MISMATCH'
  | 'DUPLICATE'
  | 'EXEMPTION_ARTICLE_5';

export const REJECT_REASON_LABEL: Record<RejectReason, string> = {
  NOT_COVERED: '보장 기간 밖의 사고',
  BEFORE_CONTRACT: '계약 성립 전 사고',
  AFTER_PAY_TERM: '납입기간이 끝난 뒤 장해',
  DISABILITY_RATE_UNDER_50: '장해지급률 50% 미만',
  BENEFICIARY_MISMATCH: '청구인과 지정 수익자 불일치',
  DUPLICATE: '중복 청구',
  EXEMPTION_ARTICLE_5: '약관 제5조 면책 (고의 사고 등)',
};

/** 점검이 실패하면 거절 사유를 미리 골라 줄 때 씀 */
export const CHECK_REJECT_REASON: Record<ClaimCheck, RejectReason> = {
  COVERED_ON_ACCIDENT_DATE: 'NOT_COVERED',
  AFTER_CONTRACT_START: 'BEFORE_CONTRACT',
  WITHIN_PAY_TERM: 'AFTER_PAY_TERM',
  DISABILITY_RATE_50: 'DISABILITY_RATE_UNDER_50',
  BENEFICIARY_MATCH: 'BENEFICIARY_MISMATCH',
  NOT_DUPLICATE: 'DUPLICATE',
};

/** 사망/장해에 따라 고를 수 있는 거절 사유 */
export const REJECT_REASONS_BY_TYPE: Record<ClaimType, RejectReason[]> = {
  DEATH: [
    'NOT_COVERED',
    'BEFORE_CONTRACT',
    'BENEFICIARY_MISMATCH',
    'DUPLICATE',
    'EXEMPTION_ARTICLE_5',
  ],
  DISABILITY: [
    'NOT_COVERED',
    'BEFORE_CONTRACT',
    'AFTER_PAY_TERM',
    'DISABILITY_RATE_UNDER_50',
    'DUPLICATE',
    'EXEMPTION_ARTICLE_5',
  ],
};

/* ───────── 07 청구 목록 ───────── */

/** 백엔드 ClaimResponse + 목록에 필요한 칸 */
export interface AdminClaim {
  claimId: number;
  contractId: number;
  type: ClaimType;
  status: ClaimStatus;
  accidentDate: string; // 사고일 (사망은 사망일)
  claimantName: string;
  claimantRelation: ClaimantRelation;
  intakeChannel: IntakeChannel;
  receivedOn: string; // 접수일
}

/* ───────── 08 심사 상세 ───────── */

export interface ClaimCheckRow {
  check: ClaimCheck;
  result: CheckResult;
}

/** 장해지급률 판정 기록 (백엔드 AssessmentResponse + 판정자 이름) */
export interface Assessment {
  assessmentId: number;
  disabilityRate: number; // 심사자가 합산한 최종 지급률(%)
  basis: string; // 장해분류표(약관 별표3) 항목
  reason: string; // 판정 이유
  assessedByName: string; // TODO(백엔드 확인): 응답엔 assessedBy(id)만 있음
  assessedOn: string;
}

/** 계약 정보 · 가입 시점 그대로 */
export interface ClaimContractInfo {
  contractId: number;
  insuredName: string; // 피보험자
  productName: string;
  productVersion: string; // 상품 버전 (가입 시점 약관 날짜)
  sumInsured: number; // 가입금액
  contractDate: string | null; // 계약일 (성립 전이면 null)
  payTermYears: number;
  beneficiaryName: string;
  beneficiaryRelation: BeneficiaryRelation;
  statusOnAccidentDate: ContractStatus | null; // 사고일(사망일) 시점 계약 상태
}

export interface ClaimDecision {
  decidedOn: string;
  decidedByName: string;
  rejectReason: RejectReason | null;
  rejectMemo: string | null;
  payoutId: number | null;
}

/** TODO(백엔드 확인): GET /api/admin/claims/{claimId} 응답 모양 */
export interface AdminClaimDetail extends AdminClaim {
  reviewerName: string | null; // 담당 직원
  reviewStartedOn: string | null;
  description: string; // 고객이 적은 경위 (장해)
  contract: ClaimContractInfo;
  checks: ClaimCheckRow[];
  /** D 서류 확인. TODO(백엔드 확인): 서류 수령 기록 API가 없어 지금은 화면에서만 체크 */
  documents: string[];
  assessments: Assessment[]; // 최신이 맨 앞
  decision: ClaimDecision | null;
}

export interface AssessmentRequest {
  disabilityRate: number;
  basis: string;
  reason: string;
}

export interface RejectRequest {
  reason: RejectReason;
  memo?: string;
}

/** 승인·거절 결과 (백엔드 ClaimDecisionResponse) */
export interface ClaimDecisionResponse {
  claimId: number;
  type: ClaimType;
  status: ClaimStatus;
  decidedOn: string;
  payoutId?: number;
  payoutAmount?: number;
  contractStatus?: ContractStatus;
  rejectReason?: RejectReason;
  rejectMemo?: string;
}

/* ───────── 09 사망 청구 접수 ───────── */

/** TODO(백엔드 확인): 계약 찾기 GET /api/admin/contracts?keyword= 응답 모양 */
export interface ContractLookup {
  contractId: number;
  insuredName: string;
  productName: string;
  status: ContractStatus;
  beneficiaryName: string;
  beneficiaryRelation: BeneficiaryRelation;
  contractDate: string | null;
}

/** 백엔드 DeathClaimRequest */
export interface DeathClaimRequest {
  contractId: number;
  deathDate: string;
  claimantName: string;
  claimantRelation: BeneficiaryRelation;
}

/* ───────── 10 · 14 지급 ───────── */

export type PayoutStatus = 'PENDING' | 'PAID';

/** TODO(백엔드 확인): 지급 목록 GET /api/admin/payouts?status= 응답 모양 */
export interface Payout {
  payoutId: number;
  claimId: number;
  contractId: number;
  status: PayoutStatus;
  amount: number; // 지급액 = 가입금액 (단순화)
  recipientName: string; // 받는 사람 = 청구인
  recipientRelation: ClaimantRelation;
  approvedOn: string; // 승인일
  paidOn: string | null;
  paidAt: string | null; // 지급 시각 (14 "최직원이 14:02에 지급") ISO
  paidByName: string | null;
}

/** 백엔드 PayoutExecuteResponse */
export interface PayoutExecuteResponse {
  payoutId: number;
  claimId: number;
  amount: number;
  paidOn: string;
  ledgerEntryId: number;
  contractStatus: ContractStatus;
}

/* ───────── 표시용 번호 ───────── */

/** 42 → "CL-0042" */
export const claimNo = (claimId: number) => `CL-${String(claimId).padStart(4, '0')}`;
/** 98 → "C-000098" */
export const contractNo = (contractId: number) => `C-${String(contractId).padStart(6, '0')}`;
/** 19 → "P-0019" */
export const payoutNo = (payoutId: number) => `P-${String(payoutId).padStart(4, '0')}`;
/** "이가족" + SPOUSE → "이가족(배우자)" */
export const personWithRelation = (name: string, relation: ClaimantRelation) =>
  `${name}(${RELATION_LABEL[relation]})`;
