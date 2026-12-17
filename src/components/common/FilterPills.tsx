import { cn } from '@/utils/cn';

/**
 * 필터 알약 (컴포넌트 시트 "전체" 2종)
 * 예: 전체 8 / 가입 가능 4, 전체 4 / 접수 1 / 심사중 2
 */
export interface FilterOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

interface FilterPillsProps<T extends string> {
  options: FilterOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

export function FilterPills<T extends string>({
  options,
  value,
  onChange,
  className,
}: FilterPillsProps<T>) {
  return (
    <div role="radiogroup" className={cn('flex flex-wrap gap-2', className)}>
      {options.map((option) => {
        const isSelected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={isSelected}
            onClick={() => onChange(option.value)}
            className={cn(
              'h-9 rounded-full px-4 text-sm font-semibold transition-colors',
              isSelected
                ? 'bg-primary text-white'
                : 'border-line text-ink hover:bg-surface border bg-white',
            )}
          >
            {option.label}
            {option.count !== undefined && ` ${option.count}`}
          </button>
        );
      })}
    </div>
  );
}
