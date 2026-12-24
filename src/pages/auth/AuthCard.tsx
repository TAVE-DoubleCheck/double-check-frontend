import type { ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Card } from '@/components/common/Card';
import { SegmentedControl } from '@/components/common/SegmentedControl';
import { ROUTES } from '@/constants/routes';
import { cn } from '@/utils/cn';
import styles from './AuthPage.module.css';

const AUTH_TABS = [
  { value: ROUTES.LOGIN, label: '로그인' },
  { value: ROUTES.SIGNUP, label: '회원가입' },
];

interface AuthCardProps {
  activePath: typeof ROUTES.LOGIN | typeof ROUTES.SIGNUP;
  title: string;
  description?: string;
  children: ReactNode;
}

export function AuthCard({ activePath, title, description, children }: AuthCardProps) {
  const navigate = useNavigate();
  const { state } = useLocation();

  return (
    <Card padding="none" className={cn(styles.card, 'w-full max-w-[480px] p-6 sm:p-[39px]')}>
      <div className="mb-5 text-center">
        <h1 id="auth-title" className="text-ink text-[32px] leading-[48px] font-bold">
          {title}
        </h1>
        {description && (
          <p className="text-ink-sub mt-1.5 text-base leading-[26px]">{description}</p>
        )}
      </div>
      <div className="mb-5">
        <SegmentedControl
          options={AUTH_TABS}
          value={activePath}
          onChange={(path) => {
            if (path !== activePath) navigate(path, { state });
          }}
        />
      </div>
      {children}
    </Card>
  );
}
