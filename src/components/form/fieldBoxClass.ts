/** 입력칸 공통 모양 (TextField·Select·DatePicker가 같이 씀) */
export const fieldBoxClass = ({
  isInvalid = false,
  isFocused = false,
  isReadOnly = false,
}: {
  isInvalid?: boolean;
  isFocused?: boolean;
  isReadOnly?: boolean;
}) =>
  [
    'flex h-12 w-full items-center rounded-xl border px-4 text-[15px] transition-colors',
    isReadOnly ? 'bg-surface border-line' : 'bg-white',
    isInvalid
      ? 'border-danger'
      : isFocused
        ? 'border-primary border-[1.5px]'
        : 'border-line focus-within:border-primary',
  ].join(' ');
