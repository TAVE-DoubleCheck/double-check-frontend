import type { ButtonHTMLAttributes } from 'react';
import { Spinner } from '@/components/common/Spinner';
import { cn } from '@/utils/cn';

/**
 * 버튼 (컴포넌트 시트 1~6번)
 * - primary: 파랑 채움 (주요 동작)
 * - outline: 파랑 테두리 (약관 보기 등 보조 동작)
 * - outlineDark: 진한 테두리
 * - secondary: 회색 채움 (취소·닫기)
 * - ghost: 글자만 (달력 "닫기")
 *
 * isLoading이면 자동으로 잠겨서 연타를 막아요. (가입 신청·지급 실행에 꼭 사용)
 */
type Variant = 'primary' | 'outline' | 'outlineDark' | 'secondary' | 'ghost';
type Size = 'lg' | 'md' | 'sm';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  isLoading?: boolean;
  fullWidth?: boolean;
}

const VARIANT_CLASS: Record<Variant, string> = {
  primary: 'bg-primary text-white hover:bg-primary-dark',
  outline: 'border-[1.5px] border-primary bg-white text-primary hover:bg-primary-light',
  outlineDark: 'border-[1.5px] border-ink bg-white text-ink hover:bg-surface',
  secondary: 'bg-fill text-ink-sub hover:bg-line',
  ghost: 'bg-transparent text-ink-sub hover:bg-surface',
};

const SIZE_CLASS: Record<Size, string> = {
  lg: 'h-12 rounded-xl px-6 text-base', // 신청하기, 가입 신청
  md: 'h-10 rounded-[10px] px-4 text-sm', // +1일, 다시 적재
  sm: 'h-8 rounded-lg px-3 text-[13px]', // 표 안의 심사하기·지급 실행
};

export function Button({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  fullWidth = false,
  disabled,
  type = 'button',
  className,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      className={cn(
        'inline-flex items-center justify-center gap-2 font-semibold whitespace-nowrap transition-colors',
        'disabled:cursor-not-allowed disabled:opacity-40',
        VARIANT_CLASS[variant],
        SIZE_CLASS[size],
        fullWidth && 'w-full',
        className,
      )}
      {...rest}
    >
      {isLoading && <Spinner size={16} />}
      {children}
    </button>
  );
}
