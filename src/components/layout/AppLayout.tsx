import { Outlet, useMatch } from 'react-router-dom';
import { Footer } from '@/components/layout/Footer';
import { Sidebar } from '@/components/layout/Sidebar';
import { TopBar } from '@/components/layout/TopBar';
import { ROUTES } from '@/constants/routes';
import { cn } from '@/utils/cn';

/**
 * 로그인 이후(및 상품 둘러보기) 화면 공통 레이아웃
 * ┌ 상단바 (로고 · 시스템 날짜 · 프로필) ┐
 * │ 사이드바 │ 본문                     │
 * └ 푸터 ───────────────────────────────┘
 * 고객/직원은 사이드바 메뉴만 다름 (constants/navigation.ts)
 */
export function AppLayout() {
  const isProductCatalog = Boolean(useMatch(ROUTES.PRODUCTS));

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <div className="flex min-h-screen flex-col">
        <TopBar />
        <div className={cn('flex flex-1', isProductCatalog && 'max-lg:flex-col')}>
          <Sidebar compact={isProductCatalog} />
          <main
            className={cn(
              'min-w-0 flex-1 px-10 pt-2 pb-16',
              isProductCatalog && 'max-lg:px-4 max-lg:pt-6 lg:max-2xl:px-8',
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
