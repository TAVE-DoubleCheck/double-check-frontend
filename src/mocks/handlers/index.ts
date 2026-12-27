import { adminHandlers } from '@/mocks/handlers/admin';
import { authHandlers } from '@/mocks/handlers/auth';
import { insuranceHandlers } from '@/mocks/handlers/insurance';
import { memberHandlers } from '@/mocks/handlers/members';
import { systemHandlers } from '@/mocks/handlers/system';

import { subscriptionHandlers } from '@/mocks/handlers/subscriptions';

/**
 * 모든 목업 핸들러 모음.
 * 새 화면 목업을 만들 때: handlers/도메인.ts 를 만들고 여기에 한 줄 추가하세요.
 *   예) import { productHandlers } from '@/mocks/handlers/products';
 *       export const handlers = [...authHandlers, ...productHandlers];
 */
export const handlers = [
  ...authHandlers,
  ...insuranceHandlers,
  ...memberHandlers, // GET /api/me는 여기 응답을 써요 (가입하기 화면이 쓰는 칸 포함)
  ...subscriptionHandlers,
  ...adminHandlers,
  ...systemHandlers,
];
