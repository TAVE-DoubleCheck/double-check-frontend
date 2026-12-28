import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

/** 라벨 + 숫자 칸 ("받은 보험료 합 12,401,250원", "청구서 생성 105") */
export function StatTile({
  label,
  children,
  size = 'md',
}: {
  label: string;
  children: ReactNode;
  size?: 'md' | 'lg';
}) {
  return (
    <div
      className={cn(
        'border-line rounded-xl border bg-white',
        size === 'lg' ? 'px-[18px] py-5' : 'px-3.5 py-3',
      )}
    >
      <p className={cn('text-ink-sub', size === 'lg' ? 'text-[13px]' : 'text-xs')}>{label}</p>
      <p
        className={cn(
          'text-ink font-bold',
          size === 'lg' ? 'mt-2 text-[22px] leading-7' : 'mt-1.5',
        )}
      >
        {children}
      </p>
    </div>
  );
}
