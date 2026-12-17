import type { ReactNode } from 'react';
import { FormField } from '@/components/form/FormField';
import { cn } from '@/utils/cn';

/** 동그라미 라디오 (회원가입 성별 "남 / 여") */
export function RadioGroup<T extends string>({
  name,
  label,
  options,
  value,
  onChange,
  errorMessage,
}: {
  name: string;
  label?: ReactNode;
  options: { value: T; label: string }[];
  value: T | null;
  onChange: (value: T) => void;
  errorMessage?: ReactNode;
}) {
  return (
    <FormField label={label} errorMessage={errorMessage}>
      <div role="radiogroup" className="flex h-12 items-center gap-6">
        {options.map((option) => {
          const isSelected = option.value === value;
          return (
            <label key={option.value} className="text-ink flex cursor-pointer items-center gap-2">
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={isSelected}
                onChange={() => onChange(option.value)}
                className="sr-only"
              />
              <span
                className={cn(
                  'flex size-5 items-center justify-center rounded-full border-[1.5px]',
                  isSelected ? 'border-primary bg-primary' : 'border-line bg-white',
                )}
              >
                {isSelected && <span className="size-2 rounded-full bg-white" />}
              </span>
              {option.label}
            </label>
          );
        })}
      </div>
    </FormField>
  );
}
