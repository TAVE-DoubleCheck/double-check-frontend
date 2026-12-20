import { useSearchParams } from 'react-router-dom';
import { Card } from '@/components/common/Card';
import { PageHeader } from '@/components/common/PageHeader';
import { ErrorState, LoadingState } from '@/components/common/StateViews';
import { Tabs, type TabItem } from '@/components/common/Tabs';
import { useMyContracts } from '@/hooks/useInsuranceQueries';
import { ContractsTab } from './contracts/ContractsTab';
import { FavoritesTab } from './contracts/FavoritesTab';
import { useFavorites } from './products/productFavorites';

type MyInsuranceTab = 'favorites' | 'contracts';

const TABS: TabItem<MyInsuranceTab>[] = [
  { value: 'favorites', label: '찜한 상품' },
  { value: 'contracts', label: '내 계약' },
];

/**
 * 05 내 보험 (4차): 제목 아래 탭 [찜한 상품] [내 계약]
 * - ?tab=contracts 면 내 계약 탭(05-1, 13), 그 외엔 찜한 상품 탭(05)
 * - ?contractId=C-000123 으로 보고 있는 계약을 고름 (새로고침해도 유지)
 */
export function MyContractsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tab: MyInsuranceTab = searchParams.get('tab') === 'contracts' ? 'contracts' : 'favorites';
  const contractsQuery = useMyContracts();
  const { favoriteIds, toggleFavorite } = useFavorites();

  const changeParams = (changes: Record<string, string>) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(changes).forEach(([key, value]) => next.set(key, value));
    setSearchParams(next, { replace: true, preventScrollReset: true });
  };

  const contractCount = contractsQuery.data?.length;

  return (
    <div className="mx-auto w-full max-w-[1576px]">
      <PageHeader
        title="내 보험"
        description={`찜한 상품 ${favoriteIds.size}개 · 계약 ${contractCount ?? '-'}건`}
      />
      <Tabs items={TABS} value={tab} onChange={(value) => changeParams({ tab: value })} />

      {tab === 'favorites' ? (
        <FavoritesTab favoriteIds={favoriteIds} onToggleFavorite={toggleFavorite} />
      ) : contractsQuery.isPending ? (
        <Card padding="none">
          <LoadingState message="계약을 불러오는 중이에요" />
        </Card>
      ) : contractsQuery.isError ? (
        <Card padding="none">
          <ErrorState
            message="계약 정보를 불러오지 못했어요."
            onRetry={() => contractsQuery.refetch()}
          />
        </Card>
      ) : (
        <ContractsTab
          contracts={contractsQuery.data}
          selectedId={searchParams.get('contractId')}
          onSelect={(contractId) => changeParams({ contractId })}
        />
      )}
    </div>
  );
}
