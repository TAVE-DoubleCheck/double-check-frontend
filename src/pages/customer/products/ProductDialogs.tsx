import { Dialog } from '@/components/common/Dialog';
import { Table, type TableColumn } from '@/components/common/Table';
import { enrollmentType, subscriptionLabel, type InsuranceProduct } from './productCatalog';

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
