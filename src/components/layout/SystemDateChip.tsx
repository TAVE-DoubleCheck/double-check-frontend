import { ClockIcon } from '@/components/icons';
import { useSystemClock, useSystemDate } from '@/hooks/useSystemDate';

/** 상단바의 "시스템 날짜 2027-02-03" */
export function SystemDateChip() {
  const systemDate = useSystemDate();
  // 직원은 서버 날짜를 받기 전에 임시 날짜를 보여 주지 않음
  const { data, isEnabled } = useSystemClock();
  return (
    <div className="bg-surface text-ink-sub flex h-10 items-center gap-2 rounded-full px-4 text-[13px]">
      <ClockIcon size={16} />
      시스템 날짜 {isEnabled && !data ? '-' : systemDate}
    </div>
  );
}
