import { http, HttpResponse } from 'msw';
import { MOCK_SYSTEM_DATE } from '@/hooks/useSystemDate';
import {
  loadInsurance,
  saveInsurance,
  type MockContract,
  type MockInstallment,
} from '@/mocks/data/insurance';
import { apiPath, errorResponse, getMockUser, unauthorized, withDelay } from '@/mocks/utils';
import type { MyClaim } from '@/types/claim';
import type {
  ServerBill,
  ServerContractDetail,
  ServerContractHistory,
  ServerContractStatus,
  ServerContractSummary,
} from '@/types/contract';
import type { ContractStatus } from '@/types/status';

/** 내 계약(05·13)·보험금 청구(06) 목업. 저장된 화면용 계약을 백엔드 응답 모양으로 바꿔서 줘요. */
const numericId = ({ id }: MockContract) => Number(id.replace('C-', ''));
const billIdOf = (contract: MockContract, no: number) => numericId(contract) * 1000 + no;

const toServerStatus = (status: ContractStatus): ServerContractStatus => {
  if (status === 'APPLIED') return 'PENDING';
  if (status === 'NOT_ESTABLISHED') return 'VOID';
  return status;
};

const toDetail = (contract: MockContract): ServerContractDetail => {
  const isStarted = contract.status !== 'APPLIED' && contract.status !== 'NOT_ESTABLISHED';
  return {
    contractId: numericId(contract),
    contractNo: contract.id,
    productCode: contract.productId,
    productName: contract.productName,
    status: toServerStatus(contract.status),
    insuredAmount: contract.sumInsured,
    monthlyPremium: contract.monthlyPremium,
    payTermYears: contract.paymentYears,
    insureTermCode: '99',
    contractDate: isStarted ? contract.contractDate : null,
    billingDay: isStarted ? contract.autoTransferDay : null,
    autoDebit: contract.autoTransfer,
    beneficiaryName: contract.beneficiary.replace(/\(.*\)$/, ''),
    beneficiaryRelation: 'SPOUSE',
    totalInstallments: contract.totalInstallments,
  };
};

const toBill = (contract: MockContract, bill: MockInstallment): ServerBill => ({
  billId: billIdOf(contract, bill.no),
  installmentNo: bill.no,
  dueDate: bill.dueDate,
  graceEndDate: bill.graceEndDate ?? bill.dueDate,
  amount: bill.amount,
  status: bill.status === 'PAID' ? 'PAID' : bill.status === 'OVERDUE' ? 'OVERDUE' : 'ISSUED',
  paidOn: bill.paidDate,
  paidChannel: bill.paymentMethod && (bill.paymentMethod === 'DIRECT' ? 'ONLINE' : 'AUTO_DEBIT'),
});

const contractNotFound = () => errorResponse(404, 'CONTRACT_NOT_FOUND', '계약을 찾을 수 없습니다.');

/** 로그인한 고객의 계약 하나 찾기 */
const findMine = (request: Request, contractId: unknown) => {
  const user = getMockUser(request);
  if (!user) return { error: unauthorized() };
  const store = loadInsurance(user.id);
  const contract = store.contracts.find((item) => numericId(item) === Number(contractId));
  if (!contract) return { error: contractNotFound() };
  return { user, store, contract };
};

export const insuranceHandlers = [
  http.get(apiPath('/api/contracts'), async ({ request }) => {
    await withDelay();
    const user = getMockUser(request);
    if (!user) return unauthorized();
    return HttpResponse.json<ServerContractSummary[]>(
      loadInsurance(user.id).contracts.map((contract) => ({ contractId: numericId(contract) })),
    );
  }),

  http.get(apiPath('/api/contracts/:contractId'), async ({ request, params }) => {
    await withDelay();
    const { error, contract } = findMine(request, params.contractId);
    return error ?? HttpResponse.json(toDetail(contract));
  }),

  http.get(apiPath('/api/contracts/:contractId/bills'), async ({ request, params }) => {
    await withDelay();
    const { error, contract } = findMine(request, params.contractId);
    return error ?? HttpResponse.json(contract.installments.map((bill) => toBill(contract, bill)));
  }),

  http.get(apiPath('/api/contracts/:contractId/history'), async ({ request, params }) => {
    await withDelay();
    const { error, contract } = findMine(request, params.contractId);
    if (error) return error;
    return HttpResponse.json<ServerContractHistory[]>(
      contract.history
        .map(({ date, from, to, reason }) => ({
          fromStatus: from && toServerStatus(from),
          toStatus: toServerStatus(to),
          reason,
          occurredOn: date,
        }))
        .reverse(),
    );
  }),

  http.post(apiPath('/api/bills/:billId/pay'), async ({ request, params }) => {
    await withDelay();
    const billId = Number(params.billId);
    const { error, user, store, contract } = findMine(request, Math.floor(billId / 1000));
    if (error) return error;

    const unpaid = contract.installments
      .filter(({ status }) => status === 'PENDING' || status === 'OVERDUE')
      .sort((a, b) => a.no - b.no);
    const target = contract.installments.find(({ no }) => billIdOf(contract, no) === billId);
    if (!target) return errorResponse(404, 'BILL_NOT_FOUND', '청구서를 찾을 수 없습니다.');
    if (target.status === 'PAID') {
      return errorResponse(409, 'BILL_ALREADY_PAID', '이미 납입한 회차입니다.');
    }
    if (contract.status !== 'APPLIED' && contract.status !== 'ACTIVE') {
      return errorResponse(409, 'BILL_NOT_PAYABLE', '지금 상태에서는 보험료를 낼 수 없습니다.');
    }
    if (unpaid[0].no !== target.no) {
      return errorResponse(409, 'BILL_NOT_PAYABLE', `${unpaid[0].no}회차부터 차례대로 내 주세요.`);
    }

    Object.assign(target, {
      status: 'PAID',
      graceEndDate: null,
      paidDate: MOCK_SYSTEM_DATE,
      paymentMethod: 'DIRECT',
    });
    if (contract.status === 'APPLIED' && target.no === 1) {
      // 계약일 = 첫 보험료를 낸 날
      contract.status = 'ACTIVE';
      contract.contractDate = MOCK_SYSTEM_DATE;
      contract.autoTransferDay = Number(MOCK_SYSTEM_DATE.slice(8));
      contract.history.unshift({
        date: MOCK_SYSTEM_DATE,
        from: 'APPLIED',
        to: 'ACTIVE',
        reason: '첫 회차 납입',
      });
    }
    saveInsurance(user.id, store);
    return HttpResponse.json({
      bill: toBill(contract, target),
      contractId: numericId(contract),
      contractStatus: toServerStatus(contract.status),
      ledgerEntryId: billId,
    });
  }),

  http.patch(apiPath('/api/contracts/:contractId/auto-debit'), async ({ request, params }) => {
    await withDelay();
    const { error, user, store, contract } = findMine(request, params.contractId);
    if (error) return error;
    if (contract.status !== 'APPLIED' && contract.status !== 'ACTIVE') {
      return errorResponse(
        409,
        'INVALID_CONTRACT_STATUS',
        '청약·유지 중인 계약만 자동이체를 바꿀 수 있습니다.',
      );
    }
    const { enabled } = (await request.json()) as { enabled: boolean };
    contract.autoTransfer = enabled;
    saveInsurance(user.id, store);
    return HttpResponse.json({ contractId: numericId(contract), autoDebit: enabled });
  }),

  http.get(apiPath('/api/claims'), async ({ request }) => {
    await withDelay();
    const user = getMockUser(request);
    if (!user) return unauthorized();
    return HttpResponse.json<MyClaim[]>(loadInsurance(user.id).claims);
  }),

  http.post(apiPath('/api/claims'), async ({ request }) => {
    await withDelay();
    const body = (await request.clone().json()) as {
      contractId: number;
      type: string;
      accidentDate: string;
      accidentDescription: string;
    };
    const { error, user, store, contract } = findMine(request, body.contractId);
    if (error) return error;
    if (!body.accidentDescription?.trim() || !body.accidentDate) {
      return errorResponse(400, 'VALIDATION_ERROR', '진단일과 경위를 입력해 주세요.');
    }
    if (body.accidentDate > MOCK_SYSTEM_DATE) {
      return errorResponse(400, 'VALIDATION_ERROR', '진단 확정일을 확인해 주세요.');
    }
    if (contract.status !== 'ACTIVE' || body.accidentDate < contract.contractDate) {
      return errorResponse(
        409,
        'CLAIM_NOT_ACCEPTABLE',
        '진단일에 보장 중인 계약만 장해 납입면제를 신청할 수 있습니다.',
      );
    }

    const claim: MyClaim = {
      id: `CL-${String(Date.now()).slice(-4)}`,
      contractId: contract.id,
      type: 'DISABILITY',
      status: 'RECEIVED',
      receivedDate: MOCK_SYSTEM_DATE,
      diagnosisDate: body.accidentDate,
      description: body.accidentDescription,
      rejection: null,
    };
    store.claims.unshift(claim);
    saveInsurance(user.id, store);
    return HttpResponse.json(
      { claimId: 1, contractId: body.contractId, type: 'DISABILITY', status: 'RECEIVED' },
      { status: 201 },
    );
  }),
];
