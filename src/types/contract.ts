import type { ContractStatus } from '@/types/status';

/**
 * 내 계약 (05 · 13) 화면용 타입. 백엔드 응답(Server~, 맨 아래)은 api/contracts.ts에서 이 모양으로 바꿔요.
 */

export type InstallmentStatus =
  | 'PAID' // 납입 완료
  | 'PENDING' // 납부 대기 (납입기일이 지났고 유예기간 안)
  | 'OVERDUE' // 미납 (계약 실효로 이어짐)
  | 'WAIVED'; // 납입면제

export type PaymentMethod = 'AUTO_TRANSFER' | 'DIRECT';

/** 보험료 한 회차 */
export interface Installment {
  billId: number; // 납부 요청에 쓰는 청구서 id
  no: number;
  dueDate: string; // 납입기일 YYYY-MM-DD
  amount: number;
  status: InstallmentStatus;
  graceEndDate: string | null; // 유예 만료일 (납입 완료면 null)
  paidDate: string | null;
  paymentMethod: PaymentMethod | null;
}

/** 상태 이력 한 줄 ("청약 → 유지 · 첫 회차 납입") */
export interface ContractHistory {
  date: string;
  from: ContractStatus | null; // 가입 신청은 null
  to: ContractStatus;
  reason: string;
}

export interface Contract {
  id: string; // 계약번호 C-000123 (화면 표시·주소용)
  contractId: number; // API 요청에 쓰는 id
  productId: string;
  productName: string; // (무)하나로표준1종종신
  shortName: string; // 표준1종종신 (오른쪽 계약 목록용)
  status: ContractStatus;
  sumInsured: number; // 가입금액 (원)
  monthlyPremium: number; // 1회(월) 보험료
  contractDate: string | null; // 계약일(보장 시작). 첫 보험료를 내기 전이면 null
  paymentYears: number; // 납입기간 (년)
  paymentEndMonth: string | null; // 납입 마지막 달 YYYY-MM
  totalInstallments: number; // 총 납입 회차 (10년납 → 120)
  coveragePeriod: string; // 보험기간 (종신)
  beneficiary: string; // 수익자
  autoTransfer: boolean;
  autoTransferDay: number | null; // 매월 N일
  installments: Installment[]; // 최근 회차부터
  history: ContractHistory[]; // 최근 이력부터
  /** 실효된 경우: 어느 회차 때문에 실효됐는지 */
  lapse: { installmentDueDate: string; graceEndDate: string } | null;
}

/* ───────── 백엔드 응답 (contract 패키지) ───────── */

/** PENDING = 청약, VOID = 불성립. 나머지는 화면 이름과 같음 */
export type ServerContractStatus =
  Exclude<ContractStatus, 'APPLIED' | 'NOT_ESTABLISHED'> | 'PENDING' | 'VOID';

/** ContractSummaryResponse 중 쓰는 칸 */
export interface ServerContractSummary {
  contractId: number;
}

export interface ServerBill {
  billId: number;
  installmentNo: number;
  dueDate: string;
  graceEndDate: string;
  amount: number;
  status: 'ISSUED' | 'PAID' | 'OVERDUE';
  paidOn: string | null;
  paidChannel: 'ONLINE' | 'AUTO_DEBIT' | null;
}

/** ContractDetailResponse 중 쓰는 칸 */
export interface ServerContractDetail {
  contractId: number;
  contractNo: string;
  productCode: string;
  productName: string;
  status: ServerContractStatus;
  insuredAmount: number;
  monthlyPremium: number;
  payTermYears: number;
  insureTermCode: string;
  contractDate: string | null;
  billingDay: number | null;
  autoDebit: boolean;
  beneficiaryName: string;
  beneficiaryRelation: 'SPOUSE' | 'CHILD' | 'PARENT' | 'SIBLING';
  totalInstallments: number;
}

export interface ServerContractHistory {
  fromStatus: ServerContractStatus | null;
  toStatus: ServerContractStatus;
  reason: string | null;
  occurredOn: string;
}
