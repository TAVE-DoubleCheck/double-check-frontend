import type { ReactNode } from 'react';

/**
 * 라벨 + 입력 + 도움말/오류 문구 묶음.
 * 오류가 있으면 도움말 대신 빨간 오류 문구를 보여줌.
 */
export function FormField({
  label,
  htmlFor,
  helperText,
  errorMessage,
  children,
  className,
}: {
  label?: ReactNode;
  htmlFor?: string;
  helperText?: ReactNode;
  errorMessage?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={htmlFor} className="text-ink mb-2 block text-sm font-semibold">
          {label}
        </label>
      )}
      {children}
      {errorMessage ? (
        <p role="alert" className="text-danger mt-1.5 text-[13px]">
          {errorMessage}
        </p>
      ) : (
        helperText && <p className="text-ink-sub mt-1.5 text-xs">{helperText}</p>
      )}
    </div>
  );
}
