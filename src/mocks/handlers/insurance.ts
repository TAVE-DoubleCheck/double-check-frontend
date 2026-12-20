import { http, HttpResponse } from 'msw';
import { MOCK_SYSTEM_DATE } from '@/hooks/useSystemDate';
import { loadInsurance, saveInsurance } from '@/mocks/data/insurance';
import { apiPath, errorResponse, getMockUser, unauthorized, withDelay } from '@/mocks/utils';
import type { DisabilityClaimRequest, MyClaim } from '@/types/claim';
import type { AutoTransferRequest, Contract, PayPremiumRequest } from '@/types/contract';

/** 내 계약(05·13)·보험금 청구(06) 목업. 응답 모양은 src/types/contract.ts, claim.ts와 같아요. */
export const insuranceHandlers = [
  http.get(apiPath('/api/contracts/me'), async ({ request }) => {
    await withDelay();
    const user = getMockUser(request);
    if (!user) return unauthorized();
    return HttpResponse.json<Contract[]>(loadInsurance(user.id).contracts);
  }),

  http.post(apiPath('/api/contracts/:contractId/premiums'), async ({ request, params }) => {
    await withDelay();
    const user = getMockUser(request);
    if (!user) return unauthorized();

    const store = loadInsurance(user.id);
    const contract = store.contracts.find(({ id }) => id === params.contractId);
    if (!contract) return errorResponse(404, 'CONTRACT_NOT_FOUND', '계약을 찾을 수 없습니다.');
    if (contract.status === 'LAPSED') {
      return errorResponse(
        409,
        'CONTRACT_LAPSED',
        '실효된 계약은 보험료를 낼 수 없습니다. 고객센터로 부활 신청을 해 주세요.',
      );
    }

    const { installmentNo } = (await request.json()) as PayPremiumRequest;
    const unpaid = contract.installments
      .filter(({ status }) => status === 'PENDING' || status === 'OVERDUE')
      .sort((a, b) => a.no - b.no);
    const target = unpaid.find(({ no }) => no === installmentNo);
    if (!target) return errorResponse(409, 'ALREADY_PAID', '이미 납입한 회차입니다.');
    if (unpaid[0].no !== installmentNo) {
      return errorResponse(409, 'PAY_IN_ORDER', `${unpaid[0].no}회차부터 차례대로 내 주세요.`);
    }

    Object.assign(target, {
      status: 'PAID',
      graceEndDate: null,
      paidDate: MOCK_SYSTEM_DATE,
      paymentMethod: 'DIRECT',
    });
    if (contract.status === 'APPLIED' && installmentNo === 1) {
      contract.status = 'ACTIVE';
      contract.history.unshift({
        date: MOCK_SYSTEM_DATE,
        from: 'APPLIED',
        to: 'ACTIVE',
        reason: '첫 회차 납입',
      });
    }
    saveInsurance(user.id, store);
    return HttpResponse.json<Contract>(contract);
  }),

  http.patch(apiPath('/api/contracts/:contractId/auto-transfer'), async ({ request, params }) => {
    await withDelay();
    const user = getMockUser(request);
    if (!user) return unauthorized();

    const store = loadInsurance(user.id);
    const contract = store.contracts.find(({ id }) => id === params.contractId);
    if (!contract) return errorResponse(404, 'CONTRACT_NOT_FOUND', '계약을 찾을 수 없습니다.');
    if (contract.status === 'LAPSED' || contract.status === 'TERMINATED') {
      return errorResponse(
        409,
        'CONTRACT_INACTIVE',
        '실효·종료된 계약은 자동이체를 바꿀 수 없습니다.',
      );
    }

    const { enabled } = (await request.json()) as AutoTransferRequest;
    contract.autoTransfer = enabled;
    saveInsurance(user.id, store);
    return HttpResponse.json<Contract>(contract);
  }),

  http.get(apiPath('/api/claims/me'), async ({ request }) => {
    await withDelay();
    const user = getMockUser(request);
    if (!user) return unauthorized();
    return HttpResponse.json<MyClaim[]>(loadInsurance(user.id).claims);
  }),

  http.post(apiPath('/api/claims/disability'), async ({ request }) => {
    await withDelay();
    const user = getMockUser(request);
    if (!user) return unauthorized();

    const body = (await request.json()) as DisabilityClaimRequest;
    const store = loadInsurance(user.id);
    const contract = store.contracts.find(({ id }) => id === body.contractId);
    if (!contract) return errorResponse(404, 'CONTRACT_NOT_FOUND', '계약을 찾을 수 없습니다.');
    if (contract.status !== 'ACTIVE') {
      return errorResponse(
        409,
        'CONTRACT_NOT_CLAIMABLE',
        '유지 중인 계약만 장해 납입면제를 신청할 수 있습니다.',
      );
    }
    if (!body.diagnosisDate || body.diagnosisDate > MOCK_SYSTEM_DATE) {
      return errorResponse(400, 'INVALID_DATE', '진단 확정일을 확인해 주세요.');
    }
    if (body.diagnosisDate < contract.contractDate) {
      return errorResponse(
        400,
        'BEFORE_COVERAGE',
        '보장 시작일 이전에 확정된 장해는 신청할 수 없습니다.',
      );
    }

    const claim: MyClaim = {
      id: `CL-${String(Date.now()).slice(-4)}`,
      contractId: contract.id,
      type: 'DISABILITY',
      status: 'RECEIVED',
      receivedDate: MOCK_SYSTEM_DATE,
      diagnosisDate: body.diagnosisDate,
      description: body.description,
      rejection: null,
    };
    store.claims.unshift(claim);
    saveInsurance(user.id, store);
    return HttpResponse.json<MyClaim>(claim, { status: 201 });
  }),
];
