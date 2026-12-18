import { useId, type ReactNode, type TextareaHTMLAttributes } from 'react';
import { FormField } from '@/components/form/FormField';
import { cn } from '@/utils/cn';

interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: ReactNode;
  helperText?: ReactNode;
  errorMessage?: ReactNode;
}

/** 여러 줄 입력 (사고·질병 경위, 거절 사유) */
export function TextArea({
  label,
  helperText,
  errorMessage,
  id,
  className,
  ...rest
}: TextAreaProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <FormField
      label={label}
      htmlFor={inputId}
      helperText={helperText}
      errorMessage={errorMessage}
      className={className}
    >
      <textarea
        id={inputId}
        rows={3}
        aria-invalid={!!errorMessage || undefined}
        className={cn(
          'text-ink placeholder:text-ink-muted w-full resize-none rounded-xl border bg-white px-4 py-3 text-[15px] leading-relaxed outline-none',
          errorMessage ? 'border-danger' : 'border-line focus:border-primary',
        )}
        {...rest}
      />
    </FormField>
  );
}
