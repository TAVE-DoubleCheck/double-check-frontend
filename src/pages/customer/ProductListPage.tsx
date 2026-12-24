import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/auth/useAuth';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/StateViews';
import { Tabs, type TabItem } from '@/components/common/Tabs';
import {
  productAiSummaryPath,
  productComparePath,
  ROUTES,
  subscribePath,
} from '@/constants/routes';
import type { Role } from '@/types/auth';
import {
  matchesCategory,
  PENDING_PRODUCT_KEY,
  products,
  subscribableProducts,
  type ProductCategory,
} from './products/productCatalog';
import { ProductLoginDialog, type ProductIntent } from './products/ProductDialogs';
import { favoriteStorageKey, readFavorites, writeFavorites } from './products/productFavorites';
import {
  ProductCard,
  ProductCompareBar,
  ProductDetails,
  ProductEmptyDetails,
} from './products/ProductPanels';
import { COMPARE_LIMIT } from './products/productComparison';
import { ProductSparkleIcon } from './products/ProductPageIcons';
import './products/product-page.css';

const CATEGORY_TABS: TabItem<ProductCategory>[] = [
  { value: 'all', label: '전체' },
  { value: 'whole-life', label: '종신' },
  { value: 'disease', label: '질병' },
];

function revealProductDetails(element: HTMLElement | null) {
  element?.focus({ preventScroll: true });
  element?.scrollIntoView({ block: 'start' });
}

export function ProductListPage() {
  const { user } = useAuth();
  const storageKey = favoriteStorageKey(user);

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
  const focusDetailsOnSelect = useRef(false);
  const [loginAction, setLoginAction] = useState<{ productId: string; intent: ProductIntent }>();
  const [compareLimitShown, setCompareLimitShown] = useState(false);
  const [pendingProduct] = useState(() => {
    if (role !== 'CUSTOMER') return undefined;

    const search = new URLSearchParams(sessionStorage.getItem(PENDING_PRODUCT_KEY) ?? '');
    const intent = search.get('intent');
    const productId = search.get('intentProductId') ?? search.get('productId');
    const product = products.find(({ id }) => id === productId);
    if (!product || (intent !== 'favorite' && intent !== 'subscribe' && intent !== 'compare')) {
      return undefined;
    }

    search.delete('intent');
    search.delete('intentProductId');
    return { product, intent, search };
  });
  const [comparedIds, setComparedIds] = useState<string[]>(() =>
    pendingProduct?.intent === 'compare' ? [pendingProduct.product.id] : [],
  );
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
    writeFavorites(storageKey, favoriteIds);
  }, [favoriteIds, storageKey]);

  useEffect(() => {
    if (!compareLimitShown) return;
    const timeoutId = window.setTimeout(() => setCompareLimitShown(false), 3000);
    return () => window.clearTimeout(timeoutId);
  }, [compareLimitShown]);

  const categoryParam = searchParams.get('category');
  const category =
    categoryParam === 'whole-life' || categoryParam === 'disease' ? categoryParam : 'all';
  // 01-6: 추천 결과의 상세 링크는 productId와 recommendedProductId 목록을 전달한다.
  const recommendedIds = new Set(searchParams.getAll('recommendedProductId'));
  const visibleProducts = subscribableProducts.filter((product) =>
    matchesCategory(product, category),
  );
  const selectedId = searchParams.get('productId');
  const isRecommendedSelection = selectedId !== null && recommendedIds.has(selectedId);
  const selectedProduct = products.find(
    (product) => product.id === selectedId && matchesCategory(product, category),
  );
  const comparedProducts = comparedIds
    .map((id) => products.find((product) => product.id === id))
    .filter((product) => product !== undefined);

  const clearSelectedProduct = useCallback(() => {
    if (!selectedId) return;

    const next = new URLSearchParams(searchParams);
    next.delete('productId');
    setSearchParams(next, { replace: true, preventScrollReset: true });
  }, [searchParams, selectedId, setSearchParams]);

  useEffect(() => {
    if (!selectedProduct) return;
    const isNarrowRecommendation =
      isRecommendedSelection && !window.matchMedia('(min-width: 1280px)').matches;
    if (focusDetailsOnSelect.current || isNarrowRecommendation) {
      focusDetailsOnSelect.current = false;
      revealProductDetails(detailRef.current);
    }
  }, [isRecommendedSelection, selectedProduct]);

  useEffect(() => {
    if (!selectedId) return;

    const clearSelectionOnBackgroundClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element) || window.getSelection()?.isCollapsed === false) return;
      if (
        target.closest(
          'a, button, input, label, dialog, h1, h2, p, #product-detail, [data-product-content]',
        )
      ) {
        return;
      }

      clearSelectedProduct();
    };

    document.addEventListener('click', clearSelectionOnBackgroundClick);
    return () => document.removeEventListener('click', clearSelectionOnBackgroundClick);
  }, [clearSelectedProduct, selectedId]);

  const changeQuery = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value === 'all') next.delete(key);
    else next.set(key, value);
    setSearchParams(next, { preventScrollReset: true });
  };

  const selectProduct = (productId: string) => {
    if (searchParams.get('productId') !== productId) changeQuery('productId', productId);
  };

  const handleSelect = (productId: string) => {
    if (!window.matchMedia('(min-width: 1280px)').matches) {
      if (selectedProduct?.id === productId) revealProductDetails(detailRef.current);
      else focusDetailsOnSelect.current = true;
    }
    selectProduct(productId);
  };

  const handleFavorite = (productId: string) => {
    if (!role) {
      setLoginAction({ productId, intent: 'favorite' });
      return;
    }
    if (role !== 'CUSTOMER') return;

    selectProduct(productId);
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
    returnParams.set('intentProductId', productId);
    returnParams.set('intent', intent);
    sessionStorage.setItem(PENDING_PRODUCT_KEY, returnParams.toString());
    navigate(path);
  };

  const removeComparedProduct = (productId: string) => {
    setComparedIds((previous) => previous.filter((id) => id !== productId));
    setCompareLimitShown(false);
  };

  const handleCompare = (productId: string) => {
    if (!role) {
      setLoginAction({ productId, intent: 'compare' });
      return;
    }
    if (comparedIds.includes(productId)) {
      selectProduct(productId);
      removeComparedProduct(productId);
      return;
    }
    if (comparedIds.length === COMPARE_LIMIT) {
      setCompareLimitShown(true);
      return;
    }
    selectProduct(productId);
    setComparedIds([...comparedIds, productId]);
    setCompareLimitShown(false);
  };

  return (
    <div className="product-page mx-auto w-full max-w-[1576px] 2xl:pt-1">
      <PageHeader
        className="product-page-header flex-wrap items-start sm:flex-nowrap"
        title="우체국보험 상품"
        description={`${subscribableProducts.length}개 상품 · 2026-09-16부터 판매 · 우체국보험 공시 기준 목업 데이터`}
        action={
          <Button
            variant="outline"
            size="lg"
            className="w-[212px] max-w-full px-2!"
            onClick={() => navigate(ROUTES.PRODUCT_RECOMMENDATION)}
          >
            <ProductSparkleIcon /> 내 조건으로 추천받기
          </Button>
        }
      />

      <div className="product-catalog-grid grid items-start gap-5">
        <div className="xl:col-start-1">
          <Tabs
            items={CATEGORY_TABS}
            value={category}
            onChange={(value) => changeQuery('category', value)}
            className="mb-0!"
          />
        </div>

        <section
          ref={listRef}
          tabIndex={-1}
          aria-label="상품 목록"
          className="@container/product-list flex min-w-0 scroll-mt-4 flex-col xl:col-start-1 xl:min-h-[600px] xl:self-stretch 2xl:min-h-[744px]"
        >
          {visibleProducts.length > 0 ? (
            <ul className="grid gap-4 2xl:gap-5 @[42rem]/product-list:grid-cols-2">
              {visibleProducts.map((product) => (
                <li
                  key={product.id}
                  className="@container/product-card min-w-0"
                  data-product-content
                >
                  <ProductCard
                    product={product}
                    isSelected={selectedProduct?.id === product.id}
                    isFavorite={favoriteIds.has(product.id)}
                    isCompared={comparedIds.includes(product.id)}
                    isRecommended={recommendedIds.has(product.id)}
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
          {comparedProducts.length > 0 && (
            <ProductCompareBar
              products={comparedProducts}
              limit={COMPARE_LIMIT}
              limitShown={compareLimitShown}
              onRemove={removeComparedProduct}
              onClear={() => {
                setComparedIds([]);
                setCompareLimitShown(false);
                clearSelectedProduct();
              }}
              onCompare={() => navigate(productComparePath(comparedIds))}
            />
          )}
        </section>

        {selectedProduct ? (
          <aside
            id="product-detail"
            ref={detailRef}
            tabIndex={-1}
            aria-labelledby="product-detail-title"
            className="@container/product-aside min-w-0 scroll-mt-4 xl:sticky xl:top-4 xl:col-start-2 xl:row-start-2"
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
              onAiSummary={() =>
                navigate(productAiSummaryPath(selectedProduct.id), {
                  state: { productListSearch: searchParams.toString() },
                })
              }
              onSubscribe={() => {
                if (role === 'CUSTOMER') navigate(subscribePath(selectedProduct.id));
                else if (!role)
                  setLoginAction({ productId: selectedProduct.id, intent: 'subscribe' });
              }}
            />
          </aside>
        ) : (
          <aside
            id="product-detail"
            aria-labelledby="product-detail-title"
            className="@container/product-aside min-w-0 xl:sticky xl:top-4 xl:col-start-2 xl:row-start-2"
          >
            <ProductEmptyDetails onRecommend={() => navigate(ROUTES.PRODUCT_RECOMMENDATION)} />
          </aside>
        )}
      </div>

      {loginAction && (
        <ProductLoginDialog
          intent={loginAction.intent}
          onClose={() => setLoginAction(undefined)}
          onLogin={() => goToAuth(ROUTES.LOGIN, loginAction.productId, loginAction.intent)}
          onSignup={() => goToAuth(ROUTES.SIGNUP, loginAction.productId, loginAction.intent)}
        />
      )}
    </div>
  );
}
