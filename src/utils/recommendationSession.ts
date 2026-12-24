import type { RecommendationRequest, RecommendationResult } from '@/api/recommendations';

const STORAGE_KEY = 'dc_recommendation_result';

export interface RecommendationCalculation {
  request: RecommendationRequest;
  result: RecommendationResult;
}

export function clearRecommendationSnapshot() {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // 브라우저가 탭 저장소를 차단해도 인증과 추천은 계속 사용할 수 있다.
  }
}

export function rememberRecommendation(calculation: RecommendationCalculation) {
  const { request, result } = calculation;
  if (request.health || result.healthInfoUsed || !result.savable) return undefined;

  try {
    // 주소에는 추천 조건을 넣지 않고 방문 기록에는 탭 저장소를 찾을 ID만 남긴다.
    const id = crypto.randomUUID();
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ id, calculation }));
    return id;
  } catch {
    return undefined;
  }
}

export function restoreRecommendation(snapshotId: string | undefined) {
  if (!snapshotId) return undefined;

  try {
    const snapshot = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? 'null') as {
      id: string;
      calculation: RecommendationCalculation;
    } | null;
    return snapshot?.id === snapshotId ? snapshot.calculation : undefined;
  } catch {
    return undefined;
  }
}
