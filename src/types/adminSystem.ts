/**
 * 시스템 관리 (11) 타입. 백엔드 응답 모양 그대로예요.
 * - 시계: /api/admin/clock · 장부 검사: /api/admin/reconciliation · 하루 처리 이력: /api/admin/batch/runs
 */

/** 목록 공통 응답 */
export interface PageResponse<T> {
  items: T[];
  page: number;
  size: number;
  total: number;
}

/* ───────── 시계 ───────── */

export interface ClockResponse {
  businessDate: string; // YYYY-MM-DD
}

/** days와 months 중 하나만. 실패·응답 유실 뒤 다시 보낼 때는 처음과 같은 값을 그대로 보내요. */
export type ClockAdvanceRequest = { from: string } & (
  { days: number; months?: never } | { months: number; days?: never }
);

export interface DailyWorkCounts {
  billsIssued: number; // 청구서 생성
  autoDebited: number; // 자동이체
  overdue: number; // 미납
  lapsed: number; // 실효
  voided: number; // 불성립
  matured: number; // 만기
}

export interface ClockAdvanceResponse {
  from: string;
  to: string;
  counts: DailyWorkCounts;
}

/** 409 RECONCILIATION_FAILED · 500 DAILY_WORK_FAILED 의 details */
export interface DailyWorkFailureDetails {
  failedDate?: string;
  stoppedAt?: string;
  /** 장부 검사 실행 id (장부 불일치일 때만) */
  runId?: number;
  batchRunId?: number;
}

/* ───────── 장부 검사 ───────── */

export type ReconciliationIssueType =
  | 'MISSING_ENTRY'
  | 'MISSING_SOURCE'
  | 'CONTRACT_MISMATCH'
  | 'AMOUNT_MISMATCH'
  | 'DATE_MISMATCH'
  | 'STATUS_MISMATCH'
  | 'TYPE_MISMATCH';

export const ISSUE_TYPE_LABEL: Record<ReconciliationIssueType, string> = {
  MISSING_ENTRY: '장부 기록 없음',
  MISSING_SOURCE: '원본 없음',
  CONTRACT_MISMATCH: '계약 다름',
  AMOUNT_MISMATCH: '금액 다름',
  DATE_MISMATCH: '날짜 다름',
  STATUS_MISMATCH: '상태 다름',
  TYPE_MISMATCH: '종류 다름',
};

export interface ReconciliationSummary {
  runId: number;
  throughDate: string;
  trigger: 'DAILY' | 'MANUAL';
  status: 'BALANCED' | 'MISMATCH';
  executedAt: string;
  premiumInTotal: number;
  claimOutTotal: number;
  balance: number;
  mismatchCount: number;
  checks: { type: ReconciliationIssueType; passed: boolean; count: number }[];
}

interface MismatchValues {
  contractId: number | null;
  amount: number | null;
  date: string | null;
  status: string | null;
}

/** expected = 원본(청구서·지급건), actual = 장부 */
export interface ReconciliationMismatch {
  id: number;
  type: ReconciliationIssueType;
  sourceType: 'PREMIUM_BILL' | 'PAYOUT';
  sourceId: number;
  ledgerId: number | null;
  expected: MismatchValues;
  actual: MismatchValues;
}

/** 계약별 대사 한 줄 (낸 보험료 합 vs 장부 입금 합) */
export interface ContractReconciliation {
  contractId: number;
  paidBillTotal: number;
  ledgerIncomeTotal: number;
  difference: number;
  matched: boolean;
}

/* ───────── 하루 처리 이력 ───────── */

export type DailyWorkStage = 'BILLING' | 'AUTO_DEBIT' | 'LAPSE' | 'MATURITY' | 'RECONCILIATION';

/** START·COMMIT은 단계 시작 전·저장 중 오류 */
export const FAILED_STAGE_LABEL: Record<DailyWorkStage | 'START' | 'COMMIT', string> = {
  START: '시작',
  BILLING: '청구서 생성',
  AUTO_DEBIT: '자동이체',
  LAPSE: '미납·실효',
  MATURITY: '만기',
  RECONCILIATION: '장부 검증',
  COMMIT: '저장',
};

export type DailyWorkOperation =
  'BILL_ISSUE' | 'AUTO_DEBIT' | 'OVERDUE' | 'LAPSE' | 'VOID' | 'MATURITY';

export const OPERATION_LABEL: Record<DailyWorkOperation, string> = {
  BILL_ISSUE: '청구서 생성',
  AUTO_DEBIT: '자동이체',
  OVERDUE: '미납',
  LAPSE: '실효',
  VOID: '불성립',
  MATURITY: '만기',
};

export interface DailyWorkRun {
  runId: number;
  date: string;
  status: 'SUCCEEDED' | 'FAILED';
  failedStage: keyof typeof FAILED_STAGE_LABEL | null;
  errorCode: string | null;
  reconciliationRunId: number | null;
  /** 실제로 저장된 건수. 실패한 날은 모두 0 */
  counts: DailyWorkCounts;
  steps: {
    stage: DailyWorkStage;
    status: 'SUCCEEDED' | 'FAILED' | 'ROLLED_BACK' | 'SKIPPED';
    itemCount: number;
  }[];
  startedAt: string;
  finishedAt: string;
}

export interface DailyWorkItem {
  id: number;
  runId: number;
  stage: DailyWorkStage;
  step: DailyWorkOperation;
  outcome: 'COMMITTED' | 'ROLLED_BACK';
  contractId: number;
  customerId: number;
  billId: number | null;
  ledgerId: number | null;
  amount: number | null;
  fromStatus: string | null;
  toStatus: string | null;
}

/* ───────── 공공 API 적재 ───────── */

export type IngestApi = 'PREMIUM' | 'COVERAGE' | 'TERMS';

export const INGEST_API_LABEL: Record<IngestApi, string> = {
  PREMIUM: '보험료',
  COVERAGE: '보장내용',
  TERMS: '약관',
};

/** 백엔드 ingest_log 테이블 기준 (조회 API는 아직 없음) */
export interface IngestLog {
  api: IngestApi;
  startedAt: string;
  callCount: number;
  rowCount: number;
  status: 'RUNNING' | 'SUCCESS' | 'FAILED';
}
