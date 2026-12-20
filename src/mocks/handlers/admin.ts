import { http, HttpResponse } from 'msw';
import { loadAdmin, runChecks, saveAdmin, statusOnDate, TODAY } from '@/mocks/data/admin';
import {
  apiPath,
  errorResponse,
  forbidden,
  getMockUser,
  unauthorized,
  withDelay,
} from '@/mocks/utils';
import {
  CHECK_REJECT_REASON,
  type AdminClaim,
  type AdminClaimDetail,
  type Assessment,
  type AssessmentRequest,
  type ClaimDecisionResponse,
  type ContractLookup,
  type DeathClaimRequest,
  type Payout,
  type PayoutExecuteResponse,
  type RejectRequest,
} from '@/types/adminClaim';

/**
 * 직원 화면 목업 (07 청구 목록 · 08 심사 · 09 사망 청구 접수 · 10/14 지급).
 * 에러 코드는 백엔드와 같게: CLAIM_NOT_ACCEPTABLE, INVALID_CLAIM_STATUS, CLAIM_CHECK_FAILED,
 * PAYOUT_ALREADY_PAID (모두 409)
 */

const staffOnly = (request: Request) => {
  const user = getMockUser(request);
  if (!user) return { error: unauthorized() };
  if (user.role !== 'STAFF') return { error: forbidden() };
  return { user };
};

const toSummary = ({
  claimId,
  contractId,
  type,
  status,
  accidentDate,
  claimantName,
  claimantRelation,
  intakeChannel,
  receivedOn,
}: AdminClaim): AdminClaim => ({
  claimId,
  contractId,
  type,
  status,
  accidentDate,
  claimantName,
  claimantRelation,
  intakeChannel,
  receivedOn,
});

const toPayout = (payout: Payout & { raceWith?: unknown }): Payout => {
  const copy = { ...payout };
  delete copy.raceWith;
  return copy;
};

const invalidStatus = (message: string) => errorResponse(409, 'INVALID_CLAIM_STATUS', message);

export const adminHandlers = [
  /* 07 청구 목록 (접수일 최신순) */
  http.get(apiPath('/api/admin/claims'), async ({ request }) => {
    await withDelay();
    const { error } = staffOnly(request);
    if (error) return error;
    const claims = loadAdmin()
      .claims.map(toSummary)
      .sort((a, b) => b.claimId - a.claimId);
    return HttpResponse.json<AdminClaim[]>(claims);
  }),

  /* 08 심사 상세 */
  http.get(apiPath('/api/admin/claims/:claimId'), async ({ request, params }) => {
    await withDelay();
    const { error } = staffOnly(request);
    if (error) return error;
    const store = loadAdmin();
    const found = store.claims.find(({ claimId }) => claimId === Number(params.claimId));
    const contract = store.contracts.find(({ contractId }) => contractId === found?.contractId);
    if (!found || !contract) {
      return errorResponse(404, 'CLAIM_NOT_FOUND', '청구를 찾을 수 없습니다.');
    }
    const detail: AdminClaimDetail = {
      ...toSummary(found),
      reviewerName: found.reviewerName,
      reviewStartedOn: found.reviewStartedOn,
      description: found.description,
      contract: {
        contractId: contract.contractId,
        insuredName: contract.insuredName,
        productName: contract.productName,
        productVersion: contract.productVersion,
        sumInsured: contract.sumInsured,
        contractDate: contract.contractDate,
        payTermYears: contract.payTermYears,
        beneficiaryName: contract.beneficiaryName,
        beneficiaryRelation: contract.beneficiaryRelation,
        statusOnAccidentDate: statusOnDate(contract, found.accidentDate),
      },
      checks: runChecks(store, found),
      documents:
        found.type === 'DEATH'
          ? ['청구서', '사망진단서', '청구인 신분증']
          : ['청구서', '장해진단서', '본인 신분증'],
      assessments: found.assessments,
      decision: found.decision,
    };
    return HttpResponse.json(detail);
  }),

  /* 09 계약 찾기: 계약번호(C-000098 또는 98) 또는 피보험자 이름 */
  http.get(apiPath('/api/admin/contracts'), async ({ request }) => {
    await withDelay();
    const { error } = staffOnly(request);
    if (error) return error;
    const keyword = (new URL(request.url).searchParams.get('keyword') ?? '').trim();
    const asNumber = Number(keyword.replace(/^C-?/i, ''));
    const found = loadAdmin().contracts.filter(
      (c) =>
        (keyword !== '' && Number.isFinite(asNumber) && c.contractId === asNumber) ||
        (keyword !== '' && c.insuredName.includes(keyword)),
    );
    return HttpResponse.json<ContractLookup[]>(
      found.map((c) => ({
        contractId: c.contractId,
        insuredName: c.insuredName,
        productName: c.productName,
        status: c.status,
        beneficiaryName: c.beneficiaryName,
        beneficiaryRelation: c.beneficiaryRelation,
        contractDate: c.contractDate,
      })),
    );
  }),

  /* 09 사망 청구 대리 접수 */
  http.post(apiPath('/api/admin/claims'), async ({ request }) => {
    await withDelay();
    const { error } = staffOnly(request);
    if (error) return error;
    const body = (await request.json()) as DeathClaimRequest;
    const store = loadAdmin();
    const contract = store.contracts.find(({ contractId }) => contractId === body.contractId);
    if (!contract) return errorResponse(404, 'CONTRACT_NOT_FOUND', '계약을 찾을 수 없습니다.');
    if (!body.deathDate || body.deathDate > TODAY) {
      return errorResponse(400, 'VALIDATION_ERROR', `사망일이 오늘(${TODAY}) 이후입니다.`);
    }
    if (!body.claimantName?.trim()) {
      return errorResponse(400, 'VALIDATION_ERROR', '청구인 이름을 입력해 주세요.');
    }

    const claimId = Math.max(...store.claims.map((c) => c.claimId)) + 1;
    const draft = {
      claimId,
      contractId: contract.contractId,
      type: 'DEATH' as const,
      accidentDate: body.deathDate,
    };
    const failed = runChecks(store, draft, true).filter(({ result }) => result === 'FAIL');
    if (failed.length > 0) {
      const messages: Record<string, string> = {
        COVERED_ON_ACCIDENT_DATE: '사망일에 보장 중인 계약이 아닙니다',
        AFTER_CONTRACT_START: '계약 성립 전 사고입니다',
        NOT_DUPLICATE: '이미 진행 중이거나 승인된 사망 청구가 있습니다',
      };
      return HttpResponse.json(
        {
          code: 'CLAIM_NOT_ACCEPTABLE',
          message: `접수할 수 없습니다. ${failed.map(({ check }) => messages[check]).join(' · ')}.`,
          details: { failedChecks: failed.map(({ check }) => check) },
        },
        { status: 409 },
      );
    }

    const created = {
      ...draft,
      status: 'RECEIVED' as const,
      claimantName: body.claimantName.trim(),
      claimantRelation: body.claimantRelation,
      intakeChannel: 'STAFF' as const,
      receivedOn: TODAY,
      reviewerName: null,
      reviewStartedOn: null,
      description: '',
      assessments: [],
      decision: null,
    };
    store.claims.push(created);
    saveAdmin(store);
    return HttpResponse.json<AdminClaim>(toSummary(created), { status: 201 });
  }),

  /* 심사 시작: RECEIVED → REVIEWING */
  http.post(apiPath('/api/admin/claims/:claimId/review'), async ({ request, params }) => {
    await withDelay();
    const { error, user } = staffOnly(request);
    if (error) return error;
    const store = loadAdmin();
    const found = store.claims.find(({ claimId }) => claimId === Number(params.claimId));
    if (!found) return errorResponse(404, 'CLAIM_NOT_FOUND', '청구를 찾을 수 없습니다.');
    if (found.status !== 'RECEIVED') {
      return invalidStatus('이미 다른 직원이 심사를 시작한 청구입니다.');
    }
    Object.assign(found, { status: 'REVIEWING', reviewerName: user.name, reviewStartedOn: TODAY });
    saveAdmin(store);
    return HttpResponse.json<AdminClaim>(toSummary(found));
  }),

  /* 장해지급률 판정 기록 추가 (고치지 않고 새 기록을 쌓음) */
  http.post(apiPath('/api/admin/claims/:claimId/assessments'), async ({ request, params }) => {
    await withDelay();
    const { error, user } = staffOnly(request);
    if (error) return error;
    const body = (await request.json()) as AssessmentRequest;
    const store = loadAdmin();
    const found = store.claims.find(({ claimId }) => claimId === Number(params.claimId));
    if (!found) return errorResponse(404, 'CLAIM_NOT_FOUND', '청구를 찾을 수 없습니다.');
    if (found.type !== 'DISABILITY' || found.status !== 'REVIEWING') {
      return invalidStatus('심사 중인 장해 청구만 판정 기록을 남길 수 있습니다.');
    }
    const assessment: Assessment = {
      assessmentId: Math.max(0, ...found.assessments.map((a) => a.assessmentId)) + 1,
      disabilityRate: body.disabilityRate,
      basis: body.basis,
      reason: body.reason,
      assessedByName: user.name,
      assessedOn: TODAY,
    };
    found.assessments.unshift(assessment);
    saveAdmin(store);
    return HttpResponse.json<Assessment>(assessment, { status: 201 });
  }),

  /* 승인: 자동 점검을 처음부터 다시 */
  http.post(apiPath('/api/admin/claims/:claimId/approve'), async ({ request, params }) => {
    await withDelay();
    const { error, user } = staffOnly(request);
    if (error) return error;
    const store = loadAdmin();
    const found = store.claims.find(({ claimId }) => claimId === Number(params.claimId));
    const contract = store.contracts.find(({ contractId }) => contractId === found?.contractId);
    if (!found || !contract)
      return errorResponse(404, 'CLAIM_NOT_FOUND', '청구를 찾을 수 없습니다.');
    if (found.status !== 'REVIEWING') return invalidStatus('심사 중인 청구만 승인할 수 있습니다.');

    const failed = runChecks(store, found).filter(
      ({ result }) => result === 'FAIL' || result === 'PENDING',
    );
    if (failed.length > 0) {
      return HttpResponse.json(
        {
          code: 'CLAIM_CHECK_FAILED',
          message: '자동 점검을 통과하지 못해 승인할 수 없습니다. 거절 사유를 확인해 주세요.',
          details: {
            failedChecks: failed.map(({ check }) => check),
            suggestedReason: CHECK_REJECT_REASON[failed[0].check],
          },
        },
        { status: 409 },
      );
    }

    const response: ClaimDecisionResponse = {
      claimId: found.claimId,
      type: found.type,
      status: 'APPROVED',
      decidedOn: TODAY,
    };
    let payoutId: number | null = null;
    if (found.type === 'DEATH') {
      payoutId = Math.max(...store.payouts.map((p) => p.payoutId)) + 1;
      store.payouts.push({
        payoutId,
        claimId: found.claimId,
        contractId: contract.contractId,
        status: 'PENDING',
        amount: contract.sumInsured,
        recipientName: found.claimantName,
        recipientRelation: found.claimantRelation,
        approvedOn: TODAY,
        paidOn: null,
        paidAt: null,
        paidByName: null,
      });
      found.status = 'APPROVED';
      Object.assign(response, { payoutId, payoutAmount: contract.sumInsured });
    } else {
      // 장해: 돈 대신 납입면제 → 청구는 처리 완료
      found.status = 'CLOSED';
      contract.status = 'PREMIUM_WAIVED';
      Object.assign(response, { status: 'CLOSED', contractStatus: 'PREMIUM_WAIVED' });
    }
    found.decision = {
      decidedOn: TODAY,
      decidedByName: user.name,
      rejectReason: null,
      rejectMemo: null,
      payoutId,
    };
    saveAdmin(store);
    return HttpResponse.json(response);
  }),

  /* 거절: 사유 필수, 메모 선택 */
  http.post(apiPath('/api/admin/claims/:claimId/reject'), async ({ request, params }) => {
    await withDelay();
    const { error, user } = staffOnly(request);
    if (error) return error;
    const body = (await request.json()) as RejectRequest;
    const store = loadAdmin();
    const found = store.claims.find(({ claimId }) => claimId === Number(params.claimId));
    if (!found) return errorResponse(404, 'CLAIM_NOT_FOUND', '청구를 찾을 수 없습니다.');
    if (found.status !== 'REVIEWING') return invalidStatus('심사 중인 청구만 거절할 수 있습니다.');
    if (!body.reason) return errorResponse(400, 'VALIDATION_ERROR', '거절 사유를 선택해 주세요.');

    found.status = 'REJECTED';
    found.decision = {
      decidedOn: TODAY,
      decidedByName: user.name,
      rejectReason: body.reason,
      rejectMemo: body.memo?.trim() || null,
      payoutId: null,
    };
    saveAdmin(store);
    return HttpResponse.json<ClaimDecisionResponse>({
      claimId: found.claimId,
      type: found.type,
      status: 'REJECTED',
      decidedOn: TODAY,
      rejectReason: body.reason,
      rejectMemo: found.decision.rejectMemo ?? undefined,
    });
  }),

  /* 10 지급 목록 (?status=PENDING | PAID) */
  http.get(apiPath('/api/admin/payouts'), async ({ request }) => {
    await withDelay();
    const { error } = staffOnly(request);
    if (error) return error;
    const status = new URL(request.url).searchParams.get('status') ?? 'PENDING';
    const payouts = loadAdmin()
      .payouts.filter((p) => p.status === status)
      .sort((a, b) =>
        status === 'PAID'
          ? (b.paidAt ?? '').localeCompare(a.paidAt ?? '')
          : b.payoutId - a.payoutId,
      )
      .map(toPayout);
    return HttpResponse.json<Payout[]>(payouts);
  }),

  /* 지급 실행. 이미 지급된 건이면 409 PAYOUT_ALREADY_PAID (14) */
  http.post(apiPath('/api/admin/payouts/:payoutId/execute'), async ({ request, params }) => {
    await withDelay();
    const { error, user } = staffOnly(request);
    if (error) return error;
    const store = loadAdmin();
    const payout = store.payouts.find(({ payoutId }) => payoutId === Number(params.payoutId));
    if (!payout) return errorResponse(404, 'PAYOUT_NOT_FOUND', '지급건을 찾을 수 없습니다.');
    const claim = store.claims.find(({ claimId }) => claimId === payout.claimId);
    const contract = store.contracts.find(({ contractId }) => contractId === payout.contractId);

    const markPaid = (name: string, time: string) => {
      Object.assign(payout, {
        status: 'PAID',
        paidOn: TODAY,
        paidAt: `${TODAY}T${time}:00`,
        paidByName: name,
      });
      delete payout.raceWith;
      if (claim) claim.status = 'PAID';
      if (contract) contract.status = 'TERMINATED';
    };

    // 14 시연: 다른 직원이 먼저 눌렀던 것처럼
    if (payout.status === 'PENDING' && payout.raceWith) {
      markPaid(payout.raceWith.name, payout.raceWith.time);
    }
    if (payout.status === 'PAID') {
      saveAdmin(store);
      return HttpResponse.json(
        {
          code: 'PAYOUT_ALREADY_PAID',
          message: '이미 지급된 건입니다.',
          details: { paidByName: payout.paidByName, paidAt: payout.paidAt },
        },
        { status: 409 },
      );
    }

    const now = new Date();
    markPaid(
      user.name,
      `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
    );
    saveAdmin(store);
    return HttpResponse.json<PayoutExecuteResponse>({
      payoutId: payout.payoutId,
      claimId: payout.claimId,
      amount: payout.amount,
      paidOn: TODAY,
      ledgerEntryId: Date.now(),
      contractStatus: 'TERMINATED',
    });
  }),
];
