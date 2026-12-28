import { apiClient } from '@/api/client';
import type {
  ClockAdvanceRequest,
  ClockAdvanceResponse,
  ClockResponse,
  ContractReconciliation,
  DailyWorkItem,
  DailyWorkRun,
  IngestLog,
  PageResponse,
  ReconciliationMismatch,
  ReconciliationSummary,
} from '@/types/adminSystem';

/**
 * 날짜 이동은 서버가 하루씩 순서대로 처리하고 끝나야 응답해요 (+1년 = 365일치).
 * 기본 10초로는 끊길 수 있어서 길게 잡아요.
 */
const LONG_RUNNING_TIMEOUT = 300_000;

export const clockApi = {
  async getClock(): Promise<ClockResponse> {
    const { data } = await apiClient.get<ClockResponse>('/api/admin/clock');
    return data;
  },

  async advance(body: ClockAdvanceRequest): Promise<ClockAdvanceResponse> {
    const { data } = await apiClient.post<ClockAdvanceResponse>('/api/admin/clock/advance', body, {
      timeout: LONG_RUNNING_TIMEOUT,
    });
    return data;
  },
};

export const reconciliationApi = {
  /** 가장 최근 검사. 기록이 없으면 404 RECONCILIATION_RUN_NOT_FOUND */
  async getLatest(): Promise<ReconciliationSummary> {
    const { data } = await apiClient.get<ReconciliationSummary>('/api/admin/reconciliation');
    return data;
  },

  async run(): Promise<ReconciliationSummary> {
    const { data } = await apiClient.post<ReconciliationSummary>('/api/admin/reconciliation/run');
    return data;
  },

  async getMismatches(runId: number, page: number, size: number) {
    const { data } = await apiClient.get<PageResponse<ReconciliationMismatch>>(
      `/api/admin/reconciliation/runs/${runId}/mismatches`,
      { params: { page, size } },
    );
    return data;
  },

  /** "35/35 계약 일치"의 두 숫자. 목록은 안 쓰고 total만 필요해서 size=1 */
  async getContractMatch(): Promise<{ total: number; matched: number }> {
    const countContracts = async (onlyMismatch: boolean) => {
      const { data } = await apiClient.get<PageResponse<ContractReconciliation>>(
        '/api/admin/reconciliation/contracts',
        { params: { onlyMismatch, page: 0, size: 1 } },
      );
      return data.total;
    };
    const [total, mismatched] = await Promise.all([countContracts(false), countContracts(true)]);
    return { total, matched: total - mismatched };
  },
};

export const batchApi = {
  /** 기간을 안 보내면 현재 날짜 다음 날부터 과거 30일 */
  async getRuns(page: number, size: number) {
    const { data } = await apiClient.get<PageResponse<DailyWorkRun>>('/api/admin/batch/runs', {
      params: { page, size },
    });
    return data;
  },

  async getItems(run: { date: string; runId: number }, page: number, size: number) {
    const { data } = await apiClient.get<PageResponse<DailyWorkItem>>(
      `/api/admin/batch/runs/${run.date}/items`,
      { params: { runId: run.runId, page, size } },
    );
    return data;
  },

  /** 실패한 날(현재 날짜 다음 날) 하루만 다시 처리 */
  async retry(date: string): Promise<DailyWorkRun> {
    const { data } = await apiClient.post<DailyWorkRun>(
      `/api/admin/batch/runs/${date}/retry`,
      undefined,
      { timeout: LONG_RUNNING_TIMEOUT },
    );
    return data;
  },
};

/** TODO(백엔드 확인): 적재 기록 조회·재실행 API는 아직 없음. 나오면 경로와 응답 모양 맞추기 */
export const ingestApi = {
  async getLogs(): Promise<IngestLog[]> {
    const { data } = await apiClient.get<IngestLog[]>('/api/admin/ingest');
    return data;
  },

  async run(): Promise<IngestLog[]> {
    const { data } = await apiClient.post<IngestLog[]>('/api/admin/ingest', undefined, {
      timeout: LONG_RUNNING_TIMEOUT,
    });
    return data;
  },
};
