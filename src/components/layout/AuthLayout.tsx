import { lazy, Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { Logo } from '@/components/layout/Logo';
import { ROUTES } from '@/constants/routes';
import { useSystemDate } from '@/hooks/useSystemDate';
import { IS_MOCK_ENABLED } from '@/mocks/config';

/** 목업이 켜져 있을 때만 불러옴 → 배포 번들에는 안 들어감 */
const DevLoginPanel = IS_MOCK_ENABLED
  ? lazy(() =>
      import('@/components/dev/DevLoginPanel').then((module) => ({
        default: module.DevLoginPanel,
      })),
    )
  : null;

/** 로그인·회원가입 레이아웃: 사이드바·큰 푸터 없이 가운데 카드 + 아래 작은 링크 */
export function AuthLayout() {
  const systemDate = useSystemDate();
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <header className="flex h-[88px] items-start justify-between gap-3 px-4 pt-[30px] sm:pr-[37px] sm:pl-7">
        <Logo to={ROUTES.LANDING} />
        <span className="text-ink-sub text-xs leading-5">시스템 날짜 {systemDate}</span>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <Outlet />
      </main>
      {DevLoginPanel && (
        <Suspense fallback={null}>
          <DevLoginPanel />
        </Suspense>
      )}
      <footer className="text-ink-sub flex flex-wrap justify-center gap-x-10 gap-y-2 px-4 pb-[25px] text-sm leading-[22px] font-medium">
        <a href="#" className="hover:text-ink">
          이용약관
        </a>
        <a href="#" className="hover:text-ink">
          개인정보처리방침
        </a>
        <a href="#" className="hover:text-ink">
          고객센터
        </a>
      </footer>
    </div>
  );
}
