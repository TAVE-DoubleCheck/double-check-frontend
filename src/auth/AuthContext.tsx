import { useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useMemo, useState, type ReactNode } from 'react';
import { authApi } from '@/api/auth';
import { tokenStorage } from '@/auth/tokenStorage';
import type { AuthUser, LoginRequest } from '@/types/auth';

interface AuthContextValue {
  user: AuthUser | null;
  isLoggedIn: boolean;
  login: (body: LoginRequest) => Promise<AuthUser>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<AuthUser | null>(() =>
    tokenStorage.getToken() ? tokenStorage.getUser() : null,
  );

  const login = useCallback(
    async (body: LoginRequest) => {
      const res = await authApi.login(body);
      const nextUser: AuthUser = { name: res.name, role: res.role };
      tokenStorage.save(res.accessToken, nextUser);
      // 이전 계정의 계약·청구 캐시가 섞이지 않게 비움
      queryClient.clear();
      setUser(nextUser);
      return nextUser;
    },
    [queryClient],
  );

  const logout = useCallback(() => {
    tokenStorage.clear();
    queryClient.clear();
    setUser(null);
  }, [queryClient]);

  const value = useMemo(
    () => ({ user, isLoggedIn: user !== null, login, logout }),
    [user, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
