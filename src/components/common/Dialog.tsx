import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { cn } from '@/utils/cn';

/**
 * 가운데 뜨는 팝업 (상품 비교, 찜 로그인 안내, 보험료 내기 확인)
 * 화면에 그리면 바로 열리고, 바깥·Esc·× 를 누르면 onClose가 불려요.
 */
export function Dialog({
  title,
  description,
  leadingIcon,
  children,
  onClose,
  wide = false,
}: {
  title: ReactNode;
  description?: string;
  leadingIcon?: ReactNode;
  children: ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const hasIntro = Boolean(description || leadingIcon);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onClose={onClose}
      onClick={(event) => {
        if (event.currentTarget === event.target) event.currentTarget.close();
      }}
      className={cn(
        'm-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] overflow-auto bg-transparent',
        hasIntro ? 'backdrop:bg-ink/40 rounded-[32px]' : 'rounded-3xl backdrop:bg-slate-800/45',
        wide ? 'max-w-3xl' : 'max-w-[480px]',
      )}
    >
      <Card
        padding="none"
        className={cn(
          'p-6 sm:p-8',
          hasIntro ? 'relative space-y-8 rounded-[32px]' : 'space-y-5 rounded-3xl',
        )}
      >
        <div className={hasIntro ? undefined : 'flex items-start justify-between gap-4'}>
          {leadingIcon && (
            <span
              aria-hidden="true"
              className="bg-primary-light text-primary mb-6 grid size-14 place-items-center rounded-full text-2xl"
            >
              {leadingIcon}
            </span>
          )}
          <h2
            id={titleId}
            className={cn('text-ink text-lg font-bold break-keep', hasIntro && 'pr-5')}
          >
            {title}
          </h2>
          {description && (
            <p id={descriptionId} className="text-ink-sub mt-2 text-sm leading-relaxed break-keep">
              {description}
            </p>
          )}
          <Button
            variant="ghost"
            size="sm"
            aria-label="닫기"
            className={cn('size-9 px-0', hasIntro ? 'absolute top-5 right-5' : '-mt-1 -mr-2')}
            onClick={() => ref.current?.close()}
          >
            <span aria-hidden="true" className="text-xl">
              ×
            </span>
          </Button>
        </div>
        {children}
      </Card>
    </dialog>
  );
}
