import type { ClaimStatus } from '@/types/status';

/**
 * 보험금 청구 (06 · 06-1 · 06-2) 관련 타입
 * 고객 화면에서는 장해(납입면제) 청구만 신청할 수 있어요. 사망 청구는 직원이 접수(09).
 * 신청은 백엔드 POST /api/claims 와 연결. TODO(백엔드 확인): 내 청구 목록(MyClaim) 조회 API는 아직 없음
 */
export type ClaimType = 'DISABILITY' | 'DEATH';

export const CLAIM_TYPE_LABEL: Record<ClaimType, string> = {
  DISABILITY: '장해',
  DEATH: '사망',
};

export interface MyClaim {
  id: string;
  contractId: string;
  type: ClaimType;
  status: ClaimStatus;
  receivedDate: string; // 접수일
  diagnosisDate: string; // 장해 진단 확정일
  description: string;
  /** 거절된 경우 사유와 결정일 */
  rejection: { decidedDate: string; reason: string } | null;
}

export interface DisabilityClaimRequest {
  contractId: number;
  diagnosisDate: string; // YYYY-MM-DD (서버에는 accidentDate로 보냄)
  description: string; // 사고·질병 경위 (백엔드 필수)
}
