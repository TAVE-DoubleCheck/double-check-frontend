/**
 * 목업(MSW)을 켤지.
 * - npm run dev 에서는 기본으로 켜져요. (.env 없어도 됨)
 * - 실제 백엔드에 붙이려면 .env 에 VITE_USE_MOCK=false 를 넣고 dev 서버를 다시 켜세요.
 * - 배포 빌드(npm run build)에서는 항상 꺼져요.
 */
export const IS_MOCK_ENABLED = import.meta.env.DEV && import.meta.env.VITE_USE_MOCK !== 'false';
