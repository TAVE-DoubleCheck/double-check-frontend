import type { ChipTone } from '@/components/common/Chip';
import type { Contract, Installment, InstallmentStatus, PaymentMethod } from '@/types/contract';

/** 납부 내역 표의 상태 칩 (컴포넌트 시트 "상태" 색 기준) */
export const INSTALLMENT_STATUS: Record<InstallmentStatus, { label: string; tone: ChipTone }> = {
  PAID: { label: '납입 완료', tone: 'neutral' },
  PENDING: { label: '납부 대기', tone: 'info' },
  OVERDUE: { label: '미납', tone: 'dark' },
  WAIVED: { label: '납입면제', tone: 'info' },
};

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  AUTO_TRANSFER: '자동이체',
  DIRECT: '직접납부',
};

const isUnpaid = ({ status }: Installment) => status === 'PENDING' || status === 'OVERDUE';

/** 지금 낼 수 있는 회차: 실효가 아니면 가장 오래된 미납 회차 하나 */
export function payableInstallmentNo(contract: Contract) {
  if (contract.status === 'LAPSED' || contract.status === 'TERMINATED') return null;
  const unpaid = contract.installments.filter(isUnpaid).sort((a, b) => a.no - b.no);
  return unpaid[0]?.no ?? null;
}

/** 납입 진행률: 낸 회차(납입면제 포함) / 전체 회차 */
export function paymentProgress(contract: Contract) {
  const done = contract.installments.filter(
    ({ status }) => status === 'PAID' || status === 'WAIVED',
  ).length;
  const percent = Math.min(100, (done / contract.totalInstallments) * 100);
  return { done, total: contract.totalInstallments, percent };
}

/** "2027-01-03" → "01-03" */
export const monthDay = (date: string) => date.slice(5, 10);
