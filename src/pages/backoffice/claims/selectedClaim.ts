/** 07 목록에서 고른(또는 마지막으로 본) 청구. [심사 상세] 탭이 이 청구를 열어요. */
const SELECTED_KEY = 'dc_admin_selected_claim';

export const selectedClaim = {
  get: () => {
    const value = Number(sessionStorage.getItem(SELECTED_KEY));
    return Number.isFinite(value) && value > 0 ? value : null;
  },
  set: (claimId: number) => sessionStorage.setItem(SELECTED_KEY, String(claimId)),
};
