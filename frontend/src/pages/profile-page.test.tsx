import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import { currentUserQueryKey, type CurrentUser } from '../auth/current-user';
import { ProfilePage } from './profile-page';

const user: CurrentUser = {
  id: 'user-1',
  name: 'Ravi Kumar',
  email: 'ravi@example.com',
  role: 'employee',
  mustChangePassword: false,
};

function renderProfile() {
  const queryClient = new QueryClient({
    defaultOptions: {
      mutations: { retry: false },
      queries: { retry: false, staleTime: Infinity },
    },
  });
  queryClient.setQueryData(currentUserQueryKey, user);
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

function fill(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('ProfilePage', () => {
  it('shows the name and read-only email', () => {
    renderProfile();

    expect(screen.getByLabelText('Name')).toHaveProperty('value', 'Ravi Kumar');
    expect(screen.getByText('ravi@example.com')).toBeTruthy();
    expect(screen.queryByLabelText('Work email')).toBeNull();
  });

  it('saves a name through PATCH /me', async () => {
    const updatedUser = { ...user, name: 'Ravi K.' };
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(updatedUser), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);
    renderProfile();

    fill('Name', 'Ravi K.');
    fireEvent.click(screen.getByRole('button', { name: 'Save name' }));

    expect(await screen.findByText('Your name has been updated.')).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledWith(
      'http://api.test/api/v1/me',
      expect.objectContaining({ method: 'PATCH' }),
    );
  });

  it('checks the repeated password before sending and changes it through the API', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fetchMock);
    renderProfile();

    fill('Current password', 'Current#1');
    fill('New password', 'NewPass#2');
    fill('Repeat new password', 'Different#3');
    fireEvent.click(screen.getByRole('button', { name: 'Save new password' }));
    expect(screen.getByRole('alert').textContent).toBe(
      'The two new passwords do not match.',
    );
    expect(fetchMock).not.toHaveBeenCalled();

    fill('Repeat new password', 'NewPass#2');
    fireEvent.click(screen.getByRole('button', { name: 'Save new password' }));
    expect(
      await screen.findByText('Your password has been changed.'),
    ).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledWith(
      'http://api.test/api/v1/me/password',
      expect.objectContaining({ method: 'PATCH' }),
    );
  });
});
