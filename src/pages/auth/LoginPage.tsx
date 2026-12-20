import { isAxiosError } from 'axios';
import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getErrorMessage } from '@/api/client';
import { homePathByRole, useAuth } from '@/auth/useAuth';
import { Button } from '@/components/common/Button';
import { PasswordField, TextField } from '@/components/form/TextField';
import { ROUTES } from '@/constants/routes';
import { IS_MOCK_ENABLED } from '@/mocks/config';
import { AuthCard } from './AuthCard';
import styles from './AuthPage.module.css';
import { getEmailError } from './authValidation';

interface LoginErrors {
  email?: string;
  password?: string;
  credentials?: string;
  request?: string;
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const { state } = useLocation();
  const from = (state as { from?: string } | null)?.from;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<LoginErrors>({});
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    let loginId = email.trim();
    let emailError = getEmailError(loginId);
    const passwordError = password ? undefined : '비밀번호를 입력해 주세요.';

    setSubmitting(true);
    try {
      // 이메일 검사 도입 전에 만들어 둔 목업 계정도 기존 아이디로 로그인할 수 있다.
      if (import.meta.env.DEV && IS_MOCK_ENABLED && email && (emailError || email !== loginId)) {
        const { findAccount } = await import('@/mocks/data/accounts');
        if (findAccount(email)) {
          loginId = email;
          emailError = undefined;
        }
      }

      setErrors({ email: emailError, password: passwordError });
      if (emailError || passwordError) return;

      const user = await login({ loginId, password });
      navigate(from ?? homePathByRole(user.role), { replace: true });
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === 401) {
        setErrors({
          credentials: getErrorMessage(error, '이메일 또는 비밀번호가 올바르지 않습니다.'),
        });
      } else {
        setErrors({ request: getErrorMessage(error, '로그인에 실패했습니다.') });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthCard
      activePath={ROUTES.LOGIN}
      title="로그인"
      description="더블체크에서 내 보험을 확인하세요."
    >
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
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setErrors((current) => ({
                  ...current,
                  email: undefined,
                  credentials: undefined,
                  request: undefined,
                }));
              }}
              errorMessage={errors.email}
            />
            <PasswordField
              name="password"
              label="비밀번호"
              placeholder="비밀번호를 입력하세요"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setErrors((current) => ({
                  ...current,
                  password: undefined,
                  credentials: undefined,
                  request: undefined,
                }));
              }}
              className={errors.credentials ? styles.credentialError : undefined}
              aria-describedby={errors.credentials ? 'login-credentials-error' : undefined}
              errorMessage={
                errors.credentials ? (
                  <span id="login-credentials-error">{errors.credentials}</span>
                ) : (
                  errors.password
                )
              }
            />
          </div>
          {errors.request && (
            <p role="alert" className="text-danger text-sm">
              {errors.request}
            </p>
          )}
          <Button type="submit" size="lg" isLoading={submitting} fullWidth>
            {submitting ? '로그인 중...' : '로그인'}
          </Button>
        </fieldset>
      </form>
    </AuthCard>
  );
}
