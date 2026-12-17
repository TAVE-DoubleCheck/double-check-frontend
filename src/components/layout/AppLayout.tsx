import { Outlet } from 'react-router-dom';
import { Footer } from '@/components/layout/Footer';
import { Sidebar } from '@/components/layout/Sidebar';
import { TopBar } from '@/components/layout/TopBar';

/**
 * 로그인 이후(및 상품 둘러보기) 화면 공통 레이아웃
 * ┌ 상단바 (로고 · 시스템 날짜 · 프로필) ┐
 * │ 사이드바 │ 본문                     │
 * └ 푸터 ───────────────────────────────┘
 * 고객/직원은 사이드바 메뉴만 다름 (constants/navigation.ts)
 */
export function AppLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <div className="flex min-h-screen flex-col">
        <TopBar />
        <div className="flex flex-1">
          <Sidebar />
          <main className="min-w-0 flex-1 pt-2 pr-10 pb-16 pl-10">
            <Outlet />
          </main>
        </div>
      </div>
      <Footer />
    </div>
  );
}
