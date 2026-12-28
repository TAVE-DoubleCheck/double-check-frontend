/**
 * 라우트 경로 모음. Figma 프레임 번호를 주석으로 표시.
 * 경로를 바꿀 때는 여기만 수정하세요.
 */
export const ROUTES = {
  // ⓪ 랜딩·로그인·회원가입 (공통)
  LANDING: '/',
  LOGIN: '/login', // 02 로그인 · 02-1 로그인 오류
  SIGNUP: '/signup', // 03 회원가입 · 03-1 생년월일 선택

  // 가입자 (고객)
  PRODUCTS: '/products', // 01 보험 상품 · 01-1 프로필 메뉴
  PRODUCT_AI_SUMMARY: '/products/:productId/ai-summary', // 15 AI 약관 요약
  PRODUCT_COMPARE: '/products/compare', // 16 상품 비교
  PRODUCT_RECOMMENDATION: '/products/recommendation', // 17 · 17-1 · 17-2 맞춤 추천
  SUBSCRIBE: '/products/:productId/subscribe', // 04 가입하기 · 04-1~4 · 12 가입 불가 조합 · 12-1
  MY_CONTRACTS: '/my/contracts', // 05 내 보험(찜한 상품 탭) · 05-1 내 계약 탭 · 05-2/05-3 빈 상태 · 13 계약 실효
  CLAIM_NEW: '/my/claims/new', // 06 보험금 청구 · 06-1 · 06-2
  MY_PAGE: '/my/profile', // 19 마이페이지 (프로필 메뉴의 내 정보 · 비밀번호 변경)

  // 백오피스 (직원) — 디자인 변경 가능성 있음
  ADMIN_CLAIMS: '/admin/claims', // 07 청구 목록 · 07-1 프로필 메뉴
  ADMIN_DEATH_CLAIM_NEW: '/admin/claims/death/new', // 09 사망 청구 접수 · 09-1 · 09-2
  ADMIN_CLAIM_DETAIL: '/admin/claims/:claimId', // 08 심사 상세 · 08-1 거절 사유
  ADMIN_PAYMENTS: '/admin/payments', // 10 지급 · 14 이미 지급된 건
  ADMIN_SYSTEM: '/admin/system', // 11 시스템 관리
} as const;

export const subscribePath = (productId: string | number) =>
  ROUTES.SUBSCRIBE.replace(':productId', String(productId));

export const productAiSummaryPath = (productId: string | number) =>
  ROUTES.PRODUCT_AI_SUMMARY.replace(':productId', encodeURIComponent(String(productId)));

export function productComparePath(productIds: readonly string[]) {
  const searchParams = new URLSearchParams(productIds.map((id) => ['productId', id]));
  return `${ROUTES.PRODUCT_COMPARE}?${searchParams}`;
}

export function recommendedProductPath(productId: string, recommendedIds: readonly string[]) {
  const searchParams = new URLSearchParams({ productId });
  recommendedIds.forEach((id) => searchParams.append('recommendedProductId', id));
  return `${ROUTES.PRODUCTS}?${searchParams}`;
}

/** 05 내 보험의 탭 (?tab=favorites | contracts) */
export const myInsurancePath = (tab: 'favorites' | 'contracts', contractId?: string) =>
  `${ROUTES.MY_CONTRACTS}?tab=${tab}${contractId ? `&contractId=${contractId}` : ''}`;

export const claimDetailPath = (claimId: string | number) =>
  ROUTES.ADMIN_CLAIM_DETAIL.replace(':claimId', String(claimId));
