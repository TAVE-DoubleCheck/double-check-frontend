import { ClockIcon } from '@/components/icons';
import { useKnownSystemDate, useSystemClock } from '@/hooks/useSystemDate';

/** 상단바의 "시스템 날짜 2027-02-03". 실제 서버에서는 고객이 날짜를 조회할 수 없어 직원에게만 보여요. */
export function SystemDateChip() {
  const knownDate = useKnownSystemDate();
  const { data, isEnabled } = useSystemClock();
  // 직원은 서버 날짜를 받기 전에 목업 기본 날짜가 잠깐 보이지 않게 함
  const systemDate = isEnabled ? (data?.businessDate ?? '-') : knownDate;
  if (!systemDate) return null;
  return (
    <div className="bg-surface text-ink-sub flex h-10 items-center gap-2 rounded-full px-4 text-[13px]">
      <ClockIcon size={16} />
      시스템 날짜 {systemDate}
    </div>
  );
}
