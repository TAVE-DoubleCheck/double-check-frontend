import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { Chip } from '@/components/common/Chip';
import { Tag } from '@/components/common/Tag';

import type { Role } from '@/types/auth';
import { cn } from '@/utils/cn';
import {
  ProductCompareCheckboxIcon,
  ProductCompareSlotIcon,
  ProductDocumentIcon,
  ProductSparkleIcon,
} from './ProductPageIcons';
import {
  DIABETES_PRODUCT_CODE,
  enrollmentType,
  productDisclosureUrl,
  subscriptionLabel,
  type InsuranceProduct,
} from './productCatalog';
import { COMPARE_MINIMUM } from './productComparison';

interface FavoriteButtonProps {
  product: InsuranceProduct;
  isFavorite: boolean;
  onFavorite: () => void;
  favoriteDisabled?: boolean;
}

export function FavoriteButton({
  product,
  isFavorite,
  onFavorite,
  favoriteDisabled,
  className,
}: FavoriteButtonProps & { className?: string }) {
  return (
    <Button
      variant="ghost"
      size="sm"
      aria-label={`${product.name} 찜`}
      aria-pressed={isFavorite}
      disabled={favoriteDisabled}
      onClick={onFavorite}
      className={cn(
        'relative z-10 size-8 shrink-0 px-0!',
        isFavorite && 'text-primary!',
        className,
      )}
    >
      {/* 상품 화면 Figma 찜 아이콘 (20×20). 공통 HeartIcon은 변경하지 않음. */}
      <svg
        aria-hidden="true"
        viewBox="0 0 20 20"
        className="size-5 shrink-0"
        fill={isFavorite ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinejoin="round"
      >
        <path
          transform="translate(3.5 4.6)"
          d="M6.5 11.8C6.5 11.8 0 8 0 3.6C0 1.6 1.5 0 3.5 0C4.8 0 5.9 .7 6.5 1.7C7.1 .7 8.2 0 9.5 0C11.5 0 13 1.6 13 3.6C13 8 6.5 11.8 6.5 11.8Z"
        />
      </svg>
    </Button>
  );
}

function ProductStatus({ product }: { product: InsuranceProduct }) {
  return (
    <Chip tone={product.canSubscribe ? 'neutral' : 'muted'}>{subscriptionLabel(product)}</Chip>
  );
}

function ProductTags({ product }: { product: InsuranceProduct }) {
  return (
    <div className="product-card-tags flex flex-wrap items-center gap-2">
      {[product.plan, enrollmentType(product), product.refund, product.term]
        .filter(Boolean)
        .map((tag) => (
          <Tag key={tag}>{tag}</Tag>
        ))}
    </div>
  );
}

interface ProductCardProps extends FavoriteButtonProps {
  isSelected: boolean;
  isCompared: boolean;
  isRecommended?: boolean;
  onSelect: () => void;
  onCompare: () => void;
}

export function ProductCard({
  product,
  isSelected,
  isCompared,
  isRecommended,
  isFavorite,
  favoriteDisabled,
  onSelect,
  onCompare,
  onFavorite,
}: ProductCardProps) {
  return (
    <Card
      isSelected={isSelected}
      data-selected={isSelected}
      padding="none"
      className="product-card-panel relative flex h-full min-h-[140px] flex-col gap-2 p-4 @[360px]/product-card:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <h2 className="product-card-title text-ink min-w-[min(100%,9rem)] flex-1 font-bold">
          <button
            type="button"
            aria-controls={isSelected ? 'product-detail' : undefined}
            aria-pressed={isSelected}
            onClick={onSelect}
            className="focus-visible:after:outline-primary cursor-pointer text-left wrap-anywhere after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2"
          >
            {product.name}
          </button>
        </h2>
        <div className="-my-1 flex shrink-0 items-center gap-1.5 2xl:gap-2">
          {isRecommended && <Chip tone="info">내 조건 맞춤</Chip>}
          <ProductStatus product={product} />
          <FavoriteButton
            product={product}
            isFavorite={isFavorite}
            favoriteDisabled={favoriteDisabled}
            onFavorite={onFavorite}
          />
        </div>
      </div>
      <p className="text-ink-sub text-sm/5.5 font-medium tabular-nums">상품코드 {product.id}</p>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
        <ProductTags product={product} />
        <label className="product-card-compare text-ink-sub relative z-10 flex shrink-0 cursor-pointer items-center gap-1 py-1 text-xs font-medium">
          <input
            type="checkbox"
            aria-label={`${product.name} 비교`}
            checked={isCompared}
            onChange={onCompare}
            className="peer sr-only"
          />
          <span className="peer-focus-visible:outline-primary rounded-[5px] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2">
            <ProductCompareCheckboxIcon checked={isCompared} />
          </span>
          비교
        </label>
      </div>
    </Card>
  );
}

interface ProductCompareBarProps {
  products: InsuranceProduct[];
  limit: number;
  limitShown: boolean;
  emptySlotLabel?: string;
  className?: string;
  onRemove: (productId: string) => void;
  onClear: () => void;
  onCompare: () => void;
}

export function ProductCompareBar({
  products,
  limit,
  limitShown,
  emptySlotLabel = '상품을 체크해 추가',
  className,
  onRemove,
  onClear,
  onCompare,
}: ProductCompareBarProps) {
  return (
    <div
      className={cn(
        '@container/compare-bar sticky bottom-4 z-20 mt-auto pt-5 xl:bottom-6 xl:-mb-12',
        className,
      )}
    >
      {limitShown && (
        <p
          className="bg-ink shadow-pop pointer-events-none absolute bottom-[calc(100%+4px)] left-1/2 flex min-h-13 w-[300px] max-w-full -translate-x-1/2 items-center justify-center rounded-full px-4 py-2 text-center text-sm text-white"
          role="alert"
        >
          최대 {limit}개까지 비교할 수 있어요
        </p>
      )}
      <Card
        padding="none"
        data-product-content
        className="product-compare-grid shadow-pop rounded-[20px]"
      >
        <div className="product-compare-summary min-w-0">
          <p
            className="text-ink flex flex-wrap items-center gap-x-3 text-sm/6.5 font-bold"
            role="status"
          >
            비교할 상품
            <span className="text-primary">
              {products.length}/{limit}
            </span>
          </p>
          <p className="text-ink-sub mt-0.5 text-xs/5">최대 {limit}개</p>
        </div>
        <ul
          aria-label="비교할 상품 목록"
          className="product-compare-slots grid min-w-0 grid-cols-3 gap-2 @[64rem]/compare-bar:gap-3"
        >
          {products.map((product) => (
            <li
              key={product.id}
              className="product-compare-slot bg-surface text-ink relative flex min-h-14 min-w-0 items-center rounded-xl py-2 pr-6 pl-2 text-xs"
            >
              <div className="min-w-0">
                <p className="font-bold wrap-anywhere @[64rem]/compare-bar:text-sm/6.5">
                  {product.name}
                </p>
                <p className="text-ink-sub text-[10px] wrap-anywhere tabular-nums @[64rem]/compare-bar:text-xs/5">
                  상품코드 {product.id}
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="absolute top-1/2 right-0.5 size-6 -translate-y-1/2 px-0! text-base"
                aria-label={`${product.name} 비교에서 빼기`}
                onClick={() => onRemove(product.id)}
              >
                <ProductCompareSlotIcon remove />
              </Button>
            </li>
          ))}
          {Array.from({ length: limit - products.length }, (_, index) => (
            <li
              key={`empty-${index}`}
              className="border-line text-ink-sub flex min-h-14 items-center justify-center gap-1.5 rounded-xl border border-dashed px-1.5 text-center text-xs break-keep @[64rem]/compare-bar:text-sm"
            >
              <ProductCompareSlotIcon />
              <span>{emptySlotLabel}</span>
            </li>
          ))}
        </ul>
        <div className="product-compare-actions ml-auto flex flex-wrap justify-end gap-2">
          <Button
            variant="outline"
            size="sm"
            className="@[64rem]/compare-bar:h-12 @[64rem]/compare-bar:min-w-[88px] @[64rem]/compare-bar:rounded-xl @[64rem]/compare-bar:text-base"
            onClick={onClear}
          >
            비우기
          </Button>
          <Button
            size="sm"
            className="@[64rem]/compare-bar:h-12 @[64rem]/compare-bar:min-w-[120px] @[64rem]/compare-bar:rounded-xl @[64rem]/compare-bar:text-base"
            disabled={products.length < COMPARE_MINIMUM}
            onClick={onCompare}
          >
            비교하기
          </Button>
        </div>
      </Card>
    </div>
  );
}

interface ProductDetailsProps extends FavoriteButtonProps {
  role: Role;
  onSubscribe: () => void;
  onAiSummary: () => void;
}

/** 01-0: 아직 상품을 선택하지 않은 경우의 상세 패널. */
export function ProductEmptyDetails({ onRecommend }: { onRecommend: () => void }) {
  return (
    <div className="product-empty-detail border-line flex flex-col items-center justify-center gap-3 rounded-3xl border-[1.5px] border-dashed bg-white px-6 py-10 text-center">
      <div className="bg-primary-light text-primary flex size-20 items-center justify-center rounded-full">
        <ProductDocumentIcon />
      </div>
      <h2 id="product-detail-title" className="text-ink text-xl/6 font-bold">
        상품을 선택해 보세요
      </h2>
      <div className="text-ink-sub text-[15px] leading-6 break-keep">
        <p>
          <span className="hidden xl:inline">왼쪽 </span>목록에서 상품을 누르면
        </p>
        <p>보장 내용과 가입 조건을 여기서 바로 볼 수 있어요.</p>
      </div>
      <Button
        variant="outline"
        size="lg"
        onClick={onRecommend}
        className="w-[212px] max-w-full px-2!"
      >
        <ProductSparkleIcon /> 내 조건으로 추천받기
      </Button>
    </div>
  );
}

export function ProductDetails({
  product,
  isFavorite,
  onFavorite,
  role,
  onSubscribe,
  onAiSummary,
}: ProductDetailsProps) {
  const canContinue = product.canSubscribe && role === 'CUSTOMER';
  const isDiabetes = product.id === DIABETES_PRODUCT_CODE;

  return (
    <Card
      padding="none"
      className="product-detail-panel flex flex-col gap-5 rounded-[20px] p-5 xl:min-h-[600px]"
    >
      <header className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            <h2
              id="product-detail-title"
              className="product-detail-title text-ink min-w-0 text-xl/7 font-bold wrap-anywhere break-keep"
            >
              {product.name}
            </h2>
            <div className="flex shrink-0">
              <ProductStatus product={product} />
            </div>
          </div>
          <FavoriteButton
            product={product}
            isFavorite={isFavorite}
            favoriteDisabled={role === 'STAFF'}
            onFavorite={onFavorite}
          />
        </div>
        <ProductTags product={product} />
      </header>

      <section className="space-y-1">
        <h3 className="product-detail-heading text-ink font-bold">보장 내용</h3>
        {isDiabetes ? (
          <p className="text-ink-sub py-3 text-sm/5.5">
            당뇨 관련 보장의 세부 조건과 지급 기준은 약관에서 확인해 주세요.
          </p>
        ) : (
          <dl className="text-sm/5.5">
            <div className="product-coverage-row border-line border-b">
              <dt className="text-ink text-sm/5.5 font-semibold">사망보험금</dt>
              <dd className="text-ink-sub mt-1">보험기간 중 사망하였을 때</dd>
            </div>
            <div className="product-coverage-row border-line border-b">
              <dt className="text-ink text-sm/5.5 font-semibold">보험료 납입면제</dt>
              <dd className="text-ink-sub mt-1 break-keep">
                보험료 납입기간 중 합산 장해지급률이 50% 이상이면 다음 회차부터 보험료 납입면제
              </dd>
            </div>
          </dl>
        )}
      </section>

      <section className="space-y-3">
        <h3 className="product-detail-heading text-ink font-bold">가입 가능한 조건</h3>
        {product.canSubscribe ? (
          <>
            <div className="product-detail-tags flex flex-wrap items-center gap-2">
              <Tag>10년납</Tag>
              <Tag>20년납(예시)</Tag>
              <Tag>전기납(예시)</Tag>
            </div>
            <div className="product-detail-tags flex flex-wrap items-center gap-2">
              <Tag>{product.term}</Tag>
              <Tag>15세~(요율표 기준)</Tag>
            </div>
          </>
        ) : (
          <p className="text-ink-sub text-sm">현재 이 서비스에서 가입할 수 없는 상품이에요.</p>
        )}
      </section>

      <div className="mt-auto space-y-2 2xl:space-y-3">
        <div className="product-detail-actions">
          <Button
            variant="outline"
            size="md"
            className="@[28rem]/product-detail:rounded-xl @[28rem]/product-detail:text-base"
            onClick={onAiSummary}
            disabled={isDiabetes}
            fullWidth
          >
            <ProductSparkleIcon /> AI 약관 요약 보기
          </Button>
          <Button
            variant="outline"
            size="md"
            className="@[28rem]/product-detail:rounded-xl @[28rem]/product-detail:text-base"
            disabled
            fullWidth
          >
            {product.supportsSimulation ? '보험 시뮬레이션 해보기' : '해약환급금 예시표 보기'}
          </Button>
        </div>
        <a
          href={productDisclosureUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="border-primary text-primary hover:bg-primary-light focus-visible:outline-primary flex min-h-10 items-center justify-center rounded-[10px] border px-4 text-sm font-semibold @[28rem]/product-detail:min-h-12 @[28rem]/product-detail:rounded-xl @[28rem]/product-detail:text-base"
        >
          약관 원문 보기
          <span className="sr-only"> (새 창)</span>
        </a>
        <Button
          size="md"
          className="@[28rem]/product-detail:h-12 @[28rem]/product-detail:rounded-xl @[28rem]/product-detail:text-base"
          fullWidth
          disabled={!canContinue}
          onClick={onSubscribe}
        >
          보험료 계산하고 가입하기
        </Button>
        <p className="text-ink-sub text-center text-xs/5">
          {role === 'STAFF' && product.canSubscribe
            ? '고객 계정으로 가입할 수 있어요.'
            : `우체국보험 공시 상품코드 ${product.disclosureCode}`}
        </p>
      </div>
    </Card>
  );
}
