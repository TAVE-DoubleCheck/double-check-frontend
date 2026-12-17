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
export function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const menu = SIDEBAR_MENU[user?.role ?? 'CUSTOMER'];

  const handleLogoutClick = () => {
    logout();
    navigate(ROUTES.LOGIN);
  };

  const itemClass = 'flex h-12 items-center gap-3 rounded-xl px-4 text-[15px] transition-colors';

  return (
    <aside className="sticky top-0 flex max-h-screen w-[264px] shrink-0 flex-col px-6 pt-2 pb-10">
      <p className="text-ink-muted mb-3 px-1 text-xs">{menu.groupLabel}</p>
      <nav className="flex flex-col gap-1">
        {menu.items.map(({ label, to, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                itemClass,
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

      <div className="mt-auto flex flex-col gap-1 pt-10">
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
