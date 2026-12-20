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
  children,
  onClose,
  wide = false,
}: {
  title: ReactNode;
  children: ReactNode;
  onClose: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => {
        if (event.currentTarget === event.target) event.currentTarget.close();
      }}
      className={cn(
        'm-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] overflow-auto rounded-3xl bg-transparent backdrop:bg-slate-800/45',
        wide ? 'max-w-3xl' : 'max-w-[480px]',
      )}
    >
      <Card padding="none" className="space-y-5 rounded-3xl p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <h2 id={titleId} className="text-ink text-lg font-bold break-keep">
            {title}
          </h2>
          <Button
            variant="ghost"
            size="sm"
            aria-label="닫기"
            className="-mt-1 -mr-2 size-9 px-0"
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
