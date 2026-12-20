import { cn } from '@/utils/cn';

/** 켜기·끄기 스위치 (내 계약의 "자동이체 켜짐") */
export function Toggle({
  checked,
  onChange,
  label,
  disabled = false,
  showStateText = true,
  hideLabel = false,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  disabled?: boolean;
  /** 오른쪽에 "켜짐 / 꺼짐" 표시 */
  showStateText?: boolean;
  /** label을 화면에서는 숨기고 스크린리더에만 읽힘 (마이페이지 알림 설정처럼 옆에 이름이 따로 있을 때) */
  hideLabel?: boolean;
}) {
  return (
    <label className={cn('inline-flex items-center gap-3', disabled && 'opacity-40')}>
      {label && !hideLabel && <span className="text-ink-sub text-sm">{label}</span>}
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative h-6 w-11 rounded-full transition-colors disabled:cursor-not-allowed',
          checked ? 'bg-primary' : 'bg-line',
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform',
            checked && 'translate-x-5',
          )}
        />
      </button>
      {showStateText && (
        <span className={cn('text-sm font-semibold', checked ? 'text-primary' : 'text-ink-muted')}>
          {checked ? '켜짐' : '꺼짐'}
        </span>
      )}
    </label>
  );
}
