import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { claimApi } from '@/api/claims';
import { contractApi } from '@/api/contracts';
import { memberApi } from '@/api/members';
import { subscriptionApi } from '@/api/subscriptions';
import type { DisabilityClaimRequest } from '@/types/claim';
import type { Contract } from '@/types/contract';

/** React Query 키. 다른 화면에서 무효화할 때도 이걸 쓰세요. */
export const queryKeys = {
  myContracts: ['contracts', 'me'] as const,
  myClaims: ['claims', 'me'] as const,
  me: ['members', 'me'] as const,
};

export function useMyContracts() {
  return useQuery({ queryKey: queryKeys.myContracts, queryFn: contractApi.getMyContracts });
}

/** 계약 하나가 바뀌면 목록 캐시의 그 계약만 바꿔 끼움 */
function useReplaceContract() {
  const queryClient = useQueryClient();
  return (updated: Contract) =>
    queryClient.setQueryData<Contract[]>(queryKeys.myContracts, (contracts) =>
      contracts?.map((contract) => (contract.id === updated.id ? updated : contract)),
    );
}

export function usePayPremium() {
  const replaceContract = useReplaceContract();
  return useMutation({
    mutationFn: ({ contractId, installmentNo }: { contractId: string; installmentNo: number }) =>
      contractApi.payPremium(contractId, installmentNo),
    onSuccess: replaceContract,
  });
}

export function useSetAutoTransfer() {
  const replaceContract = useReplaceContract();
  return useMutation({
    mutationFn: ({ contractId, enabled }: { contractId: string; enabled: boolean }) =>
      contractApi.setAutoTransfer(contractId, enabled),
    onSuccess: replaceContract,
  });
}

export function useMyClaims() {
  return useQuery({ queryKey: queryKeys.myClaims, queryFn: claimApi.getMyClaims });
}

export function useRequestDisabilityWaiver() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: DisabilityClaimRequest) => claimApi.requestDisabilityWaiver(body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.myClaims }),
  });
}

export function useMe() {
  return useQuery({ queryKey: queryKeys.me, queryFn: memberApi.getMe });
}

export function useInsuredProfile(enabled = true) {
  return useQuery({
    queryKey: ['subscription-insured'],
    queryFn: subscriptionApi.getInsuredProfile,
    enabled,
    staleTime: 0,
    retry: false,
  });
}
