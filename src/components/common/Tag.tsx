import type { ReactNode } from 'react';

/** 회색 태그 (상품 카드의 "1종 · 일반 · 표준형 · 종신") */
export function Tag({ children }: { children: ReactNode }) {
  return (
    <span className="bg-surface text-ink-sub inline-flex h-6 items-center rounded-md px-2 text-xs">
      {children}
    </span>
  );
}
