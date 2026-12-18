import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  currentUserQueryKey,
  useCurrentUser,
  type CurrentUser,
} from '../auth/current-user';
import { Button } from '../components/button';
import { GlassCard } from '../components/glass-card';
import { TextField } from '../components/text-field';
import { WakingNotice } from '../components/waking-notice';
import { ApiError, apiRequest } from '../lib/api';

function messageFor(error: unknown, fallback: string): string {
  return error instanceof ApiError && error.code !== 'UNKNOWN'
    ? error.message
    : fallback;
}

export function ProfilePage() {
  const queryClient = useQueryClient();
  const { data: user } = useCurrentUser();
  const [name, setName] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordMismatch, setPasswordMismatch] = useState(false);
  const [passwordChanged, setPasswordChanged] = useState(false);

  useEffect(() => {
    if (user) setName(user.name);
  }, [user?.name]);

  const updateName = useMutation({
    mutationFn: () =>
      apiRequest<CurrentUser>('/me', { method: 'PATCH', body: { name } }),
    onSuccess: (updatedUser) => {
      queryClient.setQueryData(currentUserQueryKey, updatedUser);
    },
  });

  const changePassword = useMutation({
    mutationFn: () =>
      apiRequest<void>('/me/password', {
        method: 'PATCH',
        body: { currentPassword, newPassword },
      }),
    onSuccess: () => {
      queryClient.setQueryData<CurrentUser | null>(
        currentUserQueryKey,
        (currentUser) =>
          currentUser
            ? { ...currentUser, mustChangePassword: false }
            : currentUser,
      );
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordChanged(true);
    },
  });

  function handleNameSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    updateName.mutate();
  }

  function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      setPasswordMismatch(true);
      setPasswordChanged(false);
      return;
    }
    setPasswordMismatch(false);
    setPasswordChanged(false);
    changePassword.mutate();
  }

  if (!user) return null;

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-bold text-ink">My Profile</h1>
      <p className="mt-2 text-indigo">Update your name and password.</p>

      <GlassCard className="mt-6 p-6 md:p-8">
        <h2 className="text-xl font-bold text-ink">Your details</h2>
        <p className="mt-4 text-sm font-semibold text-ink">Work email</p>
        <p className="mt-1 break-all text-ink">{user.email}</p>

        <form onSubmit={handleNameSubmit} className="mt-5 flex flex-col gap-4">
          <TextField
            id="profile-name"
            label="Name"
            name="name"
            autoComplete="name"
            required
            maxLength={100}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          {updateName.isError && (
            <p role="alert" className="text-sm font-semibold text-red-700">
              {messageFor(
                updateName.error,
                'We could not update your name. Please try again.',
              )}
            </p>
          )}
          {updateName.isSuccess && (
            <p role="status" className="text-sm font-semibold text-ink">
              Your name has been updated.
            </p>
          )}
          <WakingNotice active={updateName.isPending} />
          <Button type="submit" disabled={updateName.isPending}>
            Save name
          </Button>
        </form>
      </GlassCard>

      <GlassCard className="mt-6 p-6 md:p-8">
        <h2 className="text-xl font-bold text-ink">Change password</h2>
        <p className="mt-1 text-sm text-ink">
          Use a password longer than 6 characters with an uppercase letter, a
          number and a symbol. Do not repeat a character three times in a row.
        </p>
        <form
          onSubmit={handlePasswordSubmit}
          className="mt-5 flex flex-col gap-4"
        >
          <TextField
            id="profile-current-password"
            label="Current password"
            type="password"
            name="currentPassword"
            autoComplete="current-password"
            required
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
          />
          <TextField
            id="profile-new-password"
            label="New password"
            type="password"
            name="newPassword"
            autoComplete="new-password"
            required
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
          />
          <TextField
            id="profile-confirm-password"
            label="Repeat new password"
            type="password"
            name="confirmPassword"
            autoComplete="new-password"
            required
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
          />
          {passwordMismatch && (
            <p role="alert" className="text-sm font-semibold text-red-700">
              The two new passwords do not match.
            </p>
          )}
          {changePassword.isError && (
            <p role="alert" className="text-sm font-semibold text-red-700">
              {messageFor(
                changePassword.error,
                'We could not change your password. Please try again.',
              )}
            </p>
          )}
          {passwordChanged && (
            <p role="status" className="text-sm font-semibold text-ink">
              Your password has been changed.
            </p>
          )}
          <WakingNotice active={changePassword.isPending} />
          <Button type="submit" disabled={changePassword.isPending}>
            Save new password
          </Button>
        </form>
      </GlassCard>
    </div>
  );
}
