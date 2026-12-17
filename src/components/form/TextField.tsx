import { useId, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { fieldBoxClass } from '@/components/form/fieldBoxClass';
import { FormField } from '@/components/form/FormField';
import { EyeIcon, EyeOffIcon } from '@/components/icons';
import { cn } from '@/utils/cn';

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label?: ReactNode;
  helperText?: ReactNode;
  errorMessage?: ReactNode;
  /** 오른쪽 아이콘·단위 (예: "원") */
  suffix?: ReactNode;
}

/** 텍스트 입력칸. readOnly면 회색 바탕 (가입하기의 "회원정보에서 가져옴") */
export function TextField({
  label,
  helperText,
  errorMessage,
  suffix,
  id,
  readOnly,
  className,
  ...rest
}: TextFieldProps) {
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
      <div className={fieldBoxClass({ isInvalid: !!errorMessage, isReadOnly: readOnly })}>
        <input
          id={inputId}
          readOnly={readOnly}
          aria-invalid={!!errorMessage || undefined}
          className={cn(
            'text-ink placeholder:text-ink-muted h-full w-full min-w-0 bg-transparent outline-none',
          )}
          {...rest}
        />
        {suffix && <span className="text-ink-sub ml-2 shrink-0">{suffix}</span>}
      </div>
    </FormField>
  );
}

/** 비밀번호 입력칸 (눈 아이콘으로 보이기/숨기기) */
export function PasswordField(props: Omit<TextFieldProps, 'type' | 'suffix'>) {
  const [isVisible, setIsVisible] = useState(false);
  return (
    <TextField
      {...props}
      type={isVisible ? 'text' : 'password'}
      suffix={
        <button
          type="button"
          onClick={() => setIsVisible((prev) => !prev)}
          aria-label={isVisible ? '비밀번호 숨기기' : '비밀번호 보기'}
          className="text-ink-sub hover:text-ink flex"
        >
          {isVisible ? <EyeOffIcon /> : <EyeIcon />}
        </button>
      }
    />
  );
}
