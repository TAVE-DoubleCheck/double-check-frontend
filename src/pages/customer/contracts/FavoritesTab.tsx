import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { HeartIcon } from '@/components/icons';
import { productComparePath, ROUTES } from '@/constants/routes';
import { cn } from '@/utils/cn';
import { products } from '../products/productCatalog';
import { COMPARE_LIMIT } from '../products/productComparison';
import { ProductCard, ProductCompareBar } from '../products/ProductPanels';
import { EmptyGuide } from './EmptyGuide';
import '../products/product-page.css';

/**
 * 05 내 보험 · 찜한 상품 탭
 * 상품 목록 카드를 그대로 쓰고(하트 채움), 비교 체크도 돼요. 하트를 다시 누르면 찜 해제.
 */
export function FavoritesTab({
  favoriteIds,
  onToggleFavorite,
}: {
  favoriteIds: Set<string>;
  onToggleFavorite: (productId: string) => void;
}) {
  const navigate = useNavigate();
  const [comparedIds, setComparedIds] = useState<string[]>([]);
  const [compareLimitShown, setCompareLimitShown] = useState(false);

  useEffect(() => {
    if (!compareLimitShown) return;
    const timeoutId = window.setTimeout(() => setCompareLimitShown(false), 3000);
    return () => window.clearTimeout(timeoutId);
  }, [compareLimitShown]);

  const favorites = products.filter(({ id }) => favoriteIds.has(id));
  const comparedProducts = comparedIds
    .map((id) => favorites.find((product) => product.id === id))
    .filter((product) => product !== undefined);

  if (favorites.length === 0) {
    return (
      <EmptyGuide
        icon={HeartIcon}
        title="아직 찜한 상품이 없어요"
        description="상품 카드의 하트를 누르면 여기에 모아 볼 수 있어요"
      />
    );
  }

  const removeComparedProduct = (productId: string) => {
    setComparedIds((ids) => ids.filter((id) => id !== productId));
    setCompareLimitShown(false);
  };

  const handleCompare = (productId: string) => {
    if (comparedIds.includes(productId)) {
      removeComparedProduct(productId);
    } else if (comparedProducts.length === COMPARE_LIMIT) {
      setCompareLimitShown(true);
    } else {
      setComparedIds([...comparedProducts.map(({ id }) => id), productId]);
      setCompareLimitShown(false);
    }
  };

  const handleFavorite = (productId: string) => {
    removeComparedProduct(productId);
    onToggleFavorite(productId);
  };

  return (
    <div
      className={cn(
        'product-page @container grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_minmax(20rem,min(33%,520px))] xl:gap-x-5 2xl:gap-x-6',
        comparedProducts.length > 0 &&
          'xl:min-h-[600px] xl:grid-rows-[auto_auto_1fr] 2xl:min-h-[744px]',
      )}
    >
      <ul className="col-span-full grid gap-4 @[34rem]:grid-cols-2 @[70rem]:grid-cols-3">
        {favorites.map((product) => (
          <li key={product.id} className="@container/product-card min-w-0">
            <ProductCard
              product={product}
              isSelected={false}
              isFavorite
              isCompared={comparedIds.includes(product.id)}
              onSelect={() => navigate(`${ROUTES.PRODUCTS}?productId=${product.id}`)}
              onFavorite={() => handleFavorite(product.id)}
              onCompare={() => handleCompare(product.id)}
            />
          </li>
        ))}
      </ul>
      <p className="text-ink-sub col-span-full mt-4 text-xs">
        찜한 상품도 비교 체크로 바로 비교할 수 있어요
      </p>

      {comparedProducts.length > 0 && (
        <ProductCompareBar
          products={comparedProducts}
          limit={COMPARE_LIMIT}
          limitShown={compareLimitShown}
          onRemove={removeComparedProduct}
          onClear={() => {
            setComparedIds([]);
            setCompareLimitShown(false);
          }}
          onCompare={() => navigate(productComparePath(comparedProducts.map(({ id }) => id)))}
        />
      )}
    </div>
  );
}
