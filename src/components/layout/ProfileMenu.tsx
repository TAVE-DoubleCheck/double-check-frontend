import { useCallback, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/auth/useAuth';
import { ChevronDownIcon, LockIcon, LogoutIcon, UserIcon } from '@/components/icons';
import { ROUTES } from '@/constants/routes';
import { useClickOutside } from '@/hooks/useClickOutside';
import { cn } from '@/utils/cn';

/**
 * 상단바 오른쪽 프로필 (01-1 / 07-1 프로필 메뉴)
 * 누르면 내 정보 / 비밀번호 변경 / 로그아웃
 * TODO(디자인): 프로필 시안 6종 중 확정되면 모양 맞추기 (현재 "C 아바타 + 한 줄")
 */
export function ProfileMenu() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setIsOpen(false), []);
  useClickOutside(containerRef, isOpen, close);

  if (!user) {
    return (
      <Link
        to={ROUTES.LOGIN}
        className="bg-primary hover:bg-primary-dark inline-flex h-8 items-center rounded-lg px-3 text-[13px] font-semibold text-white transition-colors"
      >
        로그인
      </Link>
    );
  }

  const handleLogoutClick = () => {
    close();
    logout();
    navigate(ROUTES.LOGIN);
  };

  const menuItemClass =
    'text-ink hover:bg-surface flex h-11 w-full items-center gap-3 rounded-lg px-3 text-sm';

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        className={cn(
          'flex h-11 items-center gap-2 rounded-full border bg-white pr-3 pl-1.5 transition-colors',
          isOpen ? 'border-primary' : 'border-line hover:bg-surface',
        )}
      >
        <span className="bg-primary-light text-primary flex size-8 items-center justify-center rounded-full text-xs font-semibold">
          {user.name.slice(0, 1)}
        </span>
        <span className="text-ink text-[15px] font-bold">{user.name} 님</span>
        <ChevronDownIcon
          size={16}
          className={cn('text-ink-sub transition-transform', isOpen && 'rotate-180')}
        />
      </button>

      {isOpen && (
        <div
          role="menu"
          className="border-line shadow-pop absolute top-full right-0 z-30 mt-2 w-60 rounded-2xl border bg-white p-2"
        >
          <div className="border-line mb-2 border-b px-3 pt-2 pb-3">
            <p className="text-ink text-sm font-semibold">{user.name} 님</p>
            <p className="text-ink-sub text-xs">
              {user.role === 'STAFF' ? '직원 계정' : '고객 계정'}
            </p>
          </div>
          <Link role="menuitem" to={ROUTES.MY_PAGE} onClick={close} className={menuItemClass}>
            <UserIcon size={18} className="text-ink-sub" />내 정보
          </Link>
          <Link
            role="menuitem"
            to={`${ROUTES.MY_PAGE}?tab=password`}
            onClick={close}
            className={menuItemClass}
          >
            <LockIcon size={18} className="text-ink-sub" />
            비밀번호 변경
          </Link>
          <div className="border-line my-2 border-t" />
          <button
            role="menuitem"
            type="button"
            onClick={handleLogoutClick}
            className={menuItemClass}
          >
            <LogoutIcon size={18} className="text-ink-sub" />
            로그아웃
          </button>
        </div>
      )}
    </div>
  );
}
