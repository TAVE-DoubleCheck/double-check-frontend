import { cn } from '@/utils/cn';

/**
 * 밑줄 탭 (청구 심사의 "청구 목록 / 사망 청구 접수 / 심사 상세", 지급의 "지급 대기 1건 / 지급 완료 2건")
 */
export interface TabItem<T extends string> {
  value: T;
  label: string;
}

export function Tabs<T extends string>({
  items,
  value,
  onChange,
  className,
}: {
  items: TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div role="tablist" className={cn('border-line mb-6 flex gap-6 border-b', className)}>
      {items.map((item) => {
        const isSelected = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={isSelected}
            onClick={() => onChange(item.value)}
            className={cn(
              '-mb-px border-b-2 px-1 pb-3 text-sm transition-colors',
              isSelected
                ? 'border-primary text-primary font-semibold'
                : 'text-ink-sub hover:text-ink border-transparent',
            )}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
