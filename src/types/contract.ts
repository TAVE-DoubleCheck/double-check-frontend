import type { ContractStatus } from '@/types/status';

/**
 * 내 계약 (05 · 13) 관련 타입
 * TODO(백엔드 확인): 필드 이름과 날짜 형식을 Swagger 명세에 맞추기 (mocks/data/contracts.ts도 같이)
 */

export type InstallmentStatus =
  | 'PAID' // 납입 완료
  | 'PENDING' // 납부 대기 (납입기일이 지났고 유예기간 안)
  | 'OVERDUE' // 미납 (계약 실효로 이어짐)
  | 'WAIVED'; // 납입면제

export type PaymentMethod = 'AUTO_TRANSFER' | 'DIRECT';

/** 보험료 한 회차 */
export interface Installment {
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
  id: string; // 계약번호 C-000123
  productId: string;
  productName: string; // (무)하나로표준1종종신
  shortName: string; // 표준1종종신 (오른쪽 계약 목록용)
  status: ContractStatus;
  sumInsured: number; // 가입금액 (원)
  monthlyPremium: number; // 1회(월) 보험료
  contractDate: string; // 계약일(보장 시작)
  paymentYears: number; // 납입기간 (년)
  paymentEndMonth: string; // 납입 마지막 달 YYYY-MM
  totalInstallments: number; // 총 납입 회차 (10년납 → 120)
  coveragePeriod: string; // 보험기간 (종신)
  beneficiary: string; // 수익자
  autoTransfer: boolean;
  autoTransferDay: number; // 매월 N일
  installments: Installment[]; // 최근 회차부터
  history: ContractHistory[]; // 최근 이력부터
  /** 실효된 경우: 어느 회차 때문에 실효됐는지 */
  lapse: { installmentDueDate: string; graceEndDate: string } | null;
}

export interface PayPremiumRequest {
  installmentNo: number;
}

export interface AutoTransferRequest {
  enabled: boolean;
}
