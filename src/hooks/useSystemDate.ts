/**
 * 시스템 날짜 (데모용 시계). 상단바와 달력의 "선택 가능한 마지막 날"에 씀.
 * TODO(백엔드 연결): 시스템 시계 API가 나오면 React Query로 불러오고,
 *       ⑦ 시스템 관리에서 날짜를 옮기면 queryKey ['systemDate']를 무효화하세요.
 */
export const MOCK_SYSTEM_DATE = '2027-02-03';

export function useSystemDate() {
  return MOCK_SYSTEM_DATE;
}
