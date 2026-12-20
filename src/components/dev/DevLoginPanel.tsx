import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { homePathByRole, useAuth } from '@/auth/useAuth';
import { TEST_ACCOUNTS } from '@/mocks/data/accounts';
import type { Role } from '@/types/auth';

/**
 * 개발용 빠른 로그인 (로그인 화면 왼쪽 아래)
 * 목업이 켜져 있을 때만 보이고, 배포 빌드에서는 렌더링 자체가 빠져요.
 * 실제 로그인 흐름(authApi → MSW → 토큰 저장)을 그대로 타요.
 */
export function DevLoginPanel() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [pendingRole, setPendingRole] = useState<Role | null>(null);

  const handleQuickLoginClick = async (role: Role) => {
    const account = TEST_ACCOUNTS.find((candidate) => candidate.role === role);
    if (!account) return;
    setPendingRole(role);
    try {
      const user = await login({ loginId: account.loginId, password: account.password });
      navigate(homePathByRole(user.role), { replace: true });
    } finally {
      setPendingRole(null);
    }
  };

  return (
    <div className="mx-auto mb-6 w-64 max-w-[calc(100%-2rem)] rounded-xl border-2 border-dashed border-amber-400 bg-amber-50 p-4 text-sm lg:fixed lg:bottom-5 lg:left-5 lg:z-50 lg:m-0">
      <p className="font-semibold text-amber-800">개발용 빠른 로그인</p>
      <p className="mt-1 text-xs text-amber-700">목업 API 사용 중 (배포에는 안 나와요)</p>
      <div className="mt-3 flex gap-2">
        {(['CUSTOMER', 'STAFF'] as const).map((role) => (
          <button
            key={role}
            type="button"
            disabled={pendingRole !== null}
            onClick={() => handleQuickLoginClick(role)}
            className="h-9 flex-1 rounded-lg bg-amber-500 font-semibold text-white hover:bg-amber-600 disabled:opacity-50"
          >
            {pendingRole === role ? '...' : role === 'CUSTOMER' ? '고객' : '직원'}
          </button>
        ))}
      </div>
      <p className="mt-3 text-[11px] leading-relaxed text-amber-700">
        customer@test.com / staff@test.com
        <br />
        lapsed@test.com (계약 실효) · new@test.com (빈 상태)
        <br />
        비밀번호 test1234
      </p>
    </div>
  );
}
