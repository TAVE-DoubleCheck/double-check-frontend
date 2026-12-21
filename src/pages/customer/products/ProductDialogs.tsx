import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { Table, type TableColumn } from '@/components/common/Table';
import { enrollmentType, subscriptionLabel, type InsuranceProduct } from './productCatalog';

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
    <Dialog title={title} description={description} onClose={onClose} leadingIcon={icon}>
      <div className="space-y-3">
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
