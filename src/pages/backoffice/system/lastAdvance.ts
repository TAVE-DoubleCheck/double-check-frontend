import type { ClockAdvanceResponse } from '@/types/adminSystem';

/**
 * "마지막 이동 결과"를 이 브라우저에 남겨 둠.
 * 백엔드는 이동 응답으로만 합계를 주고 다시 조회하는 API가 없어서, 화면을 나갔다 와도 보이게 저장해요.
 */
const STORAGE_KEY = 'dc_last_clock_advance';

export const loadLastAdvance = (): ClockAdvanceResponse | null => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as ClockAdvanceResponse | null;
  } catch {
    return null;
  }
};

export const saveLastAdvance = (result: ClockAdvanceResponse) =>
  localStorage.setItem(STORAGE_KEY, JSON.stringify(result));
