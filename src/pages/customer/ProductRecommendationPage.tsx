import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import {
  recommendationApi,
  type RecommendationRequest,
  type RecommendationResult,
} from '@/api/recommendations';
import { PageHeader } from '@/components/common/PageHeader';
import { ROUTES } from '@/constants/routes';
import { useSystemDate } from '@/hooks/useSystemDate';
import { cn } from '@/utils/cn';
import { formatManWon } from '@/utils/format';
import {
  rememberRecommendation,
  restoreRecommendation,
  type RecommendationCalculation,
} from '@/utils/recommendationSession';
import { RecommendationForm } from './recommendation/RecommendationForm';
import { RecommendationResults } from './recommendation/RecommendationResults';
import {
  filterSubscribableRecommendations,
  KEEP_PLAN_OPTIONS,
  PURPOSE_OPTIONS,
  RECOMMENDATION_ICONS,
  SEX_OPTIONS,
} from './recommendation/recommendationDisplay';
import './recommendation/product-recommendation.css';

export function ProductRecommendationPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { state } = useLocation();
  const isResultStep = searchParams.get('step') === 'result';
  const [calculation, setCalculation] = useState<RecommendationCalculation | undefined>(() => {
    const restored = isResultStep
      ? restoreRecommendation(state?.recommendationSnapshotId)
      : undefined;
    return restored && { ...restored, result: filterSubscribableRecommendations(restored.result) };
  });
  const [isLoading, setIsLoading] = useState(false);
  const [requestError, setRequestError] = useState('');
  const activeRequest = useRef<AbortController>(null);
  const headingRef = useRef<HTMLDivElement>(null);
  const businessDate = useSystemDate();
  const isResult = isResultStep && calculation !== undefined;

  useEffect(() => () => activeRequest.current?.abort(), []);

  useEffect(() => {
    window.scrollTo(0, 0);
    if (isResult) headingRef.current?.focus({ preventScroll: true });
  }, [isResult]);

  const handleSubmit = async (request: RecommendationRequest) => {
    if (activeRequest.current) return;
    setIsLoading(true);
    setRequestError('');
    const controller = new AbortController();
    activeRequest.current = controller;

    try {
      const result = await recommendationApi.postRecommendation(request, controller.signal);
      if (controller.signal.aborted) return;
      const nextCalculation = { request, result: filterSubscribableRecommendations(result) };
      const recommendationSnapshotId = rememberRecommendation(nextCalculation);
      setCalculation(nextCalculation);
      setSearchParams(
        { step: 'result' },
        {
          replace: searchParams.has('step'),
          state: recommendationSnapshotId ? { recommendationSnapshotId } : null,
        },
      );
    } catch {
      if (!controller.signal.aborted)
        setRequestError('추천 결과를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.');
    } finally {
      if (!controller.signal.aborted) {
        activeRequest.current = null;
        setIsLoading(false);
      }
    }
  };

  const title = isResult ? '추천 결과' : '내 조건으로 추천받기';
  const description = isResult
    ? describeConditions(calculation.request, calculation.result, businessDate)
    : '필수 5개만 입력하면 가입 가능한 상품 중 조건에 맞는 상품을 최대 3개 보여 드려요';

  return (
    <div
      className={cn('recommendation-page mx-auto w-full max-w-[1576px]', isResult && 'lg:-mt-1')}
    >
      <Link
        to={isResult ? ROUTES.PRODUCT_RECOMMENDATION : ROUTES.PRODUCTS}
        replace={isResult}
        className={cn(
          'text-primary mb-5 min-h-6 items-center gap-2 text-sm/5.5 font-medium hover:underline',
          isResult ? 'flex w-fit' : 'inline-flex',
        )}
      >
        <img
          src={`${RECOMMENDATION_ICONS}/${isResult ? 'result-back' : 'back'}.svg`}
          alt=""
          width={18}
          height={18}
        />
        {isResult ? '조건 다시 입력하기' : '보험 상품으로 돌아가기'}
      </Link>

      <div ref={headingRef} tabIndex={-1} aria-label={title}>
        <PageHeader
          title={title}
          description={description}
          className={isResult ? 'mb-7! [&_p]:mt-1! [&_p]:text-base/6.5!' : 'mb-8!'}
        />
      </div>

      {isResult ? (
        <RecommendationResults request={calculation.request} result={calculation.result} />
      ) : (
        <RecommendationForm
          initialValues={calculation?.request}
          onSubmit={handleSubmit}
          isLoading={isLoading}
          requestError={requestError}
        />
      )}
    </div>
  );
}

function describeConditions(
  request: RecommendationRequest,
  result: RecommendationResult,
  fallbackDate: string,
) {
  const { birthDate, sex, budgetWon, purpose, keepPlan } = request;
  const businessDate = result.items[0]?.basis.businessDate ?? fallbackDate;
  const age =
    Number(businessDate.slice(0, 4)) -
    Number(birthDate.slice(0, 4)) -
    Number(businessDate.slice(5) < birthDate.slice(5));

  return [
    `만 ${age}세`,
    SEX_OPTIONS[sex],
    `월 ${formatManWon(budgetWon)}`,
    PURPOSE_OPTIONS[purpose],
    KEEP_PLAN_OPTIONS[keepPlan],
    ...(result.healthInfoUsed ? ['건강 정보 입력함'] : []),
  ].join(' · ');
}
