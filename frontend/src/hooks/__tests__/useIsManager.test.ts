// @vitest-environment jsdom
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';

// Stanje mock-a je dostopno v vsakem testu — vsak scenarij ga prepiše.
const supabaseState: { memberships: { buildings: { id: string; name: string } | null }[] } = {
  memberships: [],
};

vi.mock('../../lib/supabase', () => {
  type Builder = {
    select: (...args: unknown[]) => Builder;
    eq: (...args: unknown[]) => Builder;
    then: (resolve: (v: { data: unknown; error: null }) => void) => void;
  };
  const builder: Builder = {
    select: () => builder,
    eq: () => builder,
    then: (resolve) => resolve({ data: supabaseState.memberships, error: null }),
  };
  return { supabase: { from: () => builder } };
});

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({ session: { user: { id: 'uid-1' } }, loading: false }),
}));

// Import ŠELE po mock-ih.
import { useIsManager } from '../useIsManager';

beforeEach(() => {
  supabaseState.memberships = [];
});

describe('useIsManager', () => {
  it('ni upravnik, ko ni članstev', async () => {
    supabaseState.memberships = [];
    const { result } = renderHook(() => useIsManager());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.isManager).toBe(false);
    expect(result.current.managedBuildings).toEqual([]);
  });

  it('ni upravnik, ko query vrne samo prazne buildings (PENDING filtrirano na strežniku)', async () => {
    // Simulacija stanja, ko so članstva pending ali resident → query z role=MANAGER & status=APPROVED vrne prazno.
    supabaseState.memberships = [];
    const { result } = renderHook(() => useIsManager());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.isManager).toBe(false);
  });

  it('je upravnik z enim blokom', async () => {
    supabaseState.memberships = [{ buildings: { id: 'b-1', name: 'Blok A' } }];
    const { result } = renderHook(() => useIsManager());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.isManager).toBe(true);
    expect(result.current.managedBuildings).toEqual([{ id: 'b-1', name: 'Blok A' }]);
  });

  it('je upravnik z več bloki', async () => {
    supabaseState.memberships = [
      { buildings: { id: 'b-1', name: 'Blok A' } },
      { buildings: { id: 'b-2', name: 'Blok B' } },
    ];
    const { result } = renderHook(() => useIsManager());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.isManager).toBe(true);
    expect(result.current.managedBuildings).toHaveLength(2);
    expect(result.current.managedBuildings.map((b) => b.id)).toEqual(['b-1', 'b-2']);
  });

  it('izloči članstva brez pripadajočega bloka (null join)', async () => {
    supabaseState.memberships = [
      { buildings: null },
      { buildings: { id: 'b-1', name: 'Blok A' } },
    ];
    const { result } = renderHook(() => useIsManager());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.managedBuildings).toEqual([{ id: 'b-1', name: 'Blok A' }]);
    expect(result.current.isManager).toBe(true);
  });
});
