import type { ReactNode } from 'react';
import { cn } from '@/utils/cn';

/**
 * 상태 칩 (컴포넌트 시트 "상태" 5종). 작은 알약 모양 라벨.
 * - neutral: 연회색 바탕 + 남색 글자 (가입 가능, 유지, 승인, 납입 완료)
 * - info: 연한 파랑 바탕 + 파랑 글자 (접수, 납부 대기)
 * - outline: 흰 바탕 + 테두리 (심사중)
 * - dark: 남색 바탕 + 흰 글자 (거절)
 * - muted: 회색 바탕 + 흐린 글자 (현재 가입불가, 종료)
 */
export type ChipTone = 'neutral' | 'info' | 'outline' | 'dark' | 'muted';

const TONE_CLASS: Record<ChipTone, string> = {
  neutral: 'bg-chip text-ink',
  info: 'bg-primary-light text-primary',
  outline: 'border border-line bg-white text-ink-sub',
  dark: 'bg-ink text-white',
  muted: 'bg-fill text-ink-sub',
};

export function Chip({
  tone = 'neutral',
  children,
  className,
}: {
  tone?: ChipTone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex h-6 items-center rounded-full px-2.5 text-xs font-medium whitespace-nowrap',
        TONE_CLASS[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
