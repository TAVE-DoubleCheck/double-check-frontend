import { useQuery } from '@tanstack/react-query';
import { clockApi } from '@/api/adminSystem';
import { useAuth } from '@/auth/useAuth';
import { IS_MOCK_ENABLED } from '@/mocks/config';

/**
 * 시스템 날짜 (데모용 시계). 상단바와 달력의 "선택 가능한 마지막 날"에 씀.
 * 직원은 시계 API에서 불러오고, ⑦ 시스템 관리에서 날짜를 옮기면 같이 바뀌어요.
 * TODO(백엔드 확인): 시계 조회는 직원만 가능(고객 403) → 고객·비로그인 화면은 아직 고정값
 */
const MOCK_DATE_KEY = 'dc_mock_clock';

/** 목업 시계. let이라 날짜를 옮기면 이 값을 import한 목업 핸들러에도 바로 반영돼요. */
export let MOCK_SYSTEM_DATE =
  (IS_MOCK_ENABLED && localStorage.getItem(MOCK_DATE_KEY)) || '2027-02-03';

/** 목업 전용. 처음 날짜로 되돌리려면 localStorage의 'dc_mock_*'를 지우고 새로고침하세요. */
export const setMockSystemDate = (date: string) => {
  MOCK_SYSTEM_DATE = date;
  localStorage.setItem(MOCK_DATE_KEY, date);
};

export const systemClockKey = ['systemDate'] as const;

/** 직원용 시계 조회 (고객이면 부르지 않음) */
export function useSystemClock() {
  const { user } = useAuth();
  return useQuery({
    queryKey: systemClockKey,
    queryFn: clockApi.getClock,
    enabled: user?.role === 'STAFF',
  });
}

export function useSystemDate() {
  const { data } = useSystemClock();
  return data?.businessDate ?? MOCK_SYSTEM_DATE;
}
