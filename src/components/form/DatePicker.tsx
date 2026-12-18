import { useCallback, useId, useRef, useState, type ReactNode } from 'react';
import { Button } from '@/components/common/Button';
import { fieldBoxClass } from '@/components/form/fieldBoxClass';
import { FormField } from '@/components/form/FormField';
import {
  CalendarIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from '@/components/icons';
import { useClickOutside } from '@/hooks/useClickOutside';
import { cn } from '@/utils/cn';

/**
 * 날짜 선택 (Picker/Date)
 * 시안: 입력칸 아래로 펼쳐지는 달력. 선택일 파란 원, 호버 회색, 다른 달 흐리게,
 *       시스템 날짜 이후는 선택 불가(maxDate), 아래에 "닫기 / 선택 완료".
 * 값은 "YYYY-MM-DD" 문자열로 주고받아요.
 */
interface DatePickerProps {
  value: string | null;
  onChange: (value: string) => void;
  label?: ReactNode;
  placeholder?: string;
  helperText?: ReactNode;
  errorMessage?: ReactNode;
  /** 이 날짜 이후는 선택 불가 (보통 시스템 날짜) */
  maxDate?: string;
  minDate?: string;
  disabled?: boolean;
  className?: string;
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

const pad = (n: number) => String(n).padStart(2, '0');
const toKey = (year: number, month: number, day: number) => `${year}-${pad(month + 1)}-${pad(day)}`;
const parseKey = (key: string) => {
  const [year, month] = key.split('-').map(Number);
  return { year, month: month - 1 };
};

/** 달력에 그릴 6주(42칸). 앞뒤 달 날짜도 흐리게 채움 */
const buildMonthCells = (year: number, month: number) => {
  const firstWeekday = new Date(year, month, 1).getDay();
  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(year, month, index - firstWeekday + 1);
    return {
      key: toKey(date.getFullYear(), date.getMonth(), date.getDate()),
      day: date.getDate(),
      isCurrentMonth: date.getMonth() === month,
    };
  });
};

export function DatePicker({
  value,
  onChange,
  label,
  placeholder = 'YYYY-MM-DD',
  helperText,
  errorMessage,
  maxDate,
  minDate,
  disabled = false,
  className,
}: DatePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isYearView, setIsYearView] = useState(false);
  const [draft, setDraft] = useState<string | null>(value);
  const [view, setView] = useState(() => parseKey(value ?? maxDate ?? todayKey()));
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonId = useId();

  const close = useCallback(() => {
    setIsOpen(false);
    setIsYearView(false);
  }, []);
  useClickOutside(containerRef, isOpen, close);

  const handleOpen = () => {
    if (isOpen) return close();
    setDraft(value);
    setView(parseKey(value ?? maxDate ?? todayKey()));
    setIsOpen(true);
  };

  const moveMonth = (diff: number) =>
    setView(({ year, month }) => {
      const date = new Date(year, month + diff, 1);
      return { year: date.getFullYear(), month: date.getMonth() };
    });

  const isOutOfRange = (key: string) =>
    (!!maxDate && key > maxDate) || (!!minDate && key < minDate);

  const handleConfirm = () => {
    if (draft) onChange(draft);
    close();
  };

  const maxYear = maxDate ? parseKey(maxDate).year : new Date().getFullYear() + 10;
  const years = Array.from({ length: 100 }, (_, index) => maxYear - index);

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
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          onClick={handleOpen}
          className={cn(
            fieldBoxClass({ isInvalid: !!errorMessage, isFocused: isOpen, isReadOnly: disabled }),
            'justify-between text-left',
          )}
        >
          <span className={value ? 'text-ink' : 'text-ink-muted'}>{value ?? placeholder}</span>
          <CalendarIcon className="text-ink-sub" />
        </button>

        {isOpen && (
          <div
            role="dialog"
            aria-label="날짜 선택"
            className="border-line shadow-pop absolute top-full left-0 z-20 mt-2 w-[344px] rounded-2xl border bg-white p-5"
          >
            <div className="mb-3 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setIsYearView((prev) => !prev)}
                className="text-ink flex items-center gap-1 text-sm font-medium"
              >
                {view.year}년 {view.month + 1}월
                <ChevronDownIcon
                  size={16}
                  className={cn('transition-transform', isYearView && 'rotate-180')}
                />
              </button>
              {!isYearView && (
                <div className="flex gap-1">
                  <IconButton label="이전 달" onClick={() => moveMonth(-1)}>
                    <ChevronLeftIcon />
                  </IconButton>
                  <IconButton label="다음 달" onClick={() => moveMonth(1)}>
                    <ChevronRightIcon />
                  </IconButton>
                </div>
              )}
            </div>

            {isYearView ? (
              <YearMonthGrid
                years={years}
                view={view}
                onSelect={(year, month) => {
                  setView({ year, month });
                  setIsYearView(false);
                }}
              />
            ) : (
              <div className="grid grid-cols-7 gap-y-1 text-center text-[13px]">
                {WEEKDAYS.map((weekday) => (
                  <span key={weekday} className="text-ink-sub flex h-9 items-center justify-center">
                    {weekday}
                  </span>
                ))}
                {buildMonthCells(view.year, view.month).map((cell) => {
                  const isSelected = cell.key === draft;
                  const isDisabled = isOutOfRange(cell.key);
                  return (
                    <button
                      key={cell.key}
                      type="button"
                      disabled={isDisabled}
                      onClick={() => setDraft(cell.key)}
                      aria-pressed={isSelected}
                      className={cn(
                        'mx-auto flex size-10 items-center justify-center rounded-full',
                        isSelected
                          ? 'bg-primary font-semibold text-white'
                          : cell.isCurrentMonth
                            ? 'text-ink hover:bg-surface'
                            : 'text-ink-muted hover:bg-surface',
                        isDisabled && 'cursor-not-allowed opacity-30 hover:bg-transparent',
                      )}
                    >
                      {cell.day}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="border-line mt-4 flex justify-end gap-2 border-t pt-4">
              <Button variant="ghost" size="sm" onClick={close}>
                닫기
              </Button>
              <Button size="sm" onClick={handleConfirm} disabled={!draft}>
                선택 완료
              </Button>
            </div>
          </div>
        )}
      </div>
    </FormField>
  );
}

function IconButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="text-ink hover:bg-surface flex size-8 items-center justify-center rounded-lg"
    >
      {children}
    </button>
  );
}

/** 연·월 빠르게 고르기 (생년월일처럼 먼 날짜용) */
function YearMonthGrid({
  years,
  view,
  onSelect,
}: {
  years: number[];
  view: { year: number; month: number };
  onSelect: (year: number, month: number) => void;
}) {
  const [year, setYear] = useState(view.year);
  return (
    <div className="flex gap-3">
      <ul className="h-[264px] w-24 overflow-auto pr-1">
        {years.map((candidate) => (
          <li key={candidate}>
            <button
              type="button"
              ref={(element) => {
                if (candidate === view.year) element?.scrollIntoView({ block: 'center' });
              }}
              onClick={() => setYear(candidate)}
              className={cn(
                'h-9 w-full rounded-lg text-sm',
                candidate === year
                  ? 'bg-primary-light text-primary font-semibold'
                  : 'text-ink hover:bg-surface',
              )}
            >
              {candidate}년
            </button>
          </li>
        ))}
      </ul>
      <div className="grid flex-1 grid-cols-3 gap-1">
        {Array.from({ length: 12 }, (_, month) => (
          <button
            key={month}
            type="button"
            onClick={() => onSelect(year, month)}
            className={cn(
              'h-10 rounded-lg text-sm',
              year === view.year && month === view.month
                ? 'bg-primary text-white'
                : 'text-ink hover:bg-surface',
            )}
          >
            {month + 1}월
          </button>
        ))}
      </div>
    </div>
  );
}

function todayKey() {
  const today = new Date();
  return toKey(today.getFullYear(), today.getMonth(), today.getDate());
}
