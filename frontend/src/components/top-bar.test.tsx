import { afterEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { TopBar } from './top-bar';

function renderTopBar(userRole: string) {
  render(
    <MemoryRouter>
      <TopBar
        userInitials="RK"
        userRole={userRole}
        showNavigation
        onLogout={() => undefined}
        isLoggingOut={false}
      />
    </MemoryRouter>,
  );
}

afterEach(cleanup);

it('opens the navigation menu on small screens and shows the admin link only to admins', () => {
  renderTopBar('employee');
  expect(screen.queryByRole('navigation', { name: 'Main mobile' })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
  expect(screen.getByRole('navigation', { name: 'Main mobile' })).toBeTruthy();
  expect(screen.queryByRole('link', { name: 'Admin' })).toBeNull();

  cleanup();
  renderTopBar('admin');
  fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
  expect(screen.getAllByRole('link', { name: 'Admin' })).toHaveLength(2);
});
