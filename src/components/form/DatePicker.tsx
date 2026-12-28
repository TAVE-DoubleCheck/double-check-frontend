import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { Button } from '@/components/common/Button';
import { fieldBoxClass } from '@/components/form/fieldBoxClass';
import { FormField } from '@/components/form/FormField';
import {
  CalendarIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from '@/components/icons';
import { useClickOutside } from '@/hooks/useClickOutside';
import { cn } from '@/utils/cn';

/**
 * 날짜 선택 (Picker/Date)
 * 시안: 입력칸 아래로 펼쳐지는 달력. 선택일 파란 원, 호버 회색, 다른 달 흐리게,
 *       연·월 선택, 날짜 범위 제한, "닫기 / 선택 완료".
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
  calendarIcon?: ReactNode;
  triggerClassName?: string;
  valueSuffix?: string;
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

const pad = (n: number) => String(n).padStart(2, '0');
const toKey = (year: number, month: number, day: number) => `${year}-${pad(month + 1)}-${pad(day)}`;
const parseKey = (key: string) => {
  const [year, month] = key.split('-').map(Number);
  return { year, month: month - 1 };
};

/** 해당 월을 표시하는 데 필요한 주만 그린다. 첫 주와 마지막 주의 빈칸은 앞뒤 달로 채운다. */
const buildMonthCells = (year: number, month: number) => {
  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cellCount = Math.ceil((firstWeekday + daysInMonth) / 7) * 7;
  return Array.from({ length: cellCount }, (_, index) => {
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
  calendarIcon,
  triggerClassName,
  valueSuffix,
}: DatePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState<string | null>(value);
  const [view, setView] = useState(() => parseKey(value ?? maxDate ?? todayKey()));
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonId = useId();

  const close = useCallback(() => {
    setIsOpen(false);
  }, []);
  useClickOutside(containerRef, isOpen, close);

  const handleOpen = () => {
    if (isOpen) return close();
    setDraft(value && !isOutOfRange(value) ? value : null);
    const initialDate = value ?? maxDate ?? todayKey();
    const lowerBoundedDate = minDate && initialDate < minDate ? minDate : initialDate;
    setView(parseKey(maxDate && lowerBoundedDate > maxDate ? maxDate : lowerBoundedDate));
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
    if (!draft || isOutOfRange(draft)) return;
    onChange(draft);
    close();
  };

  const today = maxDate ?? todayKey();
  const maxView = maxDate
    ? parseKey(maxDate)
    : { year: Math.max(parseKey(today).year + 10, view.year), month: 11 };
  const minView = minDate
    ? parseKey(minDate)
    : { year: Math.min(maxView.year - 99, value ? parseKey(value).year : maxView.year), month: 0 };
  const years = Array.from(
    { length: Math.max(1, maxView.year - minView.year + 1) },
    (_, index) => maxView.year - index,
  );
  const monthIndex = (date: { year: number; month: number }) => date.year * 12 + date.month;
  const isMonthOutOfRange = (year: number, month: number) => {
    const index = monthIndex({ year, month });
    return index < monthIndex(minView) || index > monthIndex(maxView);
  };
  const changeYear = (year: number) => {
    const earliest = year === minView.year ? minView.month : 0;
    const latest = year === maxView.year ? maxView.month : 11;
    setView({ year, month: Math.min(latest, Math.max(earliest, view.month)) });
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
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          onClick={handleOpen}
          className={cn(
            fieldBoxClass({ isInvalid: !!errorMessage, isFocused: isOpen, isReadOnly: disabled }),
            'justify-between text-left',
            triggerClassName,
          )}
        >
          <span className={value ? 'text-ink' : 'text-ink-muted'}>
            {value ?? placeholder}
            {value && valueSuffix && <span className="text-sm"> · {valueSuffix}</span>}
          </span>
          {calendarIcon ?? <CalendarIcon className="text-ink-sub" />}
        </button>

        {isOpen && (
          <div
            role="dialog"
            aria-label="날짜 선택"
            className="border-line shadow-pop absolute top-full left-0 z-20 mt-2 flex w-[344px] max-w-[calc(100vw-5rem)] flex-col gap-4 rounded-2xl border bg-white p-3 min-[480px]:p-5"
          >
            <div className="flex items-center justify-between gap-1">
              <div className="flex min-w-0 items-center gap-1 sm:gap-2">
                <CalendarSelect
                  label="연도"
                  value={view.year}
                  onChange={changeYear}
                  options={years.map((year) => ({ value: year, label: `${year}년` }))}
                />
                <CalendarSelect
                  label="월"
                  value={view.month}
                  onChange={(month) => setView({ ...view, month })}
                  options={Array.from({ length: 12 }, (_, month) => ({
                    value: month,
                    label: `${month + 1}월`,
                    disabled: isMonthOutOfRange(view.year, month),
                  }))}
                />
              </div>
              <div className="flex shrink-0 gap-1 sm:gap-2">
                <IconButton
                  label="이전 달"
                  disabled={isMonthOutOfRange(view.year, view.month - 1)}
                  onClick={() => moveMonth(-1)}
                >
                  <ChevronLeftIcon size={20} />
                </IconButton>
                <IconButton
                  label="다음 달"
                  disabled={isMonthOutOfRange(view.year, view.month + 1)}
                  onClick={() => moveMonth(1)}
                >
                  <ChevronRightIcon size={20} />
                </IconButton>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center text-sm">
              {WEEKDAYS.map((weekday) => (
                <span
                  key={weekday}
                  className="text-ink-sub flex h-7 items-center justify-center text-xs font-medium"
                >
                  {weekday}
                </span>
              ))}
              {buildMonthCells(view.year, view.month).map((cell) => {
                const isSelected = cell.isCurrentMonth && cell.key === draft;
                const isDisabled = !cell.isCurrentMonth || isOutOfRange(cell.key);
                return (
                  <button
                    key={cell.key}
                    type="button"
                    disabled={isDisabled}
                    onClick={() => setDraft(cell.key)}
                    aria-pressed={isSelected}
                    aria-label={cell.key}
                    className={cn(
                      'mx-auto flex aspect-square w-full max-w-10 items-center justify-center rounded-full font-medium',
                      isSelected
                        ? 'bg-primary font-semibold text-white'
                        : cell.isCurrentMonth
                          ? 'text-ink hover:bg-surface'
                          : 'text-ink-muted font-normal opacity-50',
                      isDisabled && 'cursor-not-allowed hover:bg-transparent',
                      isDisabled && cell.isCurrentMonth && 'opacity-30',
                    )}
                  >
                    {cell.day}
                  </button>
                );
              })}
            </div>

            <div className="border-line flex items-center justify-end border-t pt-4">
              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-9! rounded-[10px]! px-4! text-sm!"
                  onClick={close}
                >
                  닫기
                </Button>
                <Button
                  size="sm"
                  className="h-9! rounded-[10px]! px-4! text-sm!"
                  onClick={handleConfirm}
                  disabled={!draft || isOutOfRange(draft)}
                >
                  선택 완료
                </Button>
              </div>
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
  disabled,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="text-ink hover:bg-surface flex size-8 items-center justify-center rounded-lg disabled:cursor-not-allowed disabled:opacity-30"
    >
      {children}
    </button>
  );
}

/** 달력용 소형 선택 목록. 브라우저 기본 메뉴 대신 공통 디자인 토큰 사용. */
function CalendarSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: number;
  options: { value: number; label: string; disabled?: boolean }[];
  onChange: (value: number) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeValue, setActiveValue] = useState(value);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();
  const close = useCallback(() => setIsOpen(false), []);
  useClickOutside(containerRef, isOpen, close);

  const optionId = (optionValue: number) => `${listId}-${optionValue}`;
  const enabledOptions = options.filter((option) => !option.disabled);
  const selected = options.find((option) => option.value === value);

  useEffect(() => {
    if (isOpen) listRef.current?.focus({ preventScroll: true });
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const list = listRef.current;
    const active = document.getElementById(`${listId}-${activeValue}`);
    if (!list || !active) return;
    const listBounds = list.getBoundingClientRect();
    const optionBounds = active.getBoundingClientRect();
    if (optionBounds.top < listBounds.top) list.scrollTop += optionBounds.top - listBounds.top;
    else if (optionBounds.bottom > listBounds.bottom) {
      list.scrollTop += optionBounds.bottom - listBounds.bottom;
    }
  }, [activeValue, isOpen, listId]);

  const select = (optionValue: number) => {
    if (!enabledOptions.some((option) => option.value === optionValue)) return;
    onChange(optionValue);
    close();
    triggerRef.current?.focus({ preventScroll: true });
  };

  const open = () => {
    if (enabledOptions.length === 0) return;
    setActiveValue(
      enabledOptions.some((option) => option.value === value) ? value : enabledOptions[0].value,
    );
    setIsOpen(true);
  };

  const handleListKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
    const index = enabledOptions.findIndex((option) => option.value === activeValue);
    const last = enabledOptions.length - 1;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close();
      triggerRef.current?.focus({ preventScroll: true });
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      select(activeValue);
      return;
    }
    const nextIndex =
      event.key === 'ArrowDown'
        ? Math.min(index + 1, last)
        : event.key === 'ArrowUp'
          ? Math.max(0, index - 1)
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? last
              : undefined;
    if (nextIndex === undefined) return;
    event.preventDefault();
    if (enabledOptions[nextIndex]) setActiveValue(enabledOptions[nextIndex].value);
  };

  return (
    <div
      ref={containerRef}
      className="relative min-w-0"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) close();
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-label={`${label}: ${selected?.label ?? ''}`}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={isOpen ? listId : undefined}
        onClick={() => (isOpen ? close() : open())}
        onKeyDown={(event) => {
          if (!isOpen && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
            event.preventDefault();
            open();
          }
        }}
        className={cn(
          'text-ink flex h-9 items-center gap-1 rounded-[10px] border bg-white px-2 text-sm font-medium whitespace-nowrap outline-none sm:gap-1.5 sm:pr-2.5 sm:pl-3',
          isOpen ? 'border-primary' : 'border-line focus-visible:border-primary',
        )}
      >
        {selected?.label}
        <ChevronDownIcon
          size={16}
          className={cn('text-ink-sub shrink-0 transition-transform', isOpen && 'rotate-180')}
        />
      </button>
      {isOpen && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label={label}
          aria-activedescendant={optionId(activeValue)}
          tabIndex={0}
          onKeyDown={handleListKeyDown}
          className="border-line shadow-pop absolute top-full left-0 z-30 mt-1 max-h-56 w-max min-w-full overflow-y-auto overscroll-contain rounded-xl border bg-white p-1.5 outline-none"
        >
          {options.map((option) => (
            <li
              key={option.value}
              id={optionId(option.value)}
              role="option"
              aria-selected={option.value === value}
              aria-disabled={option.disabled || undefined}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => select(option.value)}
              className={cn(
                'flex h-8 min-w-[76px] items-center justify-between gap-2 rounded-lg px-2 text-sm font-normal whitespace-nowrap',
                option.disabled
                  ? 'text-ink-muted cursor-not-allowed opacity-50'
                  : option.value === value
                    ? 'bg-primary-light text-primary cursor-pointer'
                    : 'text-ink hover:bg-surface cursor-pointer',
                !option.disabled &&
                  option.value === activeValue &&
                  option.value !== value &&
                  'bg-surface',
              )}
            >
              {option.label}
              {option.value === value && <CheckIcon size={14} className="text-primary shrink-0" />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function todayKey() {
  const today = new Date();
  return toKey(today.getFullYear(), today.getMonth(), today.getDate());
}
