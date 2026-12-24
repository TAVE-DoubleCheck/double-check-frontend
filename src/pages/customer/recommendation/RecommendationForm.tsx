import { useState, type FormEvent } from 'react';
import type {
  HealthAnswer,
  RecommendationKeepPlan,
  RecommendationPurpose,
  RecommendationRequest,
} from '@/api/recommendations';
import type { InsuredSex } from '@/api/subscriptions';
import { useAuth } from '@/auth/useAuth';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { DatePicker } from '@/components/form/DatePicker';
import { TextField } from '@/components/form/TextField';
import { useInsuredProfile } from '@/hooks/useInsuranceQueries';
import { useSystemDate } from '@/hooks/useSystemDate';
import { cn } from '@/utils/cn';
import {
  DEMO_NOTICE,
  HEALTH_OPTIONS,
  KEEP_PLAN_OPTIONS,
  PURPOSE_OPTIONS,
  RECOMMENDATION_ICONS,
  SEX_OPTIONS,
} from './recommendationDisplay';

const PROFILE_SOURCE = '회원정보에서 가져옴';

const STEPS = [
  '입력한 조건에 맞지 않는 상품을 먼저 빼요',
  '남은 상품을 정해진 규칙으로 점수 매겨 상위 3개를 골라요',
  'AI는 순위를 정하지 않고, 고른 이유만 풀어서 설명해요',
];

interface RecommendationFormProps {
  initialValues?: RecommendationRequest;
  onSubmit: (request: RecommendationRequest) => void;
  isLoading: boolean;
  requestError: string;
}

export function RecommendationForm({
  initialValues,
  onSubmit,
  isLoading,
  requestError,
}: RecommendationFormProps) {
  const today = useSystemDate();
  const { user } = useAuth();
  const isCustomer = user?.role === 'CUSTOMER';
  const profileQuery = useInsuredProfile(isCustomer);
  const profile = isCustomer ? profileQuery.data : undefined;
  const [editedBirthDate, setEditedBirthDate] = useState(initialValues?.birthDate);
  const [editedSex, setEditedSex] = useState<InsuredSex | undefined>(initialValues?.sex);
  const [budget, setBudget] = useState(initialValues?.budgetWon.toLocaleString('ko-KR') ?? '');
  const [purpose, setPurpose] = useState<RecommendationPurpose | null>(
    initialValues?.purpose ?? null,
  );
  const [keepPlan, setKeepPlan] = useState<RecommendationKeepPlan | null>(
    initialValues?.keepPlan ?? null,
  );
  const [medicalHistory, setMedicalHistory] = useState<HealthAnswer>(
    initialValues?.health?.medicalHistory ?? 'NOT_PROVIDED',
  );
  const [familyHistoryDiabetes, setFamilyHistoryDiabetes] = useState<HealthAnswer>(
    initialValues?.health?.familyHistoryDiabetes ?? 'NOT_PROVIDED',
  );
  const [submitted, setSubmitted] = useState(false);

  const profileBirthDate = profile?.birthDate?.slice(0, 10);
  const birthDate = editedBirthDate ?? profileBirthDate ?? null;
  const sex = editedSex ?? profile?.sex ?? null;
  const isProfileBirthDate = editedBirthDate === undefined && !!profileBirthDate;
  const isProfileSex = editedSex === undefined && !!profile?.sex;
  const budgetWon = Number(budget.replace(/,/g, ''));
  const birthDateError = !birthDate
    ? '생년월일을 선택해 주세요.'
    : birthDate > today
      ? '업무 날짜 이전의 생년월일을 선택해 주세요.'
      : undefined;
  const budgetError =
    !Number.isSafeInteger(budgetWon) || budgetWon <= 0
      ? '월 예산을 1원 이상 입력해 주세요.'
      : undefined;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(true);
    if (isLoading) return;
    if (!birthDate || birthDateError || !sex || budgetError || !purpose || !keepPlan) return;

    const request: RecommendationRequest = { birthDate, sex, budgetWon, purpose, keepPlan };
    if (medicalHistory !== 'NOT_PROVIDED' || familyHistoryDiabetes !== 'NOT_PROVIDED') {
      request.health = { medicalHistory, familyHistoryDiabetes };
    }
    onSubmit(request);
  };

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(18rem,33%)]">
      <Card padding="none" className="px-4 py-6 sm:px-8 sm:py-8 2xl:px-10 2xl:py-9">
        <form onSubmit={handleSubmit} noValidate>
          <fieldset disabled={isLoading} className="min-w-0">
            <legend className="flex flex-wrap items-center gap-x-5 gap-y-1 pb-6">
              <span className="text-ink text-lg font-bold">필수 입력</span>
              <span className="text-ink-sub text-sm">5개 모두 입력해야 결과를 볼 수 있어요</span>
            </legend>

            <div className="recommendation-row">
              <span aria-hidden="true" className="text-sm font-semibold">
                생년월일
              </span>
              <DatePicker
                label={<span className="sr-only">생년월일</span>}
                value={birthDate}
                onChange={setEditedBirthDate}
                maxDate={today}
                errorMessage={submitted && birthDateError}
                className="w-full max-w-[320px] [&>label]:mb-0!"
                triggerClassName={isProfileBirthDate ? 'bg-surface! gap-2' : undefined}
                valueSuffix={isProfileBirthDate ? PROFILE_SOURCE : undefined}
                calendarIcon={
                  <img
                    src={`${RECOMMENDATION_ICONS}/calendar.svg`}
                    alt=""
                    width={16}
                    height={16}
                    className="shrink-0"
                  />
                }
              />
            </div>
            <PillRadioGroup
              name="sex"
              label="성별"
              value={sex}
              options={SEX_OPTIONS}
              onChange={setEditedSex}
              error={submitted && !sex ? '성별을 선택해 주세요.' : undefined}
              fromProfile={isProfileSex}
            />
            <div className="recommendation-row">
              <div>
                <label htmlFor="recommendation-budget" className="text-sm font-semibold">
                  월 예산
                </label>
                <p className="text-ink-sub text-xs">월 보험료로 낼 수 있는 금액</p>
              </div>
              <TextField
                id="recommendation-budget"
                inputMode="numeric"
                value={budget}
                maxLength={21}
                onChange={(event) => {
                  const digits = event.target.value.replace(/[^0-9]/g, '').replace(/^0+(?=\d)/, '');
                  setBudget(digits.replace(/\B(?=(\d{3})+(?!\d))/g, ','));
                }}
                placeholder="예: 50,000"
                suffix="원"
                className="w-full max-w-[320px]"
                errorMessage={submitted && budgetError}
              />
            </div>
            <PillRadioGroup
              name="purpose"
              label="가입 목적"
              value={purpose}
              options={PURPOSE_OPTIONS}
              onChange={setPurpose}
              error={submitted && !purpose ? '가입 목적을 선택해 주세요.' : undefined}
            />
            <PillRadioGroup
              name="keepPlan"
              label="유지 계획"
              value={keepPlan}
              options={KEEP_PLAN_OPTIONS}
              onChange={setKeepPlan}
              error={submitted && !keepPlan ? '유지 계획을 선택해 주세요.' : undefined}
            />

            <details
              open
              className="group/health bg-fill mt-4 rounded-2xl p-4 2xl:-mx-4 2xl:mt-5 2xl:px-4"
            >
              <summary className="flex cursor-pointer list-none items-center gap-3 text-sm [&::-webkit-details-marker]:hidden">
                <span className="flex flex-1 flex-wrap items-center gap-x-8 gap-y-1">
                  <strong className="text-ink text-base">선택 입력 · 건강 정보</strong>
                  <span className="text-ink-sub">입력하면 추천이 더 정확해져요</span>
                </span>
                <img
                  src={`${RECOMMENDATION_ICONS}/health-chevron.svg`}
                  alt=""
                  width={16}
                  height={16}
                  className="shrink-0 group-open/health:rotate-180"
                />
              </summary>

              <div className="bg-primary-light text-primary relative mt-4 flex min-h-10 items-center gap-3 rounded-lg px-4 py-2 text-center text-sm font-semibold">
                <img
                  src={`${RECOMMENDATION_ICONS}/lock.svg`}
                  alt=""
                  width={16}
                  height={16}
                  className="shrink-0"
                />
                <span className="flex-1 sm:pr-7">
                  건강 정보는 추천 계산에만 쓰고 저장하지 않아요
                </span>
              </div>
              <div className="mt-3">
                <PillRadioGroup
                  name="medicalHistory"
                  label="본인 병력"
                  value={medicalHistory}
                  options={HEALTH_OPTIONS}
                  onChange={setMedicalHistory}
                  optional
                />
                <PillRadioGroup
                  name="familyHistoryDiabetes"
                  label="가족력(당뇨)"
                  value={familyHistoryDiabetes}
                  options={HEALTH_OPTIONS}
                  onChange={setFamilyHistoryDiabetes}
                  optional
                />
              </div>
            </details>
          </fieldset>

          {requestError && (
            <p role="alert" className="text-danger mt-4 text-sm">
              {requestError}
            </p>
          )}

          <div className="mt-8 flex justify-end">
            <Button type="submit" size="lg" className="w-[200px] max-w-full" isLoading={isLoading}>
              추천 결과 보기
            </Button>
          </div>
        </form>
      </Card>

      <Card padding="none" className="p-5 sm:p-[26px] sm:pb-[30px]">
        <h2 className="text-ink text-lg/7 font-bold tracking-[-0.03em]">이렇게 추천해요</h2>
        <ol className="mt-6 grid gap-8 text-sm/5.5 font-medium tracking-[-0.03em]">
          {STEPS.map((step, index) => (
            <li key={step} className="grid grid-cols-[24px_minmax(0,1fr)] items-start gap-3">
              <span
                className="text-primary relative grid size-6 place-items-center text-xs/6.5"
                aria-hidden="true"
              >
                <img src={`${RECOMMENDATION_ICONS}/step.svg`} alt="" width={24} height={24} />
                <span className="absolute inset-0 grid place-items-center">{index + 1}</span>
              </span>
              <span className="pt-px text-balance break-keep">{step}</span>
            </li>
          ))}
        </ol>
        <p className="text-ink-sub mt-8 text-xs/5 tracking-[-0.03em] break-keep sm:mt-[42px]">
          {DEMO_NOTICE}
        </p>
      </Card>
    </div>
  );
}

function PillRadioGroup<T extends string>({
  name,
  label,
  value,
  options,
  onChange,
  error,
  optional = false,
  fromProfile = false,
}: {
  name: string;
  label: string;
  value: T | null;
  options: Record<T, string>;
  onChange: (value: T) => void;
  error?: string;
  optional?: boolean;
  fromProfile?: boolean;
}) {
  return (
    <div
      className={optional ? 'recommendation-row recommendation-row-optional' : 'recommendation-row'}
    >
      <span id={`recommendation-${name}-label`} className="text-sm font-semibold">
        {label}
      </span>
      <div>
        <div
          role="radiogroup"
          aria-labelledby={`recommendation-${name}-label`}
          aria-required={!optional}
          aria-invalid={!!error || undefined}
          aria-describedby={
            error
              ? `recommendation-${name}-error`
              : fromProfile
                ? `recommendation-${name}-source`
                : undefined
          }
          className="flex flex-wrap items-center gap-2"
        >
          {(Object.keys(options) as T[]).map((option) => (
            <label key={option}>
              <input
                type="radio"
                name={name}
                value={option}
                checked={value === option}
                onChange={() => onChange(option)}
                className="peer sr-only"
              />
              <span
                className={cn(
                  'border-line peer-focus-visible:outline-primary inline-flex min-h-10 cursor-pointer items-center rounded-full border bg-white px-4 py-1.5 text-sm font-medium peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-disabled:cursor-wait',
                  fromProfile
                    ? 'peer-checked:bg-surface'
                    : 'peer-checked:bg-primary peer-checked:border-primary peer-checked:text-white',
                )}
              >
                {options[option]}
              </span>
            </label>
          ))}
          {fromProfile && (
            <span id={`recommendation-${name}-source`} className="text-ink-sub text-sm">
              {PROFILE_SOURCE}
            </span>
          )}
        </div>
        {error && (
          <p
            id={`recommendation-${name}-error`}
            role="alert"
            className="text-danger mt-1.5 text-[13px]"
          >
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
