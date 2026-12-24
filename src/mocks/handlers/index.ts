import { adminHandlers } from '@/mocks/handlers/admin';
import { authHandlers } from '@/mocks/handlers/auth';
import { insuranceHandlers } from '@/mocks/handlers/insurance';
import { memberHandlers } from '@/mocks/handlers/members';
import { recommendationHandlers } from '@/mocks/handlers/recommendations';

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
  ...subscriptionHandlers,
  ...memberHandlers,
  ...recommendationHandlers,
  ...adminHandlers,
];
