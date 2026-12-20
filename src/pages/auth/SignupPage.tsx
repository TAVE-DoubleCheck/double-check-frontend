import { isAxiosError } from 'axios';
import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { authApi } from '@/api/auth';
import { getErrorMessage } from '@/api/client';
import { Button } from '@/components/common/Button';
import { DatePicker } from '@/components/form/DatePicker';
import { RadioGroup } from '@/components/form/RadioGroup';
import { PasswordField, TextField } from '@/components/form/TextField';
import { ROUTES } from '@/constants/routes';
import { useSystemDate } from '@/hooks/useSystemDate';
import type { SignupRequest } from '@/types/auth';
import { cn } from '@/utils/cn';
import { AuthCard } from './AuthCard';
import styles from './AuthPage.module.css';
import { getBirthDateError, getEmailError } from './authValidation';

const initialForm: SignupRequest = {
  loginId: '',
  password: '',
  name: '',
  birthDate: '',
  gender: 'MALE',
};

const genderOptions: { value: SignupRequest['gender']; label: string }[] = [
  { value: 'MALE', label: '남' },
  { value: 'FEMALE', label: '여' },
];

type SignupErrors = Partial<Record<keyof SignupRequest | 'request', string>>;

export function SignupPage() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const systemDate = useSystemDate();
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState<SignupErrors>({});
  const [submitting, setSubmitting] = useState(false);

  const update = <Key extends keyof SignupRequest>(key: Key, value: SignupRequest[Key]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined, request: undefined }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const request = { ...form, loginId: form.loginId.trim(), name: form.name.trim() };
    const inputErrors: SignupErrors = {
      loginId: getEmailError(request.loginId),
      password: request.password ? undefined : '비밀번호를 입력해 주세요.',
      name: request.name ? undefined : '이름을 입력해 주세요.',
      birthDate: getBirthDateError(request.birthDate, systemDate),
    };
    setErrors(inputErrors);
    if (Object.values(inputErrors).some(Boolean)) return;

    setSubmitting(true);
    try {
      await authApi.signup(request);
      navigate(ROUTES.LOGIN, { replace: true, state });
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === 409) {
        setErrors({ loginId: getErrorMessage(error, '이미 가입된 이메일입니다.') });
      } else {
        setErrors({ request: getErrorMessage(error, '회원가입에 실패했습니다.') });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthCard activePath={ROUTES.SIGNUP} title="회원가입">
      <form noValidate aria-labelledby="auth-title" onSubmit={handleSubmit}>
        <fieldset disabled={submitting} className="grid min-w-0 gap-5">
          <div className="grid gap-[26px]">
            <TextField
              name="email"
              label="이메일"
              type="email"
              placeholder="이메일을 입력하세요"
              autoComplete="username"
              required
              value={form.loginId}
              onChange={(event) => update('loginId', event.target.value)}
              errorMessage={errors.loginId}
            />
            <PasswordField
              name="password"
              label="비밀번호"
              placeholder="비밀번호를 입력하세요"
              autoComplete="new-password"
              required
              value={form.password}
              onChange={(event) => update('password', event.target.value)}
              errorMessage={errors.password}
            />
            <TextField
              name="name"
              label="이름"
              placeholder="이름을 입력하세요"
              autoComplete="name"
              required
              value={form.name}
              onChange={(event) => update('name', event.target.value)}
              errorMessage={errors.name}
            />
            <div className="grid gap-x-4 gap-y-6 min-[421px]:grid-cols-2">
              <DatePicker
                label="생년월일"
                value={form.birthDate || null}
                maxDate={systemDate}
                onChange={(value) => update('birthDate', value)}
                errorMessage={errors.birthDate}
                className={cn(
                  styles.birthDate,
                  'max-[420px]:[&_[aria-pressed]]:size-8 max-[420px]:[&_[role=dialog]]:w-full max-[420px]:[&_[role=dialog]]:p-3',
                )}
              />
              <RadioGroup
                name="gender"
                label="성별"
                options={genderOptions}
                value={form.gender}
                onChange={(value) => update('gender', value)}
              />
              <p className="text-ink-sub text-xs min-[421px]:col-span-2">
                생년월일과 성별은 보험료 계산에 사용됩니다.
              </p>
            </div>
          </div>
          {errors.request && (
            <p role="alert" className="text-danger text-sm">
              {errors.request}
            </p>
          )}
          <Button type="submit" size="lg" isLoading={submitting} fullWidth>
            {submitting ? '가입 중...' : '가입하기'}
          </Button>
        </fieldset>
      </form>
    </AuthCard>
  );
}
