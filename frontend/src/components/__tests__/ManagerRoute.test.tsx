// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

const hookState: { loading: boolean; isManager: boolean } = { loading: false, isManager: false };

vi.mock('../../hooks/useIsManager', () => ({
  useIsManager: () => ({ ...hookState, managedBuildings: [] }),
}));

import ManagerRoute from '../ManagerRoute';

function Harness() {
  return (
    <MemoryRouter initialEntries={['/dashboard']}>
      <Routes>
        <Route element={<ManagerRoute />}>
          <Route path="/dashboard" element={<p>Dashboard vsebina</p>} />
        </Route>
        <Route path="/" element={<p>Home vsebina</p>} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => {
  hookState.loading = false;
  hookState.isManager = false;
});

afterEach(() => cleanup());

describe('ManagerRoute', () => {
  it('med nalaganjem prikaže Nalaganje…', () => {
    hookState.loading = true;
    render(<Harness />);
    expect(screen.getByText(/nalaganje/i)).toBeInTheDocument();
  });

  it('upravniku prikaže otroka', () => {
    hookState.isManager = true;
    render(<Harness />);
    expect(screen.getByText('Dashboard vsebina')).toBeInTheDocument();
  });

  it('ne-upravnika preusmeri na /', () => {
    hookState.isManager = false;
    render(<Harness />);
    expect(screen.getByText('Home vsebina')).toBeInTheDocument();
    expect(screen.queryByText('Dashboard vsebina')).not.toBeInTheDocument();
  });
});
