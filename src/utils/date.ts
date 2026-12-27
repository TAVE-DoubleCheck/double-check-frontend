/** "YYYY-MM-DD" 문자열끼리 계산하는 함수 모음 (시간대 영향을 안 받게 UTC로 계산) */
const DAY = 86_400_000;

const toIso = (time: number) => new Date(time).toISOString().slice(0, 10);

export const addDays = (iso: string, days: number) => toIso(Date.parse(iso) + days * DAY);

/** 1월 31일 + 1개월 = 2월 말일 */
export const addMonths = (iso: string, months: number) => {
  const [year, month, day] = iso.split('-').map(Number);
  const lastDay = new Date(Date.UTC(year, month + months, 0)).getUTCDate();
  return toIso(Date.UTC(year, month - 1 + months, Math.min(day, lastDay)));
};

export const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(to) - Date.parse(from)) / DAY);

/** 서버 시각(UTC) → 내 시간대의 "YYYY-MM-DD" */
export const toLocalDate = (instant: string) => new Date(instant).toLocaleDateString('sv-SE');
