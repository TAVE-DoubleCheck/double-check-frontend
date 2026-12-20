import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminClaimApi, adminPayoutApi } from '@/api/adminClaims';
import type { AssessmentRequest, PayoutStatus, RejectRequest } from '@/types/adminClaim';

/** 직원 화면 React Query 키 */
export const adminKeys = {
  claims: ['admin', 'claims'] as const,
  claim: (claimId: number) => ['admin', 'claims', claimId] as const,
  contractSearch: (keyword: string) => ['admin', 'contracts', keyword] as const,
  payouts: ['admin', 'payouts'] as const,
  payoutsByStatus: (status: PayoutStatus) => ['admin', 'payouts', status] as const,
};

export function useAdminClaims() {
  return useQuery({ queryKey: adminKeys.claims, queryFn: adminClaimApi.getClaims });
}

export function useAdminClaim(claimId: number) {
  return useQuery({
    queryKey: adminKeys.claim(claimId),
    queryFn: () => adminClaimApi.getClaim(claimId),
    enabled: Number.isFinite(claimId),
  });
}

/** 09 계약 찾기: [찾기]를 눌렀을 때만 불러옴 (keyword가 빈 값이면 쉼) */
export function useContractSearch(keyword: string) {
  return useQuery({
    queryKey: adminKeys.contractSearch(keyword),
    queryFn: () => adminClaimApi.searchContracts(keyword),
    enabled: keyword.length > 0,
  });
}

/** 청구 하나가 바뀌면 목록·상세(·지급) 모두 다시 불러옴 */
function useRefreshClaim() {
  const queryClient = useQueryClient();
  return (claimId?: number) => {
    queryClient.invalidateQueries({ queryKey: adminKeys.claims, exact: true });
    if (claimId !== undefined)
      queryClient.invalidateQueries({ queryKey: adminKeys.claim(claimId) });
    queryClient.invalidateQueries({ queryKey: adminKeys.payouts });
  };
}

export function useReceiveDeathClaim() {
  const refresh = useRefreshClaim();
  return useMutation({
    mutationFn: adminClaimApi.receiveDeathClaim,
    onSuccess: () => refresh(),
  });
}

export function useStartReview() {
  const refresh = useRefreshClaim();
  return useMutation({
    mutationFn: (claimId: number) => adminClaimApi.startReview(claimId),
    onSettled: (_data, _error, claimId) => refresh(claimId),
  });
}

export function useAddAssessment(claimId: number) {
  const refresh = useRefreshClaim();
  return useMutation({
    mutationFn: (body: AssessmentRequest) => adminClaimApi.addAssessment(claimId, body),
    onSuccess: () => refresh(claimId),
  });
}

/** 승인·거절: 실패(점검 실패·동시 처리)해도 최신 상태를 다시 불러옴 */
export function useApproveClaim(claimId: number) {
  const refresh = useRefreshClaim();
  return useMutation({
    mutationFn: () => adminClaimApi.approve(claimId),
    onSettled: () => refresh(claimId),
  });
}

export function useRejectClaim(claimId: number) {
  const refresh = useRefreshClaim();
  return useMutation({
    mutationFn: (body: RejectRequest) => adminClaimApi.reject(claimId, body),
    onSettled: () => refresh(claimId),
  });
}

export function usePayouts(status: PayoutStatus) {
  return useQuery({
    queryKey: adminKeys.payoutsByStatus(status),
    queryFn: () => adminPayoutApi.getPayouts(status),
  });
}

/** 지급 실행. 409 PAYOUT_ALREADY_PAID(14)여도 목록을 다시 불러와 지급 완료로 옮김 */
export function useExecutePayout() {
  const refresh = useRefreshClaim();
  return useMutation({
    mutationFn: (payoutId: number) => adminPayoutApi.execute(payoutId),
    onSettled: () => refresh(),
  });
}
