/** 33070 → "33,070원" */
export const formatWon = (amount: number) => `${amount.toLocaleString('ko-KR')}원`;

/** "2026-11-19" → "2026.11.19" */
export const formatDate = (iso: string) => iso.slice(0, 10).replace(/-/g, '.');

/** 50000000 → "5,000만 원" (만 원 단위로 떨어지지 않으면 원 단위) */
export const formatManWon = (amount: number) =>
  amount % 10_000 === 0 ? `${(amount / 10_000).toLocaleString('ko-KR')}만 원` : formatWon(amount);

/** 서버 시각 → 내 시간대의 "10-27 02:41" */
export const formatDateTime = (iso: string) => {
  const date = new Date(iso);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
};
