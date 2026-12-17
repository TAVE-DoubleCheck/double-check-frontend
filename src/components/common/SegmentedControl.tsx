import { cn } from '@/utils/cn';

/** 회색 틀 안의 2~3칸 전환 버튼 (로그인 화면의 "로그인 / 회원가입") */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="tablist" className="bg-surface flex rounded-xl p-1">
      {options.map((option) => {
        const isSelected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={isSelected}
            onClick={() => onChange(option.value)}
            className={cn(
              'h-10 flex-1 rounded-[10px] text-sm font-semibold transition-colors',
              isSelected ? 'text-primary border-line border bg-white' : 'text-ink-sub',
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
