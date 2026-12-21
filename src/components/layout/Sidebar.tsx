import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '@/auth/useAuth';
import { HelpCircleIcon, LogoutIcon } from '@/components/icons';
import { SIDEBAR_MENU } from '@/constants/navigation';
import { ROUTES } from '@/constants/routes';
import { cn } from '@/utils/cn';

/**
 * 왼쪽 사이드바. 역할에 따라 메뉴가 바뀜 (고객: 내 보험 / 직원: 업무 관리)
 * 로그인 전(상품 둘러보기)에는 고객 메뉴를 보여줌.
 */
export function Sidebar({ compact = false }: { compact?: boolean }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const menu = SIDEBAR_MENU[user?.role ?? 'CUSTOMER'];

  const handleLogoutClick = () => {
    logout();
    navigate(ROUTES.LOGIN);
  };

  const itemClass = cn(
    'flex h-12 items-center gap-3 rounded-xl px-4 text-[15px] transition-colors',
    compact && 'max-lg:h-9 max-lg:gap-1.5 max-lg:px-2.5 max-lg:text-xs',
  );

  return (
    <aside
      className={cn(
        'sticky top-0 flex max-h-screen w-[264px] shrink-0 flex-col px-6 pt-2 pb-10',
        compact &&
          'max-lg:border-line max-lg:static max-lg:w-full max-lg:border-b max-lg:px-4 max-lg:py-2 lg:max-h-[calc(100dvh-88px)] lg:overflow-y-auto lg:max-2xl:w-56 lg:max-2xl:px-4 lg:max-2xl:pb-6',
      )}
    >
      <p className={cn('text-ink-muted mb-3 px-1 text-xs', compact && 'max-lg:sr-only')}>
        {menu.groupLabel}
      </p>
      <nav className={cn('flex flex-col gap-1', compact && 'max-lg:grid max-lg:grid-cols-3')}>
        {menu.items.map(({ label, to, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                itemClass,
                compact && 'max-lg:justify-center max-lg:px-1.5',
                isActive
                  ? 'bg-primary font-semibold text-white'
                  : 'text-ink-sub hover:bg-surface hover:text-ink',
              )
            }
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>

      <div
        className={cn(
          'mt-auto flex flex-col gap-1 pt-10',
          compact && 'max-lg:flex-row max-lg:flex-wrap max-lg:pt-1',
        )}
      >
        {/* TODO: 고객센터 페이지/링크 정해지면 연결 */}
        <a href="#" className={cn(itemClass, 'text-ink-sub hover:bg-surface')}>
          <HelpCircleIcon size={18} />
          고객센터
        </a>
        {user && (
          <button
            type="button"
            onClick={handleLogoutClick}
            className={cn(itemClass, 'text-ink-sub hover:bg-surface')}
          >
            <LogoutIcon size={18} />
            로그아웃
          </button>
        )}
      </div>
    </aside>
  );
}
