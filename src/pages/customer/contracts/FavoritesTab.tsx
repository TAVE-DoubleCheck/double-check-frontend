import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { Tag } from '@/components/common/Tag';
import { HeartIcon } from '@/components/icons';
import { ROUTES } from '@/constants/routes';
import { products } from '../products/productCatalog';
import { ProductCompareDialog } from '../products/ProductDialogs';
import { ProductCard } from '../products/ProductPanels';
import { EmptyGuide } from './EmptyGuide';

const COMPARE_LIMIT = 3;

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
  const [compareOpen, setCompareOpen] = useState(false);

  const favorites = products.filter(({ id }) => favoriteIds.has(id));
  const comparedProducts = favorites.filter(({ id }) => comparedIds.includes(id));

  if (favorites.length === 0) {
    return (
      <EmptyGuide
        icon={HeartIcon}
        title="아직 찜한 상품이 없어요"
        description="상품 카드의 하트를 누르면 여기에 모아 볼 수 있어요"
      />
    );
  }

  const handleCompare = (productId: string) => {
    if (comparedIds.includes(productId)) {
      setComparedIds(comparedIds.filter((id) => id !== productId));
      setCompareLimitShown(false);
    } else if (comparedIds.length === COMPARE_LIMIT) {
      setCompareLimitShown(true);
    } else {
      setComparedIds([...comparedIds, productId]);
      setCompareLimitShown(false);
    }
  };

  const handleFavorite = (productId: string) => {
    setComparedIds((ids) => ids.filter((id) => id !== productId));
    onToggleFavorite(productId);
  };

  return (
    <div className="@container">
      <ul className="grid gap-4 @[34rem]:grid-cols-2 @[70rem]:grid-cols-3">
        {favorites.map((product) => (
          <li key={product.id} className="min-w-0">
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
      <p className="text-ink-sub mt-4 text-xs">찜한 상품도 비교 체크로 바로 비교할 수 있어요</p>

      {comparedProducts.length > 0 && (
        <Card padding="md" className="sticky bottom-4 z-20 mt-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-2">
              <p className="text-ink text-sm font-semibold" role="status">
                비교할 상품 {comparedProducts.length}/{COMPARE_LIMIT}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {comparedProducts.map((product) => (
                  <Tag key={product.id}>{product.name}</Tag>
                ))}
              </div>
              {compareLimitShown && (
                <p className="text-danger text-sm" role="alert">
                  최대 3개 상품까지 비교할 수 있어요.
                </p>
              )}
            </div>
            <div className="flex gap-2">
              <Button
                variant="ghost"
                onClick={() => {
                  setComparedIds([]);
                  setCompareLimitShown(false);
                }}
              >
                비우기
              </Button>
              <Button disabled={comparedProducts.length < 2} onClick={() => setCompareOpen(true)}>
                비교하기
              </Button>
            </div>
          </div>
        </Card>
      )}

      {compareOpen && (
        <ProductCompareDialog products={comparedProducts} onClose={() => setCompareOpen(false)} />
      )}
    </div>
  );
}
