import type { ReactNode } from 'react';

/** 번호가 붙은 폼 구역 제목 (가입하기의 "1 피보험자", "2 보장 조건") */
export function SectionTitle({ step, children }: { step?: number; children: ReactNode }) {
  return (
    <div className="mb-4 flex items-center gap-2.5">
      {step !== undefined && (
        <span className="bg-primary flex size-6 items-center justify-center rounded-md text-[13px] font-bold text-white">
          {step}
        </span>
      )}
      <h3 className="text-ink text-[17px] font-bold">{children}</h3>
    </div>
  );
}
