import { useCallback, useState } from 'react';
import { tokenStorage } from '@/auth/tokenStorage';
import { useAuth } from '@/auth/useAuth';
import type { AuthUser } from '@/types/auth';
import { products } from './productCatalog';

/**
 * 찜한 상품 저장소 (01 상품 목록의 ♡, 05 내 계약의 "찜한 상품" 탭이 함께 사용)
 * 지금은 계정별 localStorage. TODO(백엔드 확인): 찜 API가 생기면 React Query로 교체
 */
export function favoriteStorageKey(user: AuthUser | null) {
  if (user?.role !== 'CUSTOMER') return undefined;
  const accountId = /^mock-token-(\d+)$/.exec(tokenStorage.getToken() ?? '')?.[1];
  return accountId ? `dc_product_favorites_${accountId}` : undefined;
}

export function readFavorites(storageKey: string | undefined) {
  try {
    const stored: unknown = storageKey ? JSON.parse(localStorage.getItem(storageKey) ?? '[]') : [];
    if (!Array.isArray(stored)) return new Set<string>();
    return new Set(products.map(({ id }) => id).filter((id) => stored.includes(id)));
  } catch {
    return new Set<string>();
  }
}

export function writeFavorites(storageKey: string | undefined, ids: Iterable<string>) {
  if (storageKey) localStorage.setItem(storageKey, JSON.stringify([...ids]));
}

/** 지금 로그인한 고객의 찜 목록 + 찜/해제 (내 보험·마이페이지용) */
export function useFavorites() {
  const { user } = useAuth();
  const storageKey = favoriteStorageKey(user);
  const [state, setState] = useState(() => ({ storageKey, ids: readFavorites(storageKey) }));
  // 계정이 바뀌면 그 계정의 찜 목록으로 다시 읽음
  const ids = state.storageKey === storageKey ? state.ids : readFavorites(storageKey);

  const toggle = useCallback(
    (productId: string) => {
      const next = new Set(ids);
      if (next.has(productId)) next.delete(productId);
      else next.add(productId);
      writeFavorites(storageKey, next);
      setState({ storageKey, ids: next });
    },
    [ids, storageKey],
  );

  return { favoriteIds: ids, toggleFavorite: toggle };
}
