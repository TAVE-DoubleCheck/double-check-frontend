import { useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/auth/useAuth';
import { Button } from '@/components/common/Button';
import { Chip } from '@/components/common/Chip';
import { EmptyState, ErrorState } from '@/components/common/StateViews';
import { HeartIcon } from '@/components/icons';
import { productComparePath, ROUTES, subscribePath } from '@/constants/routes';
import { formatManWon, formatWon } from '@/utils/format';
import {
  enrollmentType,
  PENDING_PRODUCT_KEY,
  type InsuranceProduct,
} from './products/productCatalog';
import {
  COMPARE_MINIMUM,
  defaultComparisonConditions,
  findComparedProducts,
  getComparisonExample,
} from './products/productComparison';
import { ProductLoginDialog, type ProductIntent } from './products/ProductDialogs';
import { useFavorites } from './products/productFavorites';
import './products/product-compare.css';

const iconPath = '/images/product-compare';
const ageOptions = Array.from({ length: 31 }, (_, index) => 20 + index);
const amountOptions = Array.from({ length: 10 }, (_, index) => (index + 1) * 10_000_000);
const paymentOptions = [10, 15, 20, 30];

function ConditionSelect<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <label className="compare-condition">
      <span className="compare-condition-label">{label}</span>
      <select
        value={value}
        onChange={(event) => {
          const option = options.find((item) => String(item.value) === event.target.value);
          if (option) onChange(option.value);
        }}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <span className="compare-condition-value" aria-hidden="true">
        {options.find((option) => option.value === value)?.label}
      </span>
      <img src={`${iconPath}/chevron.svg`} alt="" width={16} height={16} />
    </label>
  );
}

const displayAmount = (amount: number | undefined) =>
  amount === undefined ? '—' : formatWon(amount);

export function ProductComparePage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { favoriteIds, toggleFavorite } = useFavorites();
  const [conditions, setConditions] = useState(defaultComparisonConditions);
  const [loginAction, setLoginAction] = useState<{ productId: string; intent: ProductIntent }>();
  const productIds = searchParams.getAll('productId');
  const selectedProducts = findComparedProducts(productIds);
  const isEmpty = productIds.length === 0;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const goToProduct = (id: string) =>
    navigate({
      pathname: ROUTES.PRODUCTS,
      search: new URLSearchParams({ productId: id }).toString(),
    });

  const goToAuth = (path: typeof ROUTES.LOGIN | typeof ROUTES.SIGNUP) => {
    if (!loginAction) return;
    const { productId, intent } = loginAction;
    const params = new URLSearchParams({ productId, intentProductId: productId, intent });
    sessionStorage.setItem(PENDING_PRODUCT_KEY, params.toString());
    navigate(path);
  };

  const rows: { label: string; render: (product: InsuranceProduct) => ReactNode }[] = [
    {
      label: '보험기간 · 납입기간',
      render: ({ term }) => `${term} · ${conditions.paymentYears}년납`,
    },
    {
      label: '주요 보장',
      render: ({ plan }) => (plan === '1종' ? '사망보험금 · 장해 50% 이상 납입면제' : '사망보험금'),
    },
    { label: '가입 방식', render: (product) => `${enrollmentType(product)} 가입` },
    { label: '해약환급금 유형', render: ({ refund }) => refund },
    {
      label: '10년 후 해약 환급금',
      render: (product) => {
        const { refundAfterTenYears } = getComparisonExample(product, conditions);
        return refundAfterTenYears === undefined ? (
          '—'
        ) : (
          <>
            <strong className="block text-base/6.5">{formatWon(refundAfterTenYears)}</strong>
            <span className="text-ink-sub block text-xs/5">예시 조건 기준</span>
          </>
        );
      },
    },
    { label: '납입면제 조건', render: () => '장해 50% 이상' },
    {
      label: '시뮬레이션',
      render: ({ supportsSimulation }) =>
        supportsSimulation ? (
          <Chip tone="info" className="h-[26px]">
            시뮬레이션 지원
          </Chip>
        ) : (
          '—'
        ),
    },
  ];

  return (
    <div className="mx-auto w-full max-w-[1576px] tracking-[-0.03em]">
      <Link
        to={ROUTES.PRODUCTS}
        className="text-primary inline-flex h-10 items-center gap-2 text-sm font-bold hover:underline"
      >
        <img src={`${iconPath}/back.svg`} alt="" width={18} height={18} />
        보험 상품으로 돌아가기
      </Link>
      <header className="mb-5 max-lg:mt-3">
        <h1 className="text-ink text-[26px]/9 font-bold sm:text-[32px]/12">상품 비교</h1>
        {selectedProducts && (
          <p className="text-ink-sub mt-1 leading-6.5">
            {selectedProducts.length}개 상품 · 아래 조건을 바꾸면 모든 열이 다시 계산돼요
          </p>
        )}
      </header>

      {!selectedProducts ? (
        isEmpty ? (
          <EmptyState message="보험 상품 목록에서 비교할 상품을 2~3개 선택해 주세요." />
        ) : (
          <ErrorState message="비교할 수 없는 상품 선택이에요. 목록에서 서로 다른 상품을 2~3개 선택해 주세요." />
        )
      ) : (
        <>
          <div
            className="bg-surface mb-6 flex flex-wrap items-center gap-3 rounded-2xl px-5 py-4"
            role="group"
            aria-label="비교 조건"
          >
            <div className="grid w-full max-w-[932px] grid-cols-2 gap-3 lg:grid-cols-4 2xl:flex-1">
              <ConditionSelect
                label="나이"
                value={conditions.age}
                options={ageOptions.map((age) => ({ value: age, label: `만 ${age}세` }))}
                onChange={(age) => setConditions({ ...conditions, age })}
              />
              <ConditionSelect
                label="성별"
                value={conditions.sex}
                options={[
                  { value: 'M', label: '남성' },
                  { value: 'W', label: '여성' },
                ]}
                onChange={(sex) => setConditions({ ...conditions, sex })}
              />
              <ConditionSelect
                label="가입금액"
                value={conditions.amount}
                options={amountOptions.map((amount) => ({
                  value: amount,
                  label: formatManWon(amount),
                }))}
                onChange={(amount) => setConditions({ ...conditions, amount })}
              />
              <ConditionSelect
                label="납입기간"
                value={conditions.paymentYears}
                options={paymentOptions.map((years) => ({ value: years, label: `${years}년납` }))}
                onChange={(paymentYears) => setConditions({ ...conditions, paymentYears })}
              />
            </div>
            <p className="text-ink-sub ml-auto text-sm/5.5 font-medium">
              예시 조건 기준으로 계산한 값이에요
            </p>
          </div>
          <div className="compare-table-wrap" role="region" aria-label="상품 비교 표" tabIndex={0}>
            <table className="compare-table">
              <colgroup>
                <col className="compare-label-column" />
                {selectedProducts.map(({ id }) => (
                  <col key={id} />
                ))}
              </colgroup>
              <thead>
                <tr>
                  <th scope="col" className="bg-surface text-ink-sub">
                    비교 항목
                  </th>
                  {selectedProducts.map((product) => (
                    <th scope="col" key={product.id}>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-lg/7 font-bold break-keep">{product.name}</p>
                          <p className="text-ink-sub mt-0.5 text-xs/5 font-normal">
                            상품코드 {product.id}
                          </p>
                        </div>
                        {selectedProducts.length > COMPARE_MINIMUM && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="-mt-1 -mr-2 size-8 px-0!"
                            aria-label={`${product.name} 비교에서 빼기`}
                            onClick={() =>
                              navigate(
                                productComparePath(productIds.filter((id) => id !== product.id)),
                              )
                            }
                          >
                            <img src={`${iconPath}/remove.svg`} alt="" width={16} height={16} />
                          </Button>
                        )}
                      </div>
                      <p className="text-ink-sub mt-3.5 text-sm/5.5 font-medium">월 보험료</p>
                      <p className="text-primary text-[28px]/12 font-bold xl:text-[36px]/12">
                        {displayAmount(getComparisonExample(product, conditions).monthlyPremium)}
                      </p>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map(({ label, render }) => (
                  <tr key={label}>
                    <th scope="row">{label}</th>
                    {selectedProducts.map((product) => (
                      <td key={product.id}>{render(product)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row">
                    <span className="sr-only">상품별 이동 및 찜</span>
                  </th>
                  {selectedProducts.map(({ id, name, canSubscribe }) => {
                    const isFavorite = favoriteIds.has(id);
                    return (
                      <td key={id}>
                        <div className="flex flex-wrap gap-2">
                          <Button
                            variant="outline"
                            className="w-24"
                            onClick={() => goToProduct(id)}
                          >
                            자세히
                          </Button>
                          <Button
                            className="w-[108px]"
                            disabled={!canSubscribe || user?.role === 'STAFF'}
                            onClick={() => {
                              if (user?.role === 'CUSTOMER') navigate(subscribePath(id));
                              else if (!user)
                                setLoginAction({ productId: id, intent: 'subscribe' });
                            }}
                          >
                            가입하기
                          </Button>
                          <Button
                            variant="outline"
                            className="size-10 px-0!"
                            aria-label={`${name} 찜`}
                            aria-pressed={isFavorite}
                            disabled={user?.role === 'STAFF'}
                            onClick={() => {
                              if (user?.role === 'CUSTOMER') toggleFavorite(id);
                              else if (!user) setLoginAction({ productId: id, intent: 'favorite' });
                            }}
                          >
                            {isFavorite ? (
                              <HeartIcon size={20} filled />
                            ) : (
                              <img src={`${iconPath}/heart.svg`} alt="" width={20} height={20} />
                            )}
                          </Button>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              </tfoot>
            </table>
          </div>
          <p className="text-ink-sub mt-5 text-sm/5.5 font-medium">
            값이 없는 칸은 ‘—’로 표시해요. 금액은 개발용 목업이며, 실제 가입 금액과 다를 수 있어요.
          </p>
        </>
      )}
      {loginAction && (
        <ProductLoginDialog
          intent={loginAction.intent}
          onClose={() => setLoginAction(undefined)}
          onLogin={() => goToAuth(ROUTES.LOGIN)}
          onSignup={() => goToAuth(ROUTES.SIGNUP)}
        />
      )}
    </div>
  );
}
