import { useAuth } from '@/auth/useAuth';
import { Logo } from '@/components/layout/Logo';
import { ProfileMenu } from '@/components/layout/ProfileMenu';
import { SystemDateChip } from '@/components/layout/SystemDateChip';
import { ROUTES } from '@/constants/routes';

/** 상단바: 로고 · 시스템 날짜 · 프로필 */
export function TopBar() {
  const { user } = useAuth();

  return (
    <header className="flex h-[88px] items-center justify-between gap-2 px-4 sm:px-7 lg:pr-10">
      <Logo to={ROUTES.PRODUCTS} />
      <div className="flex items-center gap-4">
        {user && (
          <div className="hidden sm:block">
            <SystemDateChip />
          </div>
        )}
        <ProfileMenu />
      </div>
    </header>
  );
}
