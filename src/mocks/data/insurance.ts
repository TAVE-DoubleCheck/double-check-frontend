import type { MyClaim } from '@/types/claim';
import type { Contract, Installment } from '@/types/contract';

/**
 * 목업 계약·청구 저장소 (계정별).
 * 처음 불러올 때 계정 시나리오로 채우고, 납부·자동이체·청구 신청 결과는 localStorage에 남아요.
 * 초기화하려면 개발자도구에서 localStorage의 'dc_mock_insurance_*'를 지우세요.
 *
 * 시나리오
 * - 1 customer@test.com: 05 내 계약 (유지 계약 + 청약 계약, 청구 2건)
 * - 3 lapsed@test.com  : 13 계약 실효 (2회차 유예기간 경과)
 * - 4 new@test.com     : 빈 상태 (계약·청구 없음)
 */
/** 저장하는 계약. API용 번호(contractId·billId)는 응답할 때 붙여요 (handlers/insurance.ts) */
export type MockInstallment = Omit<Installment, 'billId'>;
export interface MockContract extends Omit<
  Contract,
  'contractId' | 'installments' | 'contractDate' | 'autoTransferDay'
> {
  contractDate: string;
  autoTransferDay: number;
  installments: MockInstallment[];
}

interface InsuranceStore {
  contracts: MockContract[];
  claims: MyClaim[];
}

const storageKey = (accountId: number) => `dc_mock_insurance_${accountId}`;

const paid = (
  no: number,
  dueDate: string,
  paidDate: string,
  paymentMethod: Installment['paymentMethod'],
): MockInstallment => ({
  no,
  dueDate,
  amount: 165_350,
  status: 'PAID',
  graceEndDate: null,
  paidDate,
  paymentMethod,
});

const unpaid = (
  no: number,
  dueDate: string,
  graceEndDate: string,
  status: 'PENDING' | 'OVERDUE',
  amount = 165_350,
): MockInstallment => ({
  no,
  dueDate,
  amount,
  status,
  graceEndDate,
  paidDate: null,
  paymentMethod: null,
});

const standardContract = (overrides: Partial<MockContract>): MockContract => ({
  id: 'C-000123',
  productId: '4008400',
  productName: '(무)하나로표준1종종신',
  shortName: '표준1종종신',
  status: 'ACTIVE',
  sumInsured: 50_000_000,
  monthlyPremium: 165_350,
  contractDate: '2026-11-03',
  paymentYears: 10,
  paymentEndMonth: '2036-10',
  totalInstallments: 120,
  coveragePeriod: '종신',
  beneficiary: '김가족(배우자)',
  autoTransfer: true,
  autoTransferDay: 3,
  installments: [],
  history: [],
  lapse: null,
  ...overrides,
});

/** 청약 상태 계약: 첫 회차를 내면 유지로 바뀜 */
const appliedContract = (): MockContract => ({
  id: 'C-000131',
  productId: '4008300',
  productName: '(무)하나로50%1종종신',
  shortName: '50%1종종신',
  status: 'APPLIED',
  sumInsured: 30_000_000,
  monthlyPremium: 74_100,
  contractDate: '2027-02-01',
  paymentYears: 20,
  paymentEndMonth: '2047-01',
  totalInstallments: 240,
  coveragePeriod: '종신',
  beneficiary: '김가족(배우자)',
  autoTransfer: false,
  autoTransferDay: 1,
  installments: [unpaid(1, '2027-02-01', '2027-03-31', 'PENDING', 74_100)],
  history: [{ date: '2027-02-01', from: null, to: 'APPLIED', reason: '청약' }],
  lapse: null,
});

const seedFor = (accountId: number): InsuranceStore => {
  if (accountId === 1) {
    return {
      contracts: [
        standardContract({
          installments: [
            unpaid(4, '2027-02-03', '2027-04-30', 'PENDING'),
            paid(3, '2027-01-03', '2027-01-03', 'AUTO_TRANSFER'),
            paid(2, '2026-12-03', '2026-12-03', 'AUTO_TRANSFER'),
            paid(1, '2026-11-03', '2026-11-03', 'DIRECT'),
          ],
          history: [
            { date: '2026-11-03', from: 'APPLIED', to: 'ACTIVE', reason: '첫 회차 납입' },
            { date: '2026-11-01', from: null, to: 'APPLIED', reason: '청약' },
          ],
        }),
        appliedContract(),
      ],
      claims: [
        {
          id: 'CL-0051',
          contractId: 'C-000123',
          type: 'DISABILITY',
          status: 'REVIEWING',
          receivedDate: '2027-01-22',
          diagnosisDate: '2027-01-20',
          description: '2026-12-15 교통사고로 오른쪽 다리 수술.\n2027-01-20 장해진단.',
          rejection: null,
        },
        {
          id: 'CL-0038',
          contractId: 'C-000123',
          type: 'DISABILITY',
          status: 'REJECTED',
          receivedDate: '2026-12-10',
          diagnosisDate: '2026-12-08',
          description: '계단에서 넘어져 손목 골절.',
          rejection: {
            decidedDate: '2026-12-10',
            reason:
              '합산 장해지급률 40%로 기준(50% 이상)에 못 미칩니다.\n상태가 나빠지면 다시 신청할 수 있습니다.',
          },
        },
      ],
    };
  }

  if (accountId === 3) {
    return {
      contracts: [
        standardContract({
          status: 'LAPSED',
          beneficiary: '이가족(배우자)',
          installments: [
            unpaid(3, '2027-01-03', '2027-03-31', 'OVERDUE'),
            unpaid(2, '2026-12-03', '2027-02-01', 'OVERDUE'),
            paid(1, '2026-11-03', '2026-11-03', 'DIRECT'),
          ],
          history: [
            { date: '2027-02-02', from: 'ACTIVE', to: 'LAPSED', reason: '2회차 유예기간 경과' },
            { date: '2026-11-03', from: 'APPLIED', to: 'ACTIVE', reason: '첫 회차 납입' },
            { date: '2026-11-01', from: null, to: 'APPLIED', reason: '청약' },
          ],
          lapse: { installmentDueDate: '2026-12-03', graceEndDate: '2027-02-01' },
        }),
        { ...appliedContract(), beneficiary: '이가족(배우자)' },
      ],
      claims: [],
    };
  }

  return { contracts: [], claims: [] };
};

export const loadInsurance = (accountId: number): InsuranceStore => {
  try {
    const raw = localStorage.getItem(storageKey(accountId));
    if (raw) return JSON.parse(raw) as InsuranceStore;
  } catch {
    // 저장된 값이 깨졌으면 시나리오로 다시 채움
  }
  return seedFor(accountId);
};

export const saveInsurance = (accountId: number, store: InsuranceStore) => {
  localStorage.setItem(storageKey(accountId), JSON.stringify(store));
};
