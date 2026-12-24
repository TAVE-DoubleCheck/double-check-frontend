import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

/** 회색 태그 (상품 카드의 "1종 · 일반 · 표준형 · 종신") */
export function Tag({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'bg-surface text-ink-sub inline-flex h-6 items-center rounded-md px-2 text-xs',
        className,
      )}
    >
      {children}
    </span>
  );
}
