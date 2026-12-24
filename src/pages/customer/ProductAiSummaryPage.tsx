import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@/auth/useAuth';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { Chip } from '@/components/common/Chip';
import { ErrorState } from '@/components/common/StateViews';
import { Tag } from '@/components/common/Tag';
import { HeartIcon, InfoIcon } from '@/components/icons';
import { ROUTES, subscribePath } from '@/constants/routes';
import { PolicySummaryCard } from './products/PolicySummaryCard';
import { ProductLoginDialog, type ProductIntent } from './products/ProductDialogs';
import { ProductSparkleIcon } from './products/ProductPageIcons';
import {
  enrollmentType,
  PENDING_PRODUCT_KEY,
  products,
  subscriptionLabel,
} from './products/productCatalog';
import { useFavorites } from './products/productFavorites';
import { getProductPolicySummary } from './products/productPolicySummary';

/** 15 AI 약관 요약: 상품 ID로 조회하므로 새로고침·직접 진입에도 같은 상품이 표시된다. */
export function ProductAiSummaryPage() {
  const { productId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { favoriteIds, toggleFavorite } = useFavorites();
  const [loginIntent, setLoginIntent] = useState<ProductIntent>();
  const { state } = useLocation();
  const product = products.find(({ id }) => id === productId);
  const previousSearch = (state as { productListSearch?: string } | null)?.productListSearch;
  const backSearch = new URLSearchParams(previousSearch);
  if (product) backSearch.set('productId', product.id);
  else backSearch.delete('productId');

  const backTo = { pathname: ROUTES.PRODUCTS, search: backSearch.toString() };
  const summary = product ? getProductPolicySummary(product) : undefined;
  const isFavorite = product ? favoriteIds.has(product.id) : false;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [productId]);

  const goToAuth = (path: typeof ROUTES.LOGIN | typeof ROUTES.SIGNUP) => {
    if (!product || !loginIntent) return;
    const params = new URLSearchParams(backSearch);
    params.set('intentProductId', product.id);
    params.set('intent', loginIntent);
    sessionStorage.setItem(PENDING_PRODUCT_KEY, params.toString());
    navigate(path);
  };

  return (
    <div className="@container/policy-summary tracking-[-0.03em]">
      <Link
        to={backTo}
        className="text-primary inline-flex h-10 items-center gap-2 text-sm font-bold hover:underline"
      >
        <span aria-hidden="true">←</span> 보험 상품으로 돌아가기
      </Link>

      {product && summary ? (
        <>
          <header className="mt-3 mb-7 flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                <h1 className="text-ink text-[26px]/9 font-bold break-keep sm:text-[32px]/12">
                  {product.name}
                </h1>
                <Chip
                  tone={product.canSubscribe ? 'neutral' : 'muted'}
                  className="text-ink-sub h-[26px]"
                >
                  {subscriptionLabel(product)}
                </Chip>
              </div>
              <div className="flex flex-wrap gap-2">
                {[product.plan, enrollmentType(product), product.refund, product.term].map(
                  (tag) => (
                    <Tag key={tag}>{tag}</Tag>
                  ),
                )}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-3 sm:mt-1">
              <Button
                variant="outline"
                size="lg"
                className="size-12 px-0!"
                aria-label={`${product.name} 찜`}
                aria-pressed={isFavorite}
                disabled={user?.role === 'STAFF'}
                onClick={() => {
                  if (user?.role === 'CUSTOMER') toggleFavorite(product.id);
                  else if (!user) setLoginIntent('favorite');
                }}
              >
                <HeartIcon size={20} filled={isFavorite} />
              </Button>
              <Button
                size="lg"
                className="w-[140px]"
                disabled={!product.canSubscribe || user?.role === 'STAFF'}
                onClick={() => {
                  if (user?.role === 'CUSTOMER') navigate(subscribePath(product.id));
                  else if (!user) setLoginIntent('subscribe');
                }}
              >
                가입하기
              </Button>
            </div>
          </header>

          <section
            className="bg-primary-light mb-6 min-h-[124px] rounded-2xl px-5 py-6 sm:px-7"
            aria-label="AI 핵심 요약"
          >
            <span className="border-primary text-primary inline-flex h-[26px] items-center gap-1.5 rounded-full border bg-white px-2.5 text-xs font-medium">
              <span className="flex size-3 items-center justify-center">
                <ProductSparkleIcon />
              </span>
              AI 요약 · 개발용 목업
            </span>
            <p className="text-ink mt-4 text-lg/7 font-bold break-keep">{summary.headline}</p>
          </section>

          <div className="grid gap-5 @[52rem]/policy-summary:grid-cols-2">
            {summary.sections.map((section) => (
              <PolicySummaryCard key={section.title} section={section} />
            ))}
            <Card padding="none" className="min-h-[234px] px-5 py-6 sm:px-7">
              <h2 className="text-ink mb-4 text-lg/7 font-bold">근거 조항</h2>
              <ul className="divide-line divide-y">
                {summary.evidence.map(({ label, reference }) => (
                  <li
                    key={label}
                    className="flex min-h-[54px] flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3"
                  >
                    <span className="text-ink text-sm/5.5 font-medium">{label}</span>
                    <a
                      href={summary.termsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary text-sm font-bold hover:underline"
                      aria-label={`${label}: ${reference} (약관 원문 새 창)`}
                    >
                      {reference} ↗
                    </a>
                  </li>
                ))}
              </ul>
            </Card>
          </div>

          <div className="border-line mt-7 flex flex-wrap items-center justify-between gap-4 border-t pt-6">
            <p className="text-ink-sub flex min-w-0 items-start gap-2 text-sm/5.5 font-medium">
              <InfoIcon size={16} className="mt-0.5 shrink-0" />
              정확한 내용은 약관 원문이 우선합니다. AI 요약은 이해를 돕기 위한 참고용이에요.
            </p>
            <a
              href={summary.termsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="border-primary text-primary hover:bg-primary-light inline-flex h-12 w-[200px] shrink-0 items-center justify-center rounded-xl border font-bold"
            >
              약관 원문 보러 가기<span className="sr-only"> (새 창)</span>
            </a>
          </div>

          {loginIntent && (
            <ProductLoginDialog
              intent={loginIntent}
              onClose={() => setLoginIntent(undefined)}
              onLogin={() => goToAuth(ROUTES.LOGIN)}
              onSignup={() => goToAuth(ROUTES.SIGNUP)}
            />
          )}
        </>
      ) : (
        <ErrorState message="상품을 찾을 수 없어요. 보험 상품 목록에서 다시 선택해 주세요." />
      )}
    </div>
  );
}
