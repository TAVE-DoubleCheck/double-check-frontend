import { MOCK_SYSTEM_DATE, setMockSystemDate } from '@/hooks/useSystemDate';
import { getAccounts } from '@/mocks/data/accounts';
import { loadAdmin } from '@/mocks/data/admin';
import {
  loadInsurance,
  saveInsurance,
  type MockContract,
  type MockInstallment,
} from '@/mocks/data/insurance';
import type {
  DailyWorkCounts,
  DailyWorkItem,
  DailyWorkOperation,
  DailyWorkRun,
  DailyWorkStage,
  IngestLog,
  ReconciliationMismatch,
  ReconciliationSummary,
} from '@/types/adminSystem';
import { addDays, addMonths } from '@/utils/date';

/**
 * 시스템 관리(11) 목업. 날짜를 옮기면 고객 계정들의 계약에 하루 처리를 실제로 적용해요.
 * (청구서 생성 → 자동이체 → 미납·실효·불성립 → 만기 → 장부 검증, 백엔드 docs/contract-payment.md 규칙)
 * 처음 상태로 되돌리려면 localStorage의 'dc_mock_*'를 지우고 새로고침하세요.
 *
 * 실패 화면 확인: 콘솔에서 localStorage.setItem('dc_mock_batch_fail', '2027-02-10') 후 날짜 이동
 * → 그 날 장부 불일치로 한 번 멈추고, 다시 시도하면 이어서 진행돼요.
 */
interface SystemStore {
  runs: (DailyWorkRun & { items: DailyWorkItem[] })[]; // 오래된 것부터
  reconciliations: (ReconciliationSummary & { mismatches: ReconciliationMismatch[] })[];
  ingest: IngestLog[];
}

const STORAGE_KEY = 'dc_mock_system';
const FAIL_KEY = 'dc_mock_batch_fail';
const STAGES: DailyWorkStage[] = ['BILLING', 'AUTO_DEBIT', 'LAPSE', 'MATURITY', 'RECONCILIATION'];
const STAGE_OF: Record<DailyWorkOperation, DailyWorkStage> = {
  BILL_ISSUE: 'BILLING',
  AUTO_DEBIT: 'AUTO_DEBIT',
  OVERDUE: 'LAPSE',
  LAPSE: 'LAPSE',
  VOID: 'LAPSE',
  MATURITY: 'MATURITY',
};
const CHECK_TYPES = [
  'MISSING_ENTRY',
  'MISSING_SOURCE',
  'CONTRACT_MISMATCH',
  'AMOUNT_MISMATCH',
  'DATE_MISMATCH',
  'STATUS_MISMATCH',
  'TYPE_MISMATCH',
] as const;

/** 목업 고객 계정에 없는 나머지 계약들이 낸 보험료 (처음 합계가 시안의 12,401,250원이 되게) */
const OTHER_PREMIUM_TOTAL = 11_739_850;
/** 시안의 "35/35 계약 일치" */
export const MOCK_CONTRACT_COUNT = 35;

type NewItem = Omit<DailyWorkItem, 'id' | 'runId' | 'outcome' | 'stage'>;

const countItems = (items: Pick<DailyWorkItem, 'step'>[]): DailyWorkCounts => {
  const count = (step: DailyWorkOperation) => items.filter((item) => item.step === step).length;
  return {
    billsIssued: count('BILL_ISSUE'),
    autoDebited: count('AUTO_DEBIT'),
    overdue: count('OVERDUE'),
    lapsed: count('LAPSE'),
    voided: count('VOID'),
    matured: count('MATURITY'),
  };
};

const buildRun = (
  store: SystemStore,
  date: string,
  newItems: NewItem[],
  reconciliationRunId: number,
  isFailed: boolean,
) => {
  const runId = (store.runs.at(-1)?.runId ?? 0) + 1;
  const items = newItems.map((item, index): DailyWorkItem => ({
    ...item,
    id: runId * 1000 + index,
    runId,
    stage: STAGE_OF[item.step],
    outcome: isFailed ? 'ROLLED_BACK' : 'COMMITTED',
  }));
  const now = new Date().toISOString();
  return {
    runId,
    date,
    status: isFailed ? ('FAILED' as const) : ('SUCCEEDED' as const),
    failedStage: isFailed ? ('RECONCILIATION' as const) : null,
    errorCode: isFailed ? 'RECONCILIATION_FAILED' : null,
    reconciliationRunId,
    counts: countItems(isFailed ? [] : items),
    steps: STAGES.map((stage) => ({
      stage,
      status: !isFailed
        ? ('SUCCEEDED' as const)
        : stage === 'RECONCILIATION'
          ? ('FAILED' as const)
          : ('ROLLED_BACK' as const),
      itemCount: items.filter((item) => item.stage === stage).length,
    })),
    startedAt: now,
    finishedAt: now,
    items,
  };
};

const customerStores = () =>
  getAccounts()
    .filter(({ role }) => role === 'CUSTOMER')
    .map(({ id }) => ({ customerId: id, store: loadInsurance(id) }));

type CustomerStores = ReturnType<typeof customerStores>;

const recordReconciliation = (
  store: SystemStore,
  date: string,
  trigger: ReconciliationSummary['trigger'],
  customers: CustomerStores,
  mismatches: ReconciliationMismatch[] = [],
) => {
  const premiumInTotal = customers
    .flatMap((customer) => customer.store.contracts)
    .flatMap(({ installments }) => installments)
    .filter(({ status }) => status === 'PAID')
    .reduce((sum, { amount }) => sum + amount, OTHER_PREMIUM_TOTAL);
  const claimOutTotal = loadAdmin()
    .payouts.filter(({ status }) => status === 'PAID')
    .reduce((sum, { amount }) => sum + amount, 0);
  const summary = {
    runId: (store.reconciliations.at(-1)?.runId ?? 0) + 1,
    throughDate: date,
    trigger,
    status: mismatches.length > 0 ? ('MISMATCH' as const) : ('BALANCED' as const),
    executedAt: new Date().toISOString(),
    premiumInTotal,
    claimOutTotal,
    balance: premiumInTotal - claimOutTotal,
    mismatchCount: mismatches.length,
    checks: CHECK_TYPES.map((type) => {
      const count = mismatches.filter((mismatch) => mismatch.type === type).length;
      return { type, passed: count === 0, count };
    }),
    mismatches,
  };
  store.reconciliations.push(summary);
  return summary;
};

const seed = (): SystemStore => {
  const store: SystemStore = {
    runs: [],
    reconciliations: [],
    ingest: [
      {
        api: 'PREMIUM',
        startedAt: '2026-10-27T02:41:00',
        callCount: 162,
        rowCount: 5352,
        status: 'SUCCESS',
      },
      {
        api: 'COVERAGE',
        startedAt: '2026-10-27T02:40:00',
        callCount: 1,
        rowCount: 20,
        status: 'SUCCESS',
      },
      {
        api: 'TERMS',
        startedAt: '2026-10-27T02:40:00',
        callCount: 1,
        rowCount: 8,
        status: 'SUCCESS',
      },
    ],
  };
  const customers = customerStores();
  for (let offset = -11; offset <= 0; offset += 1) {
    const date = addDays(MOCK_SYSTEM_DATE, offset);
    const { runId } = recordReconciliation(store, date, 'DAILY', customers);
    store.runs.push(buildRun(store, date, [], runId, false));
  }
  return store;
};

export const loadSystem = (): SystemStore => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as SystemStore;
  } catch {
    // 깨졌으면 처음 상태로 다시 채움
  }
  const store = seed();
  saveSystem(store);
  return store;
};

export const saveSystem = (store: SystemStore) => {
  // localStorage가 넘치지 않게 최근 2년치만 남김
  const trimmed = {
    ...store,
    runs: store.runs.slice(-730),
    reconciliations: store.reconciliations.slice(-730),
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
};

const isUnpaid = ({ status }: MockInstallment) => status === 'PENDING' || status === 'OVERDUE';

/** 유예 마감일 = 납입기일이 속한 달의 다다음 달 말일 */
const graceEndOf = (dueDate: string) => addDays(addMonths(`${dueDate.slice(0, 7)}-01`, 3), -1);

/** 계약 하나에 하루 처리를 적용 (contract를 직접 바꿈) */
const processContract = (contract: MockContract, customerId: number, date: string): NewItem[] => {
  const items: NewItem[] = [];
  const contractId = Number(contract.id.replace('C-', ''));
  const addItem = (
    step: DailyWorkOperation,
    bill: MockInstallment,
    fromStatus: string | null,
    toStatus: string,
    amount: number | null = null,
  ) =>
    items.push({
      step,
      contractId,
      customerId,
      billId: contractId * 1000 + bill.no,
      ledgerId: step === 'AUTO_DEBIT' ? contractId * 1000 + bill.no : null,
      amount,
      fromStatus,
      toStatus,
    });

  const oldestFirst = () => [...contract.installments].sort((a, b) => a.no - b.no);

  if (contract.status === 'ACTIVE') {
    const nextNo = Math.max(0, ...contract.installments.map(({ no }) => no)) + 1;
    const dueDate = addMonths(contract.contractDate, nextNo - 1);
    if (nextNo <= contract.totalInstallments && dueDate <= date) {
      const bill: MockInstallment = {
        no: nextNo,
        dueDate,
        amount: contract.monthlyPremium,
        status: 'PENDING',
        graceEndDate: graceEndOf(dueDate),
        paidDate: null,
        paymentMethod: null,
      };
      contract.installments.unshift(bill);
      addItem('BILL_ISSUE', bill, null, 'ISSUED', bill.amount);
    }
  }

  if (contract.status === 'ACTIVE' && contract.autoTransfer) {
    oldestFirst()
      .filter((bill) => isUnpaid(bill) && bill.dueDate <= date && (bill.graceEndDate ?? '') >= date)
      .forEach((bill) => {
        addItem(
          'AUTO_DEBIT',
          bill,
          bill.status === 'OVERDUE' ? 'OVERDUE' : 'ISSUED',
          'PAID',
          bill.amount,
        );
        Object.assign(bill, {
          status: 'PAID',
          graceEndDate: null,
          paidDate: date,
          paymentMethod: 'AUTO_TRANSFER',
        });
        if (bill.no === contract.totalInstallments) {
          contract.status = 'PAID_UP';
          contract.history.unshift({
            date,
            from: 'ACTIVE',
            to: 'PAID_UP',
            reason: '마지막 회차 납입',
          });
        }
      });
  }

  oldestFirst()
    .filter((bill) => bill.no > 1 && bill.status === 'PENDING' && bill.dueDate < date)
    .forEach((bill) => {
      bill.status = 'OVERDUE';
      addItem('OVERDUE', bill, 'ISSUED', 'OVERDUE');
    });

  const expired = oldestFirst().find((bill) => isUnpaid(bill) && (bill.graceEndDate ?? '9') < date);
  if (expired?.graceEndDate && contract.status === 'ACTIVE') {
    contract.status = 'LAPSED';
    contract.lapse = { installmentDueDate: expired.dueDate, graceEndDate: expired.graceEndDate };
    contract.history.unshift({
      date,
      from: 'ACTIVE',
      to: 'LAPSED',
      reason: `${expired.no}회차 유예기간 경과`,
    });
    addItem('LAPSE', expired, 'ACTIVE', 'LAPSED');
  } else if (expired && contract.status === 'APPLIED') {
    contract.status = 'NOT_ESTABLISHED';
    contract.history.unshift({
      date,
      from: 'APPLIED',
      to: 'NOT_ESTABLISHED',
      reason: '첫 보험료 미납',
    });
    addItem('VOID', expired, 'PENDING', 'VOID');
  }
  return items;
};

const processDay = (customers: CustomerStores, date: string) =>
  customers.flatMap(({ customerId, store }) =>
    store.contracts.flatMap((contract) => processContract(contract, customerId, date)),
  );

export type AdvanceResult =
  { isFailed: false } | { isFailed: true; failedDate: string; runId: number; batchRunId: number };

/** 하루씩 target까지 처리. 실패한 날은 되돌리고 그 전날에서 멈춤 */
export const advanceMockClock = (target: string): AdvanceResult => {
  const store = loadSystem();
  const customers = customerStores();
  const save = () => {
    customers.forEach(({ customerId, store: insurance }) => saveInsurance(customerId, insurance));
    saveSystem(store);
  };

  while (MOCK_SYSTEM_DATE < target) {
    const date = addDays(MOCK_SYSTEM_DATE, 1);

    if (localStorage.getItem(FAIL_KEY) === date) {
      localStorage.removeItem(FAIL_KEY);
      const rolledBack = structuredClone(customers);
      const items = processDay(rolledBack, date);
      const { runId } = recordReconciliation(store, date, 'DAILY', customers, [
        {
          id: 1,
          type: 'MISSING_ENTRY',
          sourceType: 'PREMIUM_BILL',
          sourceId: 98_005,
          ledgerId: null,
          expected: { contractId: 98, amount: 132_800, date, status: 'PAID' },
          actual: { contractId: null, amount: null, date: null, status: null },
        },
      ]);
      const run = buildRun(store, date, items, runId, true);
      store.runs.push(run);
      save();
      return { isFailed: true, failedDate: date, runId, batchRunId: run.runId };
    }

    const items = processDay(customers, date);
    const { runId } = recordReconciliation(store, date, 'DAILY', customers);
    store.runs.push(buildRun(store, date, items, runId, false));
    setMockSystemDate(date);
  }
  save();
  return { isFailed: false };
};

export const runMockReconciliation = () => {
  const store = loadSystem();
  const summary = recordReconciliation(store, MOCK_SYSTEM_DATE, 'MANUAL', customerStores());
  saveSystem(store);
  return summary;
};

/** from 다음 날부터 to까지 성공한 날의 처리 건수 합 */
export const sumMockCounts = (from: string, to: string) =>
  countItems(
    loadSystem()
      .runs.filter(({ status, date }) => status === 'SUCCEEDED' && date > from && date <= to)
      .flatMap(({ items }) => items),
  );
