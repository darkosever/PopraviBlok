// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

type Row = {
  id: string;
  title: string;
  status: 'NEW' | 'ASSIGNED' | 'IN_PROGRESS' | 'RESOLVED' | 'REOPENED';
  priority: 'LOW' | 'NORMAL' | 'URGENT';
  location: string;
  created_at: string;
  category_id: string;
  categories: { name: string } | null;
};

const apiState: { rows: Row[]; error: Error | null } = { rows: [], error: null };

vi.mock('../../lib/api/issues', () => ({
  listDashboardIssues: () =>
    apiState.error ? Promise.reject(apiState.error) : Promise.resolve(apiState.rows),
}));

vi.mock('../../hooks/useIsManager', () => ({
  useIsManager: () => ({
    loading: false,
    isManager: true,
    managedBuildings: [{ id: 'b-1', name: 'Blok A' }],
  }),
}));

vi.mock('../../hooks/useIsAdmin', () => ({
  useIsAdmin: () => ({ loading: false, isAdmin: false }),
}));

vi.mock('../../lib/supabase', () => ({
  supabase: {
    auth: { signOut: vi.fn() },
  },
}));

import ManagerDashboard from '../ManagerDashboard';

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/dashboard']}>
      <ManagerDashboard />
    </MemoryRouter>,
  );
}

const row = (overrides: Partial<Row>): Row => ({
  id: 'r1',
  title: 'Prijava',
  status: 'NEW',
  priority: 'NORMAL',
  location: 'klet',
  created_at: '2026-10-01T00:00:00Z',
  category_id: 'cat-1',
  categories: { name: 'Elektrika' },
  ...overrides,
});

beforeEach(() => {
  apiState.rows = [];
  apiState.error = null;
});

afterEach(() => cleanup());

describe('ManagerDashboard', () => {
  it('prikaže naslov strani', async () => {
    renderPage();
    expect(await screen.findByRole('heading', { name: /nadzorna plošča/i })).toBeInTheDocument();
  });

  it('prazno stanje, ko ni prijav', async () => {
    renderPage();
    expect(await screen.findByText(/v izbranem obsegu ni prijav/i)).toBeInTheDocument();
  });

  it('prikaže seznam prijav z naslovi', async () => {
    apiState.rows = [
      row({ id: 'r1', title: 'Pokvarjena luč', priority: 'URGENT' }),
      row({ id: 'r2', title: 'Puščajoč radiator', priority: 'LOW' }),
    ];
    renderPage();
    expect(await screen.findByText('Pokvarjena luč')).toBeInTheDocument();
    expect(screen.getByText('Puščajoč radiator')).toBeInTheDocument();
  });

  it('razvrsti URGENT pred LOW v DOM vrstnem redu', async () => {
    apiState.rows = [
      row({ id: 'r1', title: 'Low task', priority: 'LOW' }),
      row({ id: 'r2', title: 'Urgent task', priority: 'URGENT' }),
    ];
    renderPage();
    await screen.findByText('Low task');
    const items = screen.getAllByRole('listitem');
    expect(within(items[0]).getByText('Urgent task')).toBeInTheDocument();
    expect(within(items[1]).getByText('Low task')).toBeInTheDocument();
  });

  it('chip za URGENT zoži seznam', async () => {
    apiState.rows = [
      row({ id: 'r1', title: 'Urgentna', priority: 'URGENT' }),
      row({ id: 'r2', title: 'Običajna', priority: 'NORMAL' }),
    ];
    renderPage();
    await screen.findByText('Urgentna');
    const priorityGroup = screen.getByRole('group', { name: /prioriteta/i });
    const urgentChip = within(priorityGroup).getByRole('button', { name: /nujno/i });
    fireEvent.click(urgentChip);
    // Preveri VRSTE v listi (ne chip labelov)
    const list = screen.getByRole('list');
    expect(within(list).getByText('Urgentna')).toBeInTheDocument();
    expect(within(list).queryByText('Običajna')).not.toBeInTheDocument();
  });

  it('prikaže sporočilo o napaki in gumb Poskusi znova', async () => {
    apiState.error = new Error('Napaka pri branju');
    renderPage();
    expect(await screen.findByRole('alert')).toHaveTextContent(/napaka pri branju/i);
    expect(screen.getByRole('button', { name: /poskusi znova/i })).toBeInTheDocument();
  });
});
