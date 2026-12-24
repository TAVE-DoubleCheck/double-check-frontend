import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { ROUTES } from '@/constants/routes';
import { LoginPage } from '@/pages/auth/LoginPage';
import { SignupPage } from '@/pages/auth/SignupPage';
import { ClaimDetailPage } from '@/pages/backoffice/ClaimDetailPage';
import { ClaimListPage } from '@/pages/backoffice/ClaimListPage';
import { DeathClaimNewPage } from '@/pages/backoffice/DeathClaimNewPage';
import { PaymentPage } from '@/pages/backoffice/PaymentPage';
import { SystemPage } from '@/pages/backoffice/SystemPage';
import { ClaimNewPage } from '@/pages/customer/ClaimNewPage';
import { MyContractsPage } from '@/pages/customer/MyContractsPage';
import { ProductAiSummaryPage } from '@/pages/customer/ProductAiSummaryPage';
import { ProductComparePage } from '@/pages/customer/ProductComparePage';
import { ProductListPage } from '@/pages/customer/ProductListPage';
import { ProductRecommendationPage } from '@/pages/customer/ProductRecommendationPage';
import { SubscribePage } from '@/pages/customer/SubscribePage';
import { ComponentGalleryPage } from '@/pages/dev/ComponentGalleryPage';
import { MyPage } from '@/pages/MyPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { GuestOnly } from '@/routes/GuestOnly';
import { RequireAuth } from '@/routes/RequireAuth';
import { RequireRole } from '@/routes/RequireRole';

export const router = createBrowserRouter([
  { path: '/', element: <Navigate to={ROUTES.PRODUCTS} replace /> },

  // ⓪ 로그인·회원가입: 로그인 안 한 사람만
  {
    element: <GuestOnly />,
    children: [
      {
        element: <AuthLayout />,
        children: [
          { path: ROUTES.LOGIN, element: <LoginPage /> },
          { path: ROUTES.SIGNUP, element: <SignupPage /> },
        ],
      },
    ],
  },

  {
    element: <AppLayout />,
    children: [
      // 01 상품 목록은 로그인 없이도 볼 수 있음 (TODO: 기획 확정 시 조정)
      { path: ROUTES.PRODUCTS, element: <ProductListPage /> },
      { path: ROUTES.PRODUCT_AI_SUMMARY, element: <ProductAiSummaryPage /> },
      { path: ROUTES.PRODUCT_COMPARE, element: <ProductComparePage /> },
      { path: ROUTES.PRODUCT_RECOMMENDATION, element: <ProductRecommendationPage /> },

      {
        element: <RequireAuth />,
        children: [
          // 마이페이지: 고객·직원 공통 (프로필 메뉴에서 들어옴)
          { path: ROUTES.MY_PAGE, element: <MyPage /> },

          // 가입자 (고객)
          {
            element: <RequireRole role="CUSTOMER" />,
            children: [
              { path: ROUTES.SUBSCRIBE, element: <SubscribePage /> },
              { path: ROUTES.MY_CONTRACTS, element: <MyContractsPage /> },
              { path: ROUTES.CLAIM_NEW, element: <ClaimNewPage /> },
            ],
          },
          // 백오피스 (직원)
          {
            element: <RequireRole role="STAFF" />,
            children: [
              { path: ROUTES.ADMIN_CLAIMS, element: <ClaimListPage /> },
              { path: ROUTES.ADMIN_DEATH_CLAIM_NEW, element: <DeathClaimNewPage /> },
              { path: ROUTES.ADMIN_CLAIM_DETAIL, element: <ClaimDetailPage /> },
              { path: ROUTES.ADMIN_PAYMENTS, element: <PaymentPage /> },
              { path: ROUTES.ADMIN_SYSTEM, element: <SystemPage /> },
            ],
          },
        ],
      },
    ],
  },

  // 개발용: 공통 컴포넌트 모아보기 (npm run dev 에서만)
  ...(import.meta.env.DEV
    ? [
        {
          element: <AppLayout />,
          children: [{ path: '/dev/components', element: <ComponentGalleryPage /> }],
        },
      ]
    : []),

  { path: '*', element: <NotFoundPage /> },
]);
