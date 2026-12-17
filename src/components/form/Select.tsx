import { useCallback, useId, useRef, useState, type ReactNode } from 'react';
import { fieldBoxClass } from '@/components/form/fieldBoxClass';
import { FormField } from '@/components/form/FormField';
import { CheckIcon, ChevronDownIcon } from '@/components/icons';
import { useClickOutside } from '@/hooks/useClickOutside';
import { cn } from '@/utils/cn';

/**
 * 선택 목록 (Picker/Select)
 * 시안: 입력칸과 같은 폭, 선택 항목은 연한 파랑 + 체크, 펼치면 꺾쇠가 위로, 입력칸 테두리 파랑
 */
export interface SelectOption<T extends string | number> {
  value: T;
  label: string;
  disabled?: boolean;
}

interface SelectProps<T extends string | number> {
  options: SelectOption<T>[];
  value: T | null;
  onChange: (value: T) => void;
  label?: ReactNode;
  placeholder?: string;
  helperText?: ReactNode;
  errorMessage?: ReactNode;
  disabled?: boolean;
  className?: string;
}

export function Select<T extends string | number>({
  options,
  value,
  onChange,
  label,
  placeholder = '선택하세요',
  helperText,
  errorMessage,
  disabled = false,
  className,
}: SelectProps<T>) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonId = useId();
  const listId = useId();
  const close = useCallback(() => setIsOpen(false), []);
  useClickOutside(containerRef, isOpen, close);

  const selected = options.find((option) => option.value === value);

  const handleOptionClick = (option: SelectOption<T>) => {
    if (option.disabled) return;
    onChange(option.value);
    setIsOpen(false);
  };

  return (
    <FormField
      label={label}
      htmlFor={buttonId}
      helperText={helperText}
      errorMessage={errorMessage}
      className={className}
    >
      <div ref={containerRef} className="relative">
        <button
          id={buttonId}
          type="button"
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-controls={listId}
          onClick={() => setIsOpen((prev) => !prev)}
          className={cn(
            fieldBoxClass({ isInvalid: !!errorMessage, isFocused: isOpen, isReadOnly: disabled }),
            'justify-between text-left disabled:cursor-not-allowed',
          )}
        >
          <span className={cn('truncate', selected ? 'text-ink' : 'text-ink-muted')}>
            {selected?.label ?? placeholder}
          </span>
          <ChevronDownIcon
            className={cn('text-ink-sub shrink-0 transition-transform', isOpen && 'rotate-180')}
          />
        </button>

        {isOpen && (
          <ul
            id={listId}
            role="listbox"
            className="border-line shadow-pop absolute top-full z-20 mt-2 max-h-72 w-full overflow-auto rounded-xl border bg-white p-2"
          >
            {options.map((option) => {
              const isSelected = option.value === value;
              return (
                <li
                  key={option.value}
                  role="option"
                  aria-selected={isSelected}
                  aria-disabled={option.disabled || undefined}
                  onClick={() => handleOptionClick(option)}
                  className={cn(
                    'flex h-11 cursor-pointer items-center justify-between rounded-lg px-3 text-sm',
                    isSelected ? 'bg-primary-light text-primary' : 'text-ink hover:bg-surface',
                    option.disabled && 'text-ink-muted cursor-not-allowed hover:bg-transparent',
                  )}
                >
                  {option.label}
                  {isSelected && <CheckIcon size={16} />}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </FormField>
  );
}
