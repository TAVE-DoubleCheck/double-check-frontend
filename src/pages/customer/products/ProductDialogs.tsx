import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { Table, type TableColumn } from '@/components/common/Table';
import { enrollmentType, subscriptionLabel, type InsuranceProduct } from './productCatalog';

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
    <Dialog title="찜한 보험은 로그인하면 모아 볼 수 있어요" onClose={onClose}>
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
    </Dialog>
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
    <Dialog title="상품 비교" onClose={onClose} wide>
      <Table columns={comparisonColumns} rows={products} rowKey={(product) => product.id} />
    </Dialog>
  );
}
