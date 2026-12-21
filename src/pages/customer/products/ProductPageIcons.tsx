/** 01 계열 시안의 원본 벡터. 기존 공통 아이콘은 변경하지 않는다. */
export function ProductSparkleIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 shrink-0" fill="currentColor">
      <path d="M8 1 9.6 6.4 15 8 9.6 9.6 8 15 6.4 9.6 1 8 6.4 6.4Z" />
    </svg>
  );
}

export function ProductDocumentIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 36 36"
      className="size-9 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
    >
      <rect x={7} y={4.5} width={22} height={27} rx={4} />
      <path d="M12.5 13h11m-11 6h11m-11 6h6" strokeLinecap="round" />
    </svg>
  );
}

export function ProductCompareCheckboxIcon({ checked }: { checked: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="size-5 shrink-0">
      {checked ? (
        <>
          <rect x={1} y={1} width={18} height={18} rx={5} className="fill-primary" />
          <path
            d="M6 10.2 8.7 12.8 14 7.4"
            fill="none"
            stroke="white"
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ) : (
        <rect
          x={1.75}
          y={1.75}
          width={16.5}
          height={16.5}
          rx={5}
          fill="white"
          className="stroke-line"
          strokeWidth={1.5}
        />
      )}
    </svg>
  );
}

export function ProductCompareSlotIcon({ remove = false }: { remove?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className="size-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
    >
      <path d={remove ? 'M4 4 12 12M12 4 4 12' : 'M8 3v10M3 8h10'} />
    </svg>
  );
}
