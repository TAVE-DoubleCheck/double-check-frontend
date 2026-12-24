import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  recommendationApi,
  type RecommendationRequest,
  type RecommendationResult,
} from '@/api/recommendations';
import { useAuth } from '@/auth/useAuth';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { Chip } from '@/components/common/Chip';
import { EmptyState } from '@/components/common/StateViews';
import { Tag } from '@/components/common/Tag';
import { productComparePath, recommendedProductPath, ROUTES } from '@/constants/routes';
import { cn } from '@/utils/cn';
import { formatWon } from '@/utils/format';
import { PENDING_PRODUCT_KEY, products } from '../products/productCatalog';
import { COMPARE_LIMIT } from '../products/productComparison';
import { ProductLoginDialog } from '../products/ProductDialogs';
import { useFavorites } from '../products/productFavorites';
import { FavoriteButton, ProductCompareBar } from '../products/ProductPanels';
import { DEMO_NOTICE, RECOMMENDATION_ICONS } from './recommendationDisplay';
import '../products/product-page.css';

const EXCLUDED_REASONS: Record<string, string> = {
  EXCLUDED_DATA_UNAVAILABLE: '현재 조건에서 계산할 수 있는 요율 데이터가 없어요.',
  EXCLUDED_AGE: '가입 가능한 나이 조건에 맞지 않아요.',
  EXCLUDED_BUDGET: '계산한 월 보험료가 입력한 예산을 넘어요.',
  OUTSIDE_TOP_THREE: '조건에 맞지만 추천 상위 3개에 포함되지 않았어요.',
};

export function RecommendationResults({
  request,
  result,
}: {
  request: RecommendationRequest;
  result: RecommendationResult;
}) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { favoriteIds, toggleFavorite } = useFavorites();
  const [selectedProductCode, setSelectedProductCode] = useState(
    () => result.items.find(({ rank }) => rank === 1)?.productCode,
  );
  const [comparedProducts, setComparedProducts] = useState<typeof products>([]);
  const [loginProductId, setLoginProductId] = useState<string>();
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const activeSave = useRef<AbortController>(null);

  useEffect(() => () => activeSave.current?.abort(), []);

  useEffect(() => {
    if (!selectedProductCode) return;

    const clearSelectionOnBackgroundClick = ({ target }: MouseEvent) => {
      if (!(target instanceof Element) || window.getSelection()?.isCollapsed === false) return;
      if (
        target.closest(
          'a, button, input, label, select, summary, dialog, h1, h2, p, [data-product-content]',
        )
      ) {
        return;
      }

      setSelectedProductCode(undefined);
    };

    document.addEventListener('click', clearSelectionOnBackgroundClick);
    return () => document.removeEventListener('click', clearSelectionOnBackgroundClick);
  }, [selectedProductCode]);

  const knownProductIds = result.items
    .map(({ productCode }) => productCode)
    .filter((code) => products.some(({ id }) => id === code));
  const selectedProduct = products.find(({ id }) => id === selectedProductCode);
  const isSelectedInComparison = comparedProducts.some(({ id }) => id === selectedProductCode);
  const canSave = result.savable && !request.health && !result.healthInfoUsed;

  const addSelectedToComparison = () => {
    if (!selectedProduct) return;
    setComparedProducts((previous) =>
      previous.length < COMPARE_LIMIT && !previous.some(({ id }) => id === selectedProduct.id)
        ? [...previous, selectedProduct]
        : previous,
    );
  };

  const handleSave = async () => {
    if (!canSave || user?.role !== 'CUSTOMER' || activeSave.current) return;
    const { birthDate, sex, budgetWon, purpose, keepPlan } = request;
    const controller = new AbortController();
    activeSave.current = controller;
    setSaveState('saving');

    try {
      await recommendationApi.postSavedRecommendation(
        { birthDate, sex, budgetWon, purpose, keepPlan },
        controller.signal,
      );
      if (!controller.signal.aborted) setSaveState('saved');
    } catch {
      if (!controller.signal.aborted) setSaveState('error');
    } finally {
      activeSave.current = null;
    }
  };

  const goToAuth = (path: typeof ROUTES.LOGIN | typeof ROUTES.SIGNUP) => {
    if (!loginProductId) return;
    const search = new URLSearchParams(
      recommendedProductPath(loginProductId, knownProductIds).split('?')[1],
    );
    search.set('intent', 'favorite');
    search.set('intentProductId', loginProductId);
    sessionStorage.setItem(PENDING_PRODUCT_KEY, search.toString());
    navigate(path);
  };

  const explanations = result.items
    .filter((item) => item.aiExplanation || item.reasonTexts.length > 0)
    .map((item) => `${item.rank}위 · ${item.aiExplanation ?? item.reasonTexts.join(' · ')}`);
  const hasAiExplanation = result.items.some(({ aiExplanation }) => aiExplanation);
  const notes = [...new Set([...explanations, ...result.notices])];

  return (
    <>
      {result.items.length > 0 ? (
        <>
          <ol className="grid gap-5 @min-[40rem]/recommendation:grid-cols-2 @min-[62rem]/recommendation:grid-cols-3">
            {result.items.map((item) => {
              const product = products.find(({ id }) => id === item.productCode);
              const productName = product?.name ?? `상품 ${item.productCode}`;
              const isFavorite = favoriteIds.has(item.productCode);
              const isSelected = selectedProductCode === item.productCode;
              const tags = [
                item.monthlyPremium <= request.budgetWon && '예산 안',
                item.reasonCodes.includes('PURPOSE_DEATH') && '사망 보장',
                item.reasonCodes.includes('PURPOSE_DIABETES') && '질병(당뇨) 대비',
                product?.plan === '2종' && '간편 가입',
                product?.refund === '표준형' && '납입 중 환급금 있음',
                item.reasonCodes.includes('TYPE_50_KEEP_TO_END') && '끝까지 유지 시 유리',
              ].filter((tag): tag is string => typeof tag === 'string');

              return (
                <li key={item.productCode} className="min-w-0">
                  <Card
                    isSelected={isSelected}
                    padding="none"
                    data-product-content
                    className={cn(
                      'relative flex h-full min-h-[292px] flex-col px-5 pt-6 pb-4 @min-[40rem]/recommendation:px-6',
                      isSelected && 'ring-primary ring-1 ring-inset',
                    )}
                  >
                    <div className="mb-4 flex h-[26px] items-center justify-between">
                      <Chip
                        tone={item.rank === 1 ? 'dark' : 'muted'}
                        className="h-[26px]! w-10 justify-center px-0!"
                      >
                        {item.rank}위
                      </Chip>
                      {product && (
                        <FavoriteButton
                          product={product}
                          isFavorite={isFavorite}
                          favoriteDisabled={user?.role === 'STAFF'}
                          className="-mr-1"
                          onFavorite={() => {
                            setSelectedProductCode(item.productCode);
                            if (user?.role === 'CUSTOMER') toggleFavorite(item.productCode);
                            else if (!user) setLoginProductId(item.productCode);
                          }}
                        />
                      )}
                    </div>
                    <h2 className="text-ink text-lg/7 font-bold break-keep">
                      <button
                        type="button"
                        aria-label={`${productName} 선택`}
                        aria-pressed={isSelected}
                        onClick={() => setSelectedProductCode(item.productCode)}
                        className="focus-visible:after:outline-primary cursor-pointer text-left after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2"
                      >
                        {productName}
                      </button>
                    </h2>
                    <p className="text-ink-sub mt-0.5 text-xs/5">상품코드 {item.productCode}</p>
                    <p className="text-ink-sub mt-3 text-sm/5.5 font-medium">월 보험료</p>
                    <p className="text-primary -mt-0.5 text-4xl/12 font-bold tabular-nums">
                      {formatWon(item.monthlyPremium)}
                    </p>
                    <div className="mt-3.5 flex flex-wrap gap-2">
                      {tags.map((tag) => (
                        <Tag key={tag} className="h-7! rounded-lg! px-2.5! font-medium">
                          {tag}
                        </Tag>
                      ))}
                    </div>
                    {product && (
                      <Link
                        to={recommendedProductPath(item.productCode, knownProductIds)}
                        aria-label={`${productName} 자세히 보기`}
                        onClick={() => setSelectedProductCode(item.productCode)}
                        className="text-primary relative z-10 mt-auto self-end pt-2 text-sm/6.5 font-bold hover:underline"
                      >
                        자세히 보기
                      </Link>
                    )}
                  </Card>
                </li>
              );
            })}
          </ol>
          <p className="text-ink-sub mt-3 text-sm/5.5 font-medium">
            순위는 입력한 조건에 따라 정해진 규칙으로 매겨요
          </p>
        </>
      ) : (
        <Card padding="none">
          <EmptyState message="입력한 조건에 맞는 상품이 없어요." />
        </Card>
      )}

      {notes.length > 0 && (
        <section
          className="bg-primary-light mt-5 min-h-[164px] rounded-2xl px-5 py-6 sm:px-7"
          aria-label="추천 설명"
        >
          <span className="border-primary text-primary flex h-[26px] w-fit items-center gap-1 rounded-full border bg-white px-2.5 text-xs font-medium">
            <img src={`${RECOMMENDATION_ICONS}/ai.svg`} alt="" width={12} height={12} />
            {hasAiExplanation ? 'AI 설명' : '추천 설명'}
          </span>
          <ul className="text-ink mt-3 text-base/6.5">
            {notes.map((note) => (
              <li key={note}>
                <span aria-hidden="true">· </span>
                {note}
              </li>
            ))}
          </ul>
        </section>
      )}

      {result.excluded.length > 0 && (
        <details className="group/excluded border-line mt-5 rounded-2xl border bg-white px-5 sm:px-7">
          <summary className="flex min-h-[62px] cursor-pointer list-none flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3 [&::-webkit-details-marker]:hidden">
            <span className="flex flex-wrap items-center gap-x-7">
              <strong className="text-ink">조건에 맞지 않는 상품 보기</strong>
              <span className="text-ink-sub text-base font-bold">{result.excluded.length}개</span>
            </span>
            <span className="text-ink-sub flex items-center gap-4 text-sm">
              <span className="hidden sm:inline">상품과 제외된 이유를 볼 수 있어요</span>
              <img
                src={`${RECOMMENDATION_ICONS}/excluded-chevron.svg`}
                alt=""
                width={16}
                height={16}
                className="group-open/excluded:rotate-180"
              />
            </span>
          </summary>
          <ul className="divide-line border-line divide-y border-t">
            {result.excluded.map(({ productCode, reasonCodes }) => (
              <li key={productCode} className="py-3 text-sm">
                <strong>
                  {products.find(({ id }) => id === productCode)?.name ?? productCode}
                </strong>
                <p className="text-ink-sub">
                  {reasonCodes
                    .map((code) => EXCLUDED_REASONS[code] ?? '현재 추천 대상에 포함되지 않았어요.')
                    .join(' ')}
                </p>
              </li>
            ))}
          </ul>
        </details>
      )}

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <p className="text-ink-sub flex items-center gap-2 text-sm/5.5 font-medium">
          <img src={`${RECOMMENDATION_ICONS}/info.svg`} alt="" width={16} height={16} />
          {DEMO_NOTICE}
        </p>
        <div className="flex flex-wrap gap-3">
          <Button
            variant="outline"
            size="lg"
            className="sm:w-[140px]"
            disabled={
              !selectedProduct || isSelectedInComparison || comparedProducts.length >= COMPARE_LIMIT
            }
            onClick={addSelectedToComparison}
          >
            {isSelectedInComparison ? '비교에 담김' : '비교에 담기'}
          </Button>
          <Button variant="outline" size="lg" disabled className="sm:w-[132px]">
            시뮬레이션
          </Button>
          {canSave ? (
            <Button
              size="lg"
              className="sm:w-[140px]"
              onClick={handleSave}
              isLoading={saveState === 'saving'}
              disabled={
                user?.role !== 'CUSTOMER' || saveState === 'saved' || result.items.length === 0
              }
              title={!user ? '로그인한 고객은 추천 결과를 저장할 수 있어요.' : undefined}
            >
              {saveState === 'saved' ? '저장 완료' : '결과 저장'}
            </Button>
          ) : (
            <p className="bg-fill text-ink flex min-h-12 items-center gap-3 rounded-xl px-4 text-sm font-semibold sm:min-w-[360px]">
              <img src={`${RECOMMENDATION_ICONS}/private-info.svg`} alt="" width={16} height={16} />
              <span className="flex-1 text-center">건강 정보가 포함된 결과는 저장되지 않아요</span>
            </p>
          )}
        </div>
      </div>
      {saveState === 'error' && (
        <p role="alert" className="text-danger mt-3 text-right text-sm">
          결과를 저장하지 못했어요. 다시 시도해 주세요.
        </p>
      )}
      {saveState === 'saved' && (
        <p role="status" className="sr-only">
          추천 결과를 저장했어요.
        </p>
      )}

      {comparedProducts.length > 0 && (
        <ProductCompareBar
          products={comparedProducts}
          limit={COMPARE_LIMIT}
          limitShown={false}
          emptySlotLabel="상품을 선택해 추가"
          className="product-catalog-compare-width"
          onRemove={(productId) =>
            setComparedProducts((previous) => previous.filter(({ id }) => id !== productId))
          }
          onClear={() => setComparedProducts([])}
          onCompare={() => navigate(productComparePath(comparedProducts.map(({ id }) => id)))}
        />
      )}

      {loginProductId && (
        <ProductLoginDialog
          intent="favorite"
          onClose={() => setLoginProductId(undefined)}
          onLogin={() => goToAuth(ROUTES.LOGIN)}
          onSignup={() => goToAuth(ROUTES.SIGNUP)}
        />
      )}
    </>
  );
}
