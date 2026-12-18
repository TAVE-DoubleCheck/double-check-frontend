import type { ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Card } from '@/components/common/Card';
import { SegmentedControl } from '@/components/common/SegmentedControl';
import { ROUTES } from '@/constants/routes';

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
    <Card padding="none" className="w-full max-w-[480px] rounded-3xl p-6 sm:p-10">
      <div className="mb-6 text-center">
        <h1 id="auth-title" className="text-ink text-[28px] leading-tight font-bold">
          {title}
        </h1>
        {description && <p className="text-ink-sub mt-2 text-sm">{description}</p>}
      </div>
      <div className="mb-6">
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
