import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

/** 페이지 제목 + 설명 (예: "청구 심사" / "접수된 청구를 확인하고 심사를 진행하세요.") */
export function PageHeader({
  title,
  description,
  badge,
  action,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  badge?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('mb-6 flex items-end justify-between gap-4', className)}>
      <div>
        <div className="flex items-center gap-3">
          <h1 className="text-ink text-[28px] leading-tight font-bold">{title}</h1>
          {badge}
        </div>
        {description && <p className="text-ink-sub mt-2 text-[15px]">{description}</p>}
      </div>
      {action}
    </div>
  );
}
