import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { getErrorMessage } from '@/api/client';
import { memberApi } from '@/api/members';
import { Button } from '@/components/common/Button';
import { Dialog } from '@/components/common/Dialog';
import { PasswordField, TextField } from '@/components/form/TextField';
import { queryKeys } from '@/hooks/useInsuranceQueries';
import { getEmailError } from '@/pages/auth/authValidation';

const MIN_PASSWORD_LENGTH = 8; // TODO(백엔드 확인): 비밀번호 규칙

/** 현재 비밀번호가 틀린 오류인지 (그 칸 아래에 보여 주려고) */
const isWrongPassword = (message: string) => message.includes('현재 비밀번호');

function DialogActions({ onClose, isPending }: { onClose: () => void; isPending: boolean }) {
  return (
    <div className="grid grid-cols-2 gap-2 pt-1">
      <Button variant="secondary" size="lg" onClick={onClose} disabled={isPending}>
        취소
      </Button>
      <Button type="submit" size="lg" isLoading={isPending}>
        변경하기
      </Button>
    </div>
  );
}

/* ───────── 이메일 변경 ───────── */

type EmailErrors = Partial<Record<'newEmail' | 'currentPassword' | 'request', string>>;

export function ChangeEmailDialog({
  currentEmail,
  onClose,
  onDone,
}: {
  currentEmail: string;
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const queryClient = useQueryClient();
  const [newEmail, setNewEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [errors, setErrors] = useState<EmailErrors>({});
  const changeEmail = useMutation({
    mutationFn: memberApi.changeEmail,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.me }),
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const email = newEmail.trim();
    const inputErrors: EmailErrors = {
      newEmail:
        getEmailError(email) ?? (email === currentEmail ? '지금 쓰는 이메일과 같아요.' : undefined),
      currentPassword: currentPassword ? undefined : '현재 비밀번호를 입력해 주세요.',
    };
    setErrors(inputErrors);
    if (Object.values(inputErrors).some(Boolean)) return;

    changeEmail.mutate(
      { newEmail: email, currentPassword },
      {
        onSuccess: () =>
          onDone(`이메일을 ${email}(으)로 바꿨어요. 다음 로그인부터 새 이메일을 써 주세요.`),
        onError: (error) => {
          const message = getErrorMessage(error, '이메일을 바꾸지 못했어요.');
          setErrors(
            isWrongPassword(message)
              ? { currentPassword: message }
              : message.includes('이메일')
                ? { newEmail: message }
                : { request: message },
          );
        },
      },
    );
  };

  return (
    <Dialog title="이메일 변경" onClose={onClose}>
      <form noValidate onSubmit={handleSubmit}>
        <fieldset disabled={changeEmail.isPending} className="min-w-0 space-y-4">
          <TextField label="지금 이메일" value={currentEmail} readOnly />
          <TextField
            label="새 이메일"
            type="email"
            autoComplete="email"
            placeholder="새 이메일을 입력하세요"
            value={newEmail}
            onChange={(event) => setNewEmail(event.target.value)}
            errorMessage={errors.newEmail}
            helperText="로그인할 때 쓰는 아이디도 함께 바뀌어요."
          />
          <PasswordField
            label="현재 비밀번호"
            autoComplete="current-password"
            placeholder="본인 확인을 위해 입력하세요"
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            errorMessage={errors.currentPassword}
          />
          {errors.request && (
            <p role="alert" className="text-danger text-[13px]">
              {errors.request}
            </p>
          )}
          <DialogActions onClose={onClose} isPending={changeEmail.isPending} />
        </fieldset>
      </form>
    </Dialog>
  );
}

/* ───────── 비밀번호 변경 ───────── */

type PasswordForm = { currentPassword: string; newPassword: string; confirm: string };
type PasswordErrors = Partial<Record<keyof PasswordForm | 'request', string>>;

export function ChangePasswordDialog({
  onClose,
  onDone,
}: {
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<PasswordForm>({
    currentPassword: '',
    newPassword: '',
    confirm: '',
  });
  const [errors, setErrors] = useState<PasswordErrors>({});
  const changePassword = useMutation({
    mutationFn: memberApi.changePassword,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.me }),
  });

  const update = (key: keyof PasswordForm, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined, request: undefined }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const inputErrors: PasswordErrors = {
      currentPassword: form.currentPassword ? undefined : '현재 비밀번호를 입력해 주세요.',
      newPassword: !form.newPassword
        ? '새 비밀번호를 입력해 주세요.'
        : form.newPassword.length < MIN_PASSWORD_LENGTH
          ? `${MIN_PASSWORD_LENGTH}자 이상으로 정해 주세요.`
          : form.newPassword === form.currentPassword
            ? '지금 쓰는 비밀번호와 다르게 정해 주세요.'
            : undefined,
      confirm: form.confirm === form.newPassword ? undefined : '새 비밀번호와 같게 입력해 주세요.',
    };
    setErrors(inputErrors);
    if (Object.values(inputErrors).some(Boolean)) return;

    changePassword.mutate(
      { currentPassword: form.currentPassword, newPassword: form.newPassword },
      {
        onSuccess: () => onDone('비밀번호를 바꿨어요. 다음 로그인부터 새 비밀번호를 써 주세요.'),
        onError: (error) => {
          const message = getErrorMessage(error, '비밀번호를 바꾸지 못했어요.');
          setErrors(isWrongPassword(message) ? { currentPassword: message } : { request: message });
        },
      },
    );
  };

  return (
    <Dialog title="비밀번호 변경" onClose={onClose}>
      <form noValidate onSubmit={handleSubmit}>
        <fieldset disabled={changePassword.isPending} className="min-w-0 space-y-4">
          <PasswordField
            label="현재 비밀번호"
            autoComplete="current-password"
            value={form.currentPassword}
            onChange={(event) => update('currentPassword', event.target.value)}
            errorMessage={errors.currentPassword}
          />
          <PasswordField
            label="새 비밀번호"
            autoComplete="new-password"
            placeholder={`${MIN_PASSWORD_LENGTH}자 이상`}
            value={form.newPassword}
            onChange={(event) => update('newPassword', event.target.value)}
            errorMessage={errors.newPassword}
          />
          <PasswordField
            label="새 비밀번호 확인"
            autoComplete="new-password"
            value={form.confirm}
            onChange={(event) => update('confirm', event.target.value)}
            errorMessage={errors.confirm}
          />
          {errors.request && (
            <p role="alert" className="text-danger text-[13px]">
              {errors.request}
            </p>
          )}
          <DialogActions onClose={onClose} isPending={changePassword.isPending} />
        </fieldset>
      </form>
    </Dialog>
  );
}

/* ───────── 회원 탈퇴 안내 ───────── */

export function WithdrawDialog({ onClose }: { onClose: () => void }) {
  return (
    <Dialog title="회원 탈퇴" onClose={onClose}>
      <p className="text-ink-sub text-sm leading-relaxed break-keep">
        유지 중인 계약이나 진행 중인 청구가 있으면 바로 탈퇴할 수 없어요. 계약 정리와 탈퇴는
        고객센터로 문의해 주세요.
      </p>
      <Button size="lg" fullWidth onClick={onClose}>
        확인
      </Button>
    </Dialog>
  );
}
