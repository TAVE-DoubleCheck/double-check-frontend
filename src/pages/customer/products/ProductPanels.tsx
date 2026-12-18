import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { Chip } from '@/components/common/Chip';
import { Tag } from '@/components/common/Tag';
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
  onSelect: () => void;
  onCompare: () => void;
}

export function ProductCard({
  product,
  isSelected,
  isCompared,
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
      className="hover:border-primary/55 relative flex min-h-[152px] flex-col gap-3 p-4 transition-colors min-[1450px]:p-6"
    >
      <div className="flex items-start justify-between gap-x-2">
        <h2 className="text-ink min-w-0 py-1.5 text-sm leading-snug font-bold min-[1450px]:text-base">
          <button
            type="button"
            aria-controls="product-detail"
            aria-pressed={isSelected}
            onClick={onSelect}
            className="focus-visible:after:outline-primary cursor-pointer text-left wrap-anywhere after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2"
          >
            {product.name}
          </button>
        </h2>
        <div className="-my-0.5 -mr-1.5 flex shrink-0 items-center gap-1">
          <ProductStatus product={product} />
          <FavoriteButton
            product={product}
            isFavorite={isFavorite}
            favoriteDisabled={favoriteDisabled}
            onFavorite={onFavorite}
          />
        </div>
      </div>
      <p className="text-ink-sub text-sm tabular-nums">{product.id}</p>
      <div className="mt-auto flex flex-wrap items-end justify-between gap-2">
        <ProductTags product={product} />
        <label className="text-ink-sub relative z-10 flex shrink-0 cursor-pointer items-center gap-1.5 py-1 text-xs">
          <input
            type="checkbox"
            aria-label={`${product.name} 비교`}
            checked={isCompared}
            onChange={onCompare}
            className="accent-primary size-4"
          />
          비교
        </label>
      </div>
    </Card>
  );
}

interface ProductDetailsProps extends FavoriteButtonProps {
  role?: Role;
  onSubscribe: () => void;
}

export function ProductDetails({
  product,
  isFavorite,
  onFavorite,
  role,
  onSubscribe,
}: ProductDetailsProps) {
  const canContinue = product.canSubscribe && role !== 'STAFF';

  return (
    <Card padding="none" className="space-y-7 p-5 sm:p-6 lg:p-7">
      <header className="space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 py-1">
            <h2 id="product-detail-title" className="text-ink text-xl font-bold break-keep">
              {product.name}
            </h2>
            <ProductStatus product={product} />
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

      <section className="space-y-4">
        <h3 className="text-ink text-base font-bold">보장 내용</h3>
        <dl className="divide-line divide-y text-sm">
          <div className="pb-4">
            <dt className="text-ink font-semibold">사망보험금</dt>
            <dd className="text-ink-sub mt-1.5">보험기간 중 사망하였을 때</dd>
          </div>
          <div className="pt-4">
            <dt className="text-ink font-semibold">보험료 납입면제</dt>
            <dd className="text-ink-sub mt-1.5 leading-relaxed break-keep">
              보험료 납입기간 중 합산 장해지급률이 50% 이상이면 다음 회차부터 보험료 납입면제
            </dd>
          </div>
        </dl>
      </section>

      <section className="border-line space-y-4 border-t pt-6">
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

      <div className="space-y-3">
        <div className="grid gap-2 min-[700px]:grid-cols-2 min-[1450px]:grid-cols-2 xl:grid-cols-1">
          <Button variant="outline" disabled fullWidth>
            <span aria-hidden="true">✦</span> AI 약관 요약 보기
          </Button>
          <Button variant="outline" disabled fullWidth>
            {product.supportsSimulation ? '보험 시뮬레이션 해보기' : '해약환급금 예시표 보기'}
          </Button>
        </div>
        <a
          href={productDisclosureUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="border-primary text-primary hover:bg-primary-light focus-visible:outline-primary flex min-h-12 items-center justify-center rounded-xl border px-4 text-sm font-semibold"
        >
          공식 약관 찾기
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
