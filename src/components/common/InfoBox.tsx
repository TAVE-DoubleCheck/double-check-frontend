import type { ReactNode } from 'react';
import { AlertCircleIcon, CheckCircleIcon, InfoIcon } from '@/components/icons';
import { cn } from '@/utils/cn';

/**
 * 안내 박스
 * - info: 연한 파랑 (페이지 상단 안내, 처리 결과 알림)
 * - neutral: 연회색 (폼 아래 참고 문구)
 * - plain: 배경 없이 ⓘ + 작은 글씨 (표 아래 설명)
 * - alert: 연회색 + 느낌표 (13 계약 실효처럼 지금 할 수 없는 상태 알림)
 */
type Tone = 'info' | 'neutral' | 'plain' | 'success' | 'alert';

const TONE_CLASS: Record<Tone, string> = {
  info: 'bg-primary-light text-ink rounded-xl px-4 py-3.5',
  neutral: 'bg-surface text-ink-sub rounded-xl px-4 py-3.5',
  success: 'bg-primary-light text-ink rounded-xl px-4 py-3.5',
  plain: 'text-ink-sub',
  alert: 'bg-surface text-ink-sub rounded-xl px-4 py-3.5',
};

export function InfoBox({
  tone = 'info',
  title,
  children,
  className,
}: {
  tone?: Tone;
  title?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  const Icon = tone === 'success' ? CheckCircleIcon : tone === 'alert' ? AlertCircleIcon : InfoIcon;
  return (
    <div className={cn('flex gap-2.5 text-[13px] leading-relaxed', TONE_CLASS[tone], className)}>
      <Icon
        size={tone === 'plain' ? 14 : 18}
        className={cn(
          'mt-0.5 shrink-0',
          tone === 'info' || tone === 'success' ? 'text-primary' : '',
          tone === 'alert' && 'text-ink',
        )}
      />
      <div>
        {title && <p className="text-ink text-sm font-semibold">{title}</p>}
        {children && <div className={title ? 'mt-0.5' : ''}>{children}</div>}
      </div>
    </div>
  );
}
