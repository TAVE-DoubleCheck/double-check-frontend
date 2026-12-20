import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';

function ProductDialog({
  title,
  description,
  children,
  onClose,
  leadingIcon,
}: {
  title: string;
  description: string;
  children: ReactNode;
  onClose: () => void;
  leadingIcon?: ReactNode;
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
      className="backdrop:bg-ink/40 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-[480px] overflow-auto rounded-[32px] bg-transparent"
    >
      <Card padding="none" className="relative space-y-8 rounded-[32px] p-6 sm:p-8">
        <header>
          {leadingIcon && (
            <span
              aria-hidden="true"
              className="bg-primary-light text-primary mb-6 grid size-14 place-items-center rounded-full text-2xl"
            >
              {leadingIcon}
            </span>
          )}
          <h2 id={titleId} className="text-ink pr-5 text-lg font-bold break-keep">
            {title}
          </h2>
          <p className="text-ink-sub mt-2 text-sm leading-relaxed break-keep">{description}</p>
          <Button
            variant="ghost"
            size="sm"
            aria-label="닫기"
            className="absolute top-5 right-5 size-9 px-0"
            onClick={() => ref.current?.close()}
          >
            <span aria-hidden="true" className="text-xl">
              ×
            </span>
          </Button>
        </header>
        {children}
      </Card>
    </dialog>
  );
}

export type ProductIntent = 'favorite' | 'compare' | 'subscribe';

const LOGIN_PROMPTS = {
  favorite: {
    title: '찜한 보험은 로그인하면 모아 볼 수 있어요',
    description: '로그인하면 보던 화면으로 돌아오고, 누른 찜도 그대로 저장돼요.',
    icon: '♥',
  },
  compare: {
    title: '상품을 비교하려면 로그인해 주세요',
    description: '로그인하면 보던 화면으로 돌아오고, 체크한 상품부터 비교할 수 있어요.',
    icon: '✓',
  },
  subscribe: {
    title: '보험에 가입하려면 로그인해 주세요',
    description: '로그인하면 선택한 상품의 보험료 계산과 가입을 이어서 할 수 있어요.',
    icon: '✓',
  },
} satisfies Record<ProductIntent, { title: string; description: string; icon: string }>;

export function ProductLoginDialog({
  intent,
  onClose,
  onLogin,
  onSignup,
}: {
  intent: ProductIntent;
  onClose: () => void;
  onLogin: () => void;
  onSignup: () => void;
}) {
  const { title, description, icon } = LOGIN_PROMPTS[intent];
  return (
    <ProductDialog title={title} description={description} onClose={onClose} leadingIcon={icon}>
      <div className="space-y-3">
        <Button size="lg" fullWidth onClick={onLogin}>
          로그인
        </Button>
        <Button variant="outline" size="lg" fullWidth onClick={onSignup}>
          회원가입
        </Button>
      </div>
    </ProductDialog>
  );
}
