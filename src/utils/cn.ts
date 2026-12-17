/** className 합치기. false·undefined는 건너뜀 */
export const cn = (...classNames: (string | false | null | undefined)[]) =>
  classNames.filter(Boolean).join(' ');
