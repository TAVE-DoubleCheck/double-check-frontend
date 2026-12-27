import { Outlet } from 'react-router-dom';
import { useAuth } from '@/auth/useAuth';
import { Footer } from '@/components/layout/Footer';
import { Sidebar } from '@/components/layout/Sidebar';
import { TopBar } from '@/components/layout/TopBar';
import { cn } from '@/utils/cn';

/**
 * 로그인 이후 화면 공통 레이아웃
 * ┌ 상단바 (로고 · 시스템 날짜 · 프로필) ┐
 * │ 사이드바 │ 본문                     │
 * └ 푸터 ───────────────────────────────┘
 * 고객/직원은 사이드바 메뉴만 다름 (constants/navigation.ts)
 */
export function AppLayout() {
  const { user } = useAuth();
  if (!user) return null;
  const isCustomerLayout = user.role === 'CUSTOMER';

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <div className="flex min-h-screen flex-col">
        <TopBar />
        <div className={cn('flex flex-1', isCustomerLayout && 'max-lg:flex-col')}>
          <Sidebar compact={isCustomerLayout} />
          <main
            className={cn(
              'min-w-0 flex-1 px-10 pt-2 pb-16',
              isCustomerLayout && 'max-lg:px-4 max-lg:pt-6 lg:max-2xl:px-8',
            )}
          >
            <Outlet />
          </main>
        </div>
      </div>
      <Footer />
    </div>
  );
}
