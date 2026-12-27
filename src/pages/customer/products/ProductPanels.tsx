import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { Chip } from '@/components/common/Chip';
import { Tag } from '@/components/common/Tag';
import { DocumentIcon } from '@/components/icons';
import type { Role } from '@/types/auth';
import { cn } from '@/utils/cn';
import {
  enrollmentType,
  productDisclosureUrl,
  subscriptionLabel,
  type InsuranceProduct,
} from './productCatalog';

interface FavoriteButtonProps {
  product: InsuranceProduct;
  isFavorite: boolean;
  onFavorite: () => void;
  favoriteDisabled?: boolean;
}

function FavoriteButton({
  product,
  isFavorite,
  onFavorite,
  favoriteDisabled,
}: FavoriteButtonProps) {
  return (
    <Button
      variant="ghost"
      size="sm"
      aria-label={`${product.name} 찜`}
      aria-pressed={isFavorite}
      disabled={favoriteDisabled}
      onClick={onFavorite}
      className={cn('relative z-10 size-9 shrink-0 px-0', isFavorite && 'text-primary')}
    >
      <span aria-hidden="true" className="text-xl leading-none">
        {isFavorite ? '♥' : '♡'}
      </span>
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
    <div className="flex flex-wrap gap-2">
      {[product.plan, enrollmentType(product), product.refund, product.term].map((tag) => (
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
      padding="none"
      className="hover:border-primary/55 relative flex h-full min-h-[140px] flex-col gap-2 p-4 transition-colors 2xl:min-h-[154px] 2xl:p-6"
    >
      <div className="flex items-center justify-between gap-x-2">
        <h2 className="text-ink min-w-0 text-sm leading-snug font-bold 2xl:text-base">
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
        <div className="-my-1 -mr-1.5 flex shrink-0 items-center gap-1.5">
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
      <p className="text-ink-sub text-[13px] tabular-nums">상품코드 {product.id}</p>
      <div className="mt-auto flex flex-wrap items-end justify-between gap-2">
        <ProductTags product={product} />
        <label className="text-ink-sub relative z-10 flex shrink-0 cursor-pointer items-center gap-1.5 py-1 text-xs">
          <input
            type="checkbox"
            aria-label={`${product.name} 비교`}
            checked={isCompared}
            onChange={onCompare}
            className="border-line checked:border-primary checked:bg-primary focus-visible:outline-primary grid size-[18px] appearance-none place-content-center rounded-[5px] border bg-white before:h-1.5 before:w-2.5 before:-translate-y-px before:-rotate-45 before:border-b-2 before:border-l-2 before:border-white before:opacity-0 checked:before:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2"
          />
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
  onRemove: (productId: string) => void;
  onClear: () => void;
  onCompare: () => void;
}

export function ProductCompareBar({
  products,
  limit,
  limitShown,
  onRemove,
  onClear,
  onCompare,
}: ProductCompareBarProps) {
  return (
    <div className="@container/compare-bar sticky bottom-4 z-20 mt-auto pt-5 xl:-mb-12">
      {limitShown && (
        <p
          className="bg-ink pointer-events-none absolute bottom-[calc(100%-0.5rem)] left-1/2 w-max max-w-full -translate-x-1/2 rounded-full px-4 py-2 text-center text-sm text-white"
          role="alert"
        >
          최대 {limit}개까지 비교할 수 있어요
        </p>
      )}
      <Card
        padding="none"
        data-product-content
        className="shadow-pop grid grid-cols-[1fr_auto] items-center gap-3 rounded-[20px] p-4 @[56rem]/compare-bar:grid-cols-[8.5rem_minmax(0,1fr)_auto] @[56rem]/compare-bar:gap-5 @[56rem]/compare-bar:px-6"
      >
        <div className="min-w-0">
          <p
            className="text-ink flex flex-wrap items-center gap-x-3 text-sm font-semibold"
            role="status"
          >
            비교할 상품
            <span className="text-primary">
              {products.length}/{limit}
            </span>
          </p>
          <p className="text-ink-sub mt-1 text-xs">최대 {limit}개</p>
        </div>
        <ul
          aria-label="비교할 상품 목록"
          className="col-span-full row-start-2 grid min-w-0 grid-cols-3 gap-2 @[56rem]/compare-bar:col-span-1 @[56rem]/compare-bar:row-start-auto @[56rem]/compare-bar:gap-3"
        >
          {products.map((product) => (
            <li
              key={product.id}
              className="bg-surface text-ink relative flex min-h-14 min-w-0 items-center rounded-xl py-2 pr-6 pl-2 text-xs font-medium @[56rem]/compare-bar:pr-8 @[56rem]/compare-bar:pl-3"
            >
              <div className="min-w-0">
                <p className="wrap-anywhere">{product.name}</p>
                <p className="text-ink-sub mt-0.5 text-[10px] tabular-nums">
                  상품코드 {product.id}
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="absolute top-1/2 right-0.5 size-6 -translate-y-1/2 px-0 text-base"
                aria-label={`${product.name} 비교에서 빼기`}
                onClick={() => onRemove(product.id)}
              >
                <span aria-hidden="true">×</span>
              </Button>
            </li>
          ))}
          {Array.from({ length: limit - products.length }, (_, index) => (
            <li
              key={`empty-${index}`}
              className="border-line text-ink-sub flex min-h-14 items-center justify-center gap-1.5 rounded-xl border border-dashed px-1.5 text-center text-xs break-keep"
            >
              <span aria-hidden="true" className="hidden sm:inline">
                ＋
              </span>
              <span>상품을 체크해 추가</span>
            </li>
          ))}
        </ul>
        <div className="ml-auto flex gap-2">
          <Button
            variant="outline"
            size="sm"
            className="@[56rem]/compare-bar:h-12 @[56rem]/compare-bar:min-w-[88px]"
            onClick={onClear}
          >
            비우기
          </Button>
          <Button
            size="sm"
            className="@[56rem]/compare-bar:h-12 @[56rem]/compare-bar:min-w-[120px]"
            disabled={products.length < 2}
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
}

/** 01-0: 아직 상품을 선택하지 않은 경우의 상세 패널. */
export function ProductEmptyDetails() {
  return (
    <div className="border-line flex flex-col items-center justify-center gap-3 rounded-3xl border-[1.5px] border-dashed bg-white px-6 py-10 text-center 2xl:px-10 2xl:py-14">
      <div className="bg-primary-light text-primary flex size-20 items-center justify-center rounded-full">
        <DocumentIcon size={36} />
      </div>
      <h2 id="product-detail-title" className="text-ink text-xl font-bold">
        상품을 선택해 보세요
      </h2>
      <div className="text-ink-sub text-[15px] leading-6 break-keep">
        <p>
          <span className="hidden xl:inline">왼쪽 </span>목록에서 상품을 누르면
        </p>
        <p>보장 내용과 가입 조건을 여기서 바로 볼 수 있어요.</p>
      </div>
      <Button variant="outline" size="lg" disabled className="max-w-full">
        <span aria-hidden="true">✦</span> 내 조건으로 추천받기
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
}: ProductDetailsProps) {
  const canContinue = product.canSubscribe && role === 'CUSTOMER';

  return (
    <Card
      padding="none"
      className="flex flex-col gap-5 p-5 xl:min-h-[600px] 2xl:min-h-[744px] 2xl:gap-7 2xl:p-7"
    >
      <header className="space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-start gap-2 py-1">
            <h2
              id="product-detail-title"
              className="text-ink min-w-0 text-xl/7 font-bold tracking-tight wrap-anywhere break-keep 2xl:text-[23px]/7"
            >
              {product.name}
            </h2>
            <div className="flex shrink-0 pt-0.5">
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

      <section className="space-y-3 2xl:space-y-4">
        <h3 className="text-ink text-base font-bold">보장 내용</h3>
        <dl className="divide-line divide-y text-sm">
          <div className="pb-3 2xl:pb-4">
            <dt className="text-ink font-semibold">사망보험금</dt>
            <dd className="text-ink-sub mt-1.5">보험기간 중 사망하였을 때</dd>
          </div>
          <div className="pt-3 2xl:pt-4">
            <dt className="text-ink font-semibold">보험료 납입면제</dt>
            <dd className="text-ink-sub mt-1.5 leading-relaxed break-keep">
              보험료 납입기간 중 합산 장해지급률이 50% 이상이면 다음 회차부터 보험료 납입면제
            </dd>
          </div>
        </dl>
      </section>

      <section className="border-line space-y-3 border-t pt-4 2xl:space-y-4 2xl:pt-6">
        <h3 className="text-ink text-base font-bold">가입 가능한 조건</h3>
        {product.canSubscribe ? (
          <>
            <div className="flex flex-wrap gap-2">
              <Tag>10년납</Tag>
              <Tag>20년납(예시)</Tag>
              <Tag>전기납(예시)</Tag>
            </div>
            <div className="flex flex-wrap gap-2">
              <Tag>{product.term}</Tag>
              <Tag>15세~(요율표 기준)</Tag>
            </div>
          </>
        ) : (
          <p className="text-ink-sub text-sm">현재 이 서비스에서 가입할 수 없는 상품이에요.</p>
        )}
      </section>

      <div className="mt-auto space-y-2 2xl:space-y-3">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,10.5rem),1fr))] gap-2 2xl:gap-3">
          <Button variant="outline" className="2xl:h-12 2xl:rounded-xl" disabled fullWidth>
            <span aria-hidden="true">✦</span> AI 약관 요약 보기
          </Button>
          <Button variant="outline" className="2xl:h-12 2xl:rounded-xl" disabled fullWidth>
            {product.supportsSimulation ? '보험 시뮬레이션 해보기' : '해약환급금 예시표 보기'}
          </Button>
        </div>
        <a
          href={productDisclosureUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="border-primary text-primary hover:bg-primary-light focus-visible:outline-primary flex min-h-10 items-center justify-center rounded-[10px] border px-4 text-sm font-semibold 2xl:min-h-12 2xl:rounded-xl"
        >
          약관 원문 보기
          <span className="sr-only"> (새 창)</span>
        </a>
        <Button size="lg" fullWidth disabled={!canContinue} onClick={onSubscribe}>
          보험료 계산하고 가입하기
        </Button>
        <p className="text-ink-sub text-center text-xs">
          {role === 'STAFF' && product.canSubscribe
            ? '고객 계정으로 가입할 수 있어요.'
            : `우체국보험 공시 상품코드 ${product.disclosureCode}`}
        </p>
      </div>
    </Card>
  );
}
