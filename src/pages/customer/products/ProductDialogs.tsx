import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { Table, type TableColumn } from '@/components/common/Table';
import { enrollmentType, subscriptionLabel, type InsuranceProduct } from './productCatalog';

function ProductDialog({
  title,
  children,
  onClose,
  wide = false,
}: {
  title: string;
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
      className={`m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] overflow-auto rounded-3xl bg-transparent backdrop:bg-slate-800/45 ${wide ? 'max-w-3xl' : 'max-w-[480px]'}`}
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

export function FavoriteLoginDialog({
  onClose,
  onLogin,
  onSignup,
}: {
  onClose: () => void;
  onLogin: () => void;
  onSignup: () => void;
}) {
  return (
    <ProductDialog title="찜한 보험은 로그인하면 모아 볼 수 있어요" onClose={onClose}>
      <p className="text-ink-sub text-sm leading-relaxed break-keep">
        로그인하면 보던 상품으로 돌아오고, 선택한 상품이 찜 목록에 저장돼요.
      </p>
      <div className="space-y-2">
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

const comparisonColumns: TableColumn<InsuranceProduct>[] = [
  { key: 'name', header: '상품', render: (product) => <strong>{product.name}</strong> },
  { key: 'type', header: '가입 유형', render: enrollmentType },
  { key: 'refund', header: '유형', render: (product) => product.refund },
  { key: 'period', header: '보험기간', render: (product) => product.term },
  { key: 'availability', header: '가입 여부', render: subscriptionLabel },
];

export function ProductCompareDialog({
  products,
  onClose,
}: {
  products: InsuranceProduct[];
  onClose: () => void;
}) {
  return (
    <ProductDialog title="상품 비교" onClose={onClose} wide>
      <Table columns={comparisonColumns} rows={products} rowKey={(product) => product.id} />
    </ProductDialog>
  );
}
