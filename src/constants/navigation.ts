import type { ComponentType } from 'react';
import {
  ClipboardCheckIcon,
  DocumentIcon,
  ReceiptIcon,
  ShieldIcon,
  SlidersIcon,
  WalletIcon,
} from '@/components/icons';
import { ROUTES } from '@/constants/routes';
import type { Role } from '@/types/auth';

/** 사이드바 메뉴 (역할별). 메뉴를 추가할 때는 여기만 고치세요. */
export interface NavItem {
  label: string;
  to: string;
  icon: ComponentType<{ size?: number }>;
}

export const SIDEBAR_MENU: Record<Role, { groupLabel: string; items: NavItem[] }> = {
  CUSTOMER: {
    // 4차: 그룹 라벨이 메뉴 이름("내 보험")과 겹쳐서 "메뉴"로 바뀜
    groupLabel: '메뉴',
    items: [
      { label: '보험 상품', to: ROUTES.PRODUCTS, icon: ShieldIcon },
      { label: '내 보험', to: ROUTES.MY_CONTRACTS, icon: DocumentIcon },
      { label: '보험금 청구', to: ROUTES.CLAIM_NEW, icon: ReceiptIcon },
    ],
  },
  STAFF: {
    groupLabel: '업무 관리',
    items: [
      { label: '청구 심사', to: ROUTES.ADMIN_CLAIMS, icon: ClipboardCheckIcon },
      { label: '지급', to: ROUTES.ADMIN_PAYMENTS, icon: WalletIcon },
      { label: '시스템 관리', to: ROUTES.ADMIN_SYSTEM, icon: SlidersIcon },
    ],
  },
};
