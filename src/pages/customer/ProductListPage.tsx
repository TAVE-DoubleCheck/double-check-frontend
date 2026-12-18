import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { tokenStorage } from '@/auth/tokenStorage';
import { useAuth } from '@/auth/useAuth';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { FilterPills } from '@/components/common/FilterPills';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/StateViews';
import { Tabs, type TabItem } from '@/components/common/Tabs';
import { Tag } from '@/components/common/Tag';
import { ROUTES, subscribePath } from '@/constants/routes';
import type { Role } from '@/types/auth';
import {
  defaultProductId,
  matchesCategory,
  products,
  type ProductAvailability,
  type ProductCategory,
} from './products/productCatalog';
import { FavoriteLoginDialog, ProductCompareDialog } from './products/ProductDialogs';
import { ProductCard, ProductDetails } from './products/ProductPanels';

const CATEGORY_TABS: TabItem<ProductCategory>[] = [
  { value: 'all', label: '전체' },
  { value: 'whole-life', label: '종신' },
  { value: 'disease', label: '질병' },
];
const COMPARE_LIMIT = 3;
const PENDING_PRODUCT_KEY = 'dc_pending_product';
type ProductIntent = 'favorite' | 'subscribe';

function readFavorites(storageKey: string | undefined) {
  try {
    const stored: unknown = storageKey ? JSON.parse(localStorage.getItem(storageKey) ?? '[]') : [];
    if (!Array.isArray(stored)) return new Set<string>();
    return new Set(products.map(({ id }) => id).filter((id) => stored.includes(id)));
  } catch {
    return new Set<string>();
  }
}

export function ProductListPage() {
  const { user } = useAuth();
  const accountId =
    user?.role === 'CUSTOMER'
      ? /^mock-token-(\d+)$/.exec(tokenStorage.getToken() ?? '')?.[1]
      : null;
  const storageKey = accountId ? `dc_product_favorites_${accountId}` : undefined;

  return (
    <ProductCatalog
      key={storageKey ?? user?.role ?? 'guest'}
      role={user?.role}
      storageKey={storageKey}
    />
  );
}

function ProductCatalog({ role, storageKey }: { role?: Role; storageKey?: string }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const listRef = useRef<HTMLElement>(null);
  const detailRef = useRef<HTMLElement>(null);
  const [loginProductId, setLoginProductId] = useState<string>();
  const [comparedIds, setComparedIds] = useState<string[]>([]);
  const [compareLimitShown, setCompareLimitShown] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [pendingProduct] = useState(() => {
    if (role !== 'CUSTOMER') return undefined;

    const search = new URLSearchParams(sessionStorage.getItem(PENDING_PRODUCT_KEY) ?? '');
    const intent = search.get('intent');
    const product = products.find(({ id }) => id === search.get('productId'));
    if (!product || (intent !== 'favorite' && intent !== 'subscribe')) return undefined;

    search.delete('intent');
    return { product, intent, search };
  });
  const [favoriteIds, setFavoriteIds] = useState(() => {
    const favorites = readFavorites(storageKey);
    if (pendingProduct?.intent === 'favorite') favorites.add(pendingProduct.product.id);
    return favorites;
  });

  useEffect(() => {
    if (!pendingProduct || !sessionStorage.getItem(PENDING_PRODUCT_KEY)) return;

    if (pendingProduct.intent === 'subscribe' && pendingProduct.product.canSubscribe) {
      sessionStorage.removeItem(PENDING_PRODUCT_KEY);
      navigate(subscribePath(pendingProduct.product.id), { replace: true });
    } else if (searchParams.toString() !== pendingProduct.search.toString()) {
      setSearchParams(pendingProduct.search, { replace: true, preventScrollReset: true });
    } else {
      sessionStorage.removeItem(PENDING_PRODUCT_KEY);
    }
  }, [navigate, pendingProduct, searchParams, setSearchParams]);

  useEffect(() => {
    if (storageKey) localStorage.setItem(storageKey, JSON.stringify([...favoriteIds]));
  }, [favoriteIds, storageKey]);

  const categoryParam = searchParams.get('category');
  const category =
    categoryParam === 'whole-life' || categoryParam === 'disease' ? categoryParam : 'all';
  const availability: ProductAvailability =
    searchParams.get('availability') === 'available' ? 'available' : 'all';
  const categoryProducts = products.filter((product) => matchesCategory(product, category));
  const availableProducts = categoryProducts.filter((product) => product.canSubscribe);
  const visibleProducts = availability === 'available' ? availableProducts : categoryProducts;
  const selectedId =
    searchParams.get('productId') ?? pendingProduct?.product.id ?? defaultProductId;
  const selectedProduct = visibleProducts.find(({ id }) => id === selectedId) ?? visibleProducts[0];
  const comparedProducts = products.filter(({ id }) => comparedIds.includes(id));

  const changeQuery = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value === 'all') next.delete(key);
    else next.set(key, value);
    setSearchParams(next, { preventScrollReset: true });
  };

  const handleSelect = (productId: string) => {
    if (searchParams.get('productId') !== productId) changeQuery('productId', productId);
    if (!window.matchMedia('(min-width: 1280px)').matches) {
      detailRef.current?.focus({ preventScroll: true });
      detailRef.current?.scrollIntoView({ block: 'start' });
    }
  };

  const handleFavorite = (productId: string) => {
    if (!role) {
      setLoginProductId(productId);
      return;
    }
    if (role !== 'CUSTOMER') return;

    setFavoriteIds((previous) => {
      const next = new Set(previous);
      if (next.has(productId)) next.delete(productId);
      else next.add(productId);
      return next;
    });
  };

  const goToAuth = (
    path: typeof ROUTES.LOGIN | typeof ROUTES.SIGNUP,
    productId: string,
    intent: ProductIntent,
  ) => {
    const returnParams = new URLSearchParams(searchParams);
    returnParams.set('productId', productId);
    returnParams.set('intent', intent);
    sessionStorage.setItem(PENDING_PRODUCT_KEY, returnParams.toString());
    navigate(path);
  };

  const handleCompare = (productId: string) => {
    if (comparedIds.includes(productId)) {
      setComparedIds(comparedIds.filter((id) => id !== productId));
      setCompareLimitShown(false);
      return;
    }
    if (comparedIds.length === COMPARE_LIMIT) {
      setCompareLimitShown(true);
      return;
    }
    setComparedIds([...comparedIds, productId]);
    setCompareLimitShown(false);
  };

  return (
    <div className="@container mx-auto w-full max-w-[1576px]">
      <PageHeader
        title="우체국보험 상품"
        description={`${products.length}개 상품 · 2026-09-16부터 판매 · 우체국보험 공시 기준 목업 데이터`}
        action={
          <Button variant="outline" disabled>
            <span aria-hidden="true">✦</span> 내 조건으로 추천받기
          </Button>
        }
      />

      <div className="grid items-start gap-x-6 gap-y-5 xl:grid-cols-[minmax(0,2fr)_minmax(20rem,1fr)]">
        <div className="border-line flex flex-wrap items-end justify-between gap-x-4 gap-y-2 border-b pb-2 xl:col-start-1">
          <Tabs
            items={CATEGORY_TABS}
            value={category}
            onChange={(value) => changeQuery('category', value)}
            className="mb-0! border-0!"
          />
          <FilterPills
            options={[
              { value: 'all', label: '전체', count: categoryProducts.length },
              { value: 'available', label: '가입 가능', count: availableProducts.length },
            ]}
            value={availability}
            onChange={(value) => changeQuery('availability', value)}
          />
        </div>

        <section
          ref={listRef}
          tabIndex={-1}
          aria-label="상품 목록"
          className="min-w-0 scroll-mt-4 xl:col-start-1"
        >
          {visibleProducts.length > 0 ? (
            <ul className="grid gap-4 @[34rem]:grid-cols-2">
              {visibleProducts.map((product) => (
                <li key={product.id} className="min-w-0">
                  <ProductCard
                    product={product}
                    isSelected={selectedProduct?.id === product.id}
                    isFavorite={favoriteIds.has(product.id)}
                    isCompared={comparedIds.includes(product.id)}
                    favoriteDisabled={role === 'STAFF'}
                    onSelect={() => handleSelect(product.id)}
                    onFavorite={() => handleFavorite(product.id)}
                    onCompare={() => handleCompare(product.id)}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <Card padding="none">
              <EmptyState message="선택한 조건에 해당하는 상품이 없어요." />
            </Card>
          )}
        </section>

        {selectedProduct && (
          <aside
            id="product-detail"
            ref={detailRef}
            tabIndex={-1}
            aria-labelledby="product-detail-title"
            className="min-w-0 scroll-mt-4 xl:sticky xl:top-4 xl:col-start-2 xl:row-start-2"
          >
            <Button
              variant="ghost"
              size="sm"
              className="mb-2 xl:hidden"
              onClick={() => {
                listRef.current?.focus({ preventScroll: true });
                listRef.current?.scrollIntoView({ block: 'start' });
              }}
            >
              상품 목록으로
            </Button>
            <ProductDetails
              product={selectedProduct}
              role={role}
              isFavorite={favoriteIds.has(selectedProduct.id)}
              onFavorite={() => handleFavorite(selectedProduct.id)}
              onSubscribe={() => {
                if (role === 'CUSTOMER') navigate(subscribePath(selectedProduct.id));
                else if (!role) goToAuth(ROUTES.LOGIN, selectedProduct.id, 'subscribe');
              }}
            />
          </aside>
        )}
      </div>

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
                초기화
              </Button>
              <Button disabled={comparedProducts.length < 2} onClick={() => setCompareOpen(true)}>
                상품 비교하기
              </Button>
            </div>
          </div>
        </Card>
      )}

      {loginProductId && (
        <FavoriteLoginDialog
          onClose={() => setLoginProductId(undefined)}
          onLogin={() => goToAuth(ROUTES.LOGIN, loginProductId, 'favorite')}
          onSignup={() => goToAuth(ROUTES.SIGNUP, loginProductId, 'favorite')}
        />
      )}

      {compareOpen && (
        <ProductCompareDialog products={comparedProducts} onClose={() => setCompareOpen(false)} />
      )}
    </div>
  );
}
