import { apiClient } from '@/api/client';
import { RELATION_LABEL } from '@/types/adminClaim';
import type {
  Contract,
  Installment,
  ServerBill,
  ServerContractDetail,
  ServerContractHistory,
  ServerContractStatus,
  ServerContractSummary,
} from '@/types/contract';
import type { ContractStatus } from '@/types/status';
import { addMonths } from '@/utils/date';

/**
 * 내 계약 API (05 · 13).
 * 목록 응답에는 청구서·이력이 없어서 계약마다 상세·청구서·이력을 함께 불러와 화면용 Contract로 합쳐요.
 */
const toStatus = (status: ServerContractStatus): ContractStatus => {
  if (status === 'PENDING') return 'APPLIED';
  if (status === 'VOID') return 'NOT_ESTABLISHED';
  return status;
};

const BILL_STATUS = { ISSUED: 'PENDING', PAID: 'PAID', OVERDUE: 'OVERDUE' } as const;
const PAID_CHANNEL = { ONLINE: 'DIRECT', AUTO_DEBIT: 'AUTO_TRANSFER' } as const;

const toInstallment = (bill: ServerBill): Installment => ({
  billId: bill.billId,
  no: bill.installmentNo,
  dueDate: bill.dueDate,
  amount: bill.amount,
  status: BILL_STATUS[bill.status],
  graceEndDate: bill.status === 'PAID' ? null : bill.graceEndDate,
  paidDate: bill.paidOn,
  paymentMethod: bill.paidChannel && PAID_CHANNEL[bill.paidChannel],
});

const toContract = (
  detail: ServerContractDetail,
  bills: ServerBill[],
  history: ServerContractHistory[],
): Contract => {
  const status = toStatus(detail.status);
  const newestFirst = [...bills].sort((a, b) => b.installmentNo - a.installmentNo);
  const oldestUnpaid = newestFirst.filter((bill) => bill.status !== 'PAID').at(-1);
  return {
    id: detail.contractNo,
    contractId: detail.contractId,
    productId: detail.productCode,
    productName: detail.productName,
    shortName: detail.productName.replace('(무)하나로', ''),
    status,
    sumInsured: detail.insuredAmount,
    monthlyPremium: detail.monthlyPremium,
    contractDate: detail.contractDate,
    paymentYears: detail.payTermYears,
    paymentEndMonth: detail.contractDate
      ? addMonths(detail.contractDate, detail.totalInstallments - 1).slice(0, 7)
      : null,
    totalInstallments: detail.totalInstallments,
    coveragePeriod: detail.insureTermCode === '99' ? '종신' : `${detail.insureTermCode}년`,
    beneficiary: `${detail.beneficiaryName}(${RELATION_LABEL[detail.beneficiaryRelation]})`,
    autoTransfer: detail.autoDebit,
    autoTransferDay: detail.billingDay,
    installments: newestFirst.map(toInstallment),
    // 서버는 오래된 순으로 주고 화면은 최근 순
    history: history
      .map(({ occurredOn, fromStatus, toStatus: next, reason }) => ({
        date: occurredOn,
        from: fromStatus && toStatus(fromStatus),
        to: toStatus(next),
        reason: reason ?? '',
      }))
      .reverse(),
    lapse:
      status === 'LAPSED' && oldestUnpaid
        ? {
            installmentDueDate: oldestUnpaid.dueDate,
            graceEndDate: oldestUnpaid.graceEndDate,
          }
        : null,
  };
};

const getContract = async (contractId: number): Promise<Contract> => {
  const path = `/api/contracts/${contractId}`;
  const [detail, bills, history] = await Promise.all([
    apiClient.get<ServerContractDetail>(path),
    apiClient.get<ServerBill[]>(`${path}/bills`),
    apiClient.get<ServerContractHistory[]>(`${path}/history`),
  ]);
  return toContract(detail.data, bills.data, history.data);
};

export const contractApi = {
  async getMyContracts(): Promise<Contract[]> {
    const { data } = await apiClient.get<ServerContractSummary[]>('/api/contracts');
    return Promise.all(data.map(({ contractId }) => getContract(contractId)));
  },

  /** 보험료 내기 (청구서 한 장) */
  async payPremium(contractId: number, billId: number): Promise<Contract> {
    await apiClient.post(`/api/bills/${billId}/pay`);
    return getContract(contractId);
  },

  async setAutoTransfer(contractId: number, enabled: boolean): Promise<Contract> {
    await apiClient.patch(`/api/contracts/${contractId}/auto-debit`, { enabled });
    return getContract(contractId);
  },
};
