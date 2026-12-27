import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { batchApi, clockApi, ingestApi, reconciliationApi } from '@/api/adminSystem';
import { getErrorBody } from '@/api/client';

/** 11 시스템 관리 React Query 키 (시계는 useSystemDate.ts의 systemClockKey) */
export const systemKeys = {
  reconciliation: ['admin', 'reconciliation'] as const,
  latestReconciliation: ['admin', 'reconciliation', 'latest'] as const,
  contractMatch: ['admin', 'reconciliation', 'contracts'] as const,
  mismatches: (runId: number, page: number) =>
    ['admin', 'reconciliation', 'mismatches', runId, page] as const,
  batchRuns: (page: number) => ['admin', 'batch', page] as const,
  batchItems: (runId: number, page: number) => ['admin', 'batch', 'items', runId, page] as const,
  ingest: ['admin', 'ingest'] as const,
};

export const PAGE_SIZE = 10;

/**
 * 날짜가 바뀌면 계약·청구·지급까지 모두 달라져서 캐시 전체를 다시 불러와요.
 * (지금 보이는 화면은 바로, 나머지는 그 화면을 열 때)
 * 실패해도 그 전날까지는 처리돼 있으므로 성공·실패 모두 다시 불러와요.
 */
function useRefreshEverything() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries();
}

/** 새 날짜를 다시 읽을 때까지 isPending이 유지돼서, 옛 날짜로 한 번 더 누를 수 없어요. */
export function useAdvanceClock() {
  const refreshEverything = useRefreshEverything();
  return useMutation({ mutationFn: clockApi.advance, onSettled: refreshEverything });
}

export function useRetryBatch() {
  const refreshEverything = useRefreshEverything();
  return useMutation({ mutationFn: batchApi.retry, onSettled: refreshEverything });
}

/** 검사 기록이 아직 없으면(404) null */
export function useLatestReconciliation() {
  return useQuery({
    queryKey: systemKeys.latestReconciliation,
    queryFn: async () => {
      try {
        return await reconciliationApi.getLatest();
      } catch (error) {
        if (getErrorBody(error)?.code === 'RECONCILIATION_RUN_NOT_FOUND') return null;
        throw error;
      }
    },
  });
}

export function useContractMatch() {
  return useQuery({
    queryKey: systemKeys.contractMatch,
    queryFn: reconciliationApi.getContractMatch,
  });
}

export function useRunReconciliation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: reconciliationApi.run,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: systemKeys.reconciliation }),
  });
}

export function useMismatches(runId: number, page: number) {
  return useQuery({
    queryKey: systemKeys.mismatches(runId, page),
    queryFn: () => reconciliationApi.getMismatches(runId, page, PAGE_SIZE),
    placeholderData: keepPreviousData,
  });
}

export function useBatchRuns(page: number) {
  return useQuery({
    queryKey: systemKeys.batchRuns(page),
    queryFn: () => batchApi.getRuns(page, PAGE_SIZE),
    placeholderData: keepPreviousData,
  });
}

export function useBatchItems(run: { date: string; runId: number }, page: number) {
  return useQuery({
    queryKey: systemKeys.batchItems(run.runId, page),
    queryFn: () => batchApi.getItems(run, page, PAGE_SIZE),
    placeholderData: keepPreviousData,
  });
}

export function useIngestLogs() {
  return useQuery({ queryKey: systemKeys.ingest, queryFn: ingestApi.getLogs });
}

export function useRunIngest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ingestApi.run,
    onSettled: () => queryClient.invalidateQueries({ queryKey: systemKeys.ingest }),
  });
}
