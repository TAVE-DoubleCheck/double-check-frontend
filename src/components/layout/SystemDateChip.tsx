import { ClockIcon } from '@/components/icons';
import { useSystemDate } from '@/hooks/useSystemDate';

/** 상단바의 "시스템 날짜 2027-02-03" */
export function SystemDateChip() {
  const systemDate = useSystemDate();
  return (
    <div className="bg-surface text-ink-sub flex h-10 items-center gap-2 rounded-full px-4 text-[13px]">
      <ClockIcon size={16} />
      시스템 날짜 {systemDate}
    </div>
  );
}
