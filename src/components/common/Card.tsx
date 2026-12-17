import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/utils/cn';

/**
 * 흰 카드. 1px 테두리(#DCE3EE) + 옅은 그림자.
 * isSelected면 파란 테두리 (상품 카드, 계약 선택 카드)
 */
interface CardProps extends HTMLAttributes<HTMLDivElement> {
  isSelected?: boolean;
  padding?: 'none' | 'md' | 'lg';
}

const PADDING_CLASS = { none: '', md: 'p-5', lg: 'p-7' };

export function Card({
  isSelected = false,
  padding = 'lg',
  className,
  children,
  ...rest
}: CardProps) {
  return (
    <div
      className={cn(
        'shadow-card rounded-2xl border bg-white',
        isSelected ? 'border-primary border-[1.5px]' : 'border-line',
        rest.onClick && 'cursor-pointer',
        PADDING_CLASS[padding],
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  );
}

/** 카드 안 제목 줄 (예: "보험료 납부 내역", "계약 2건") */
export function CardTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-5 flex items-center justify-between gap-3">
      <h2 className="text-ink text-lg font-bold">{children}</h2>
      {action}
    </div>
  );
}
