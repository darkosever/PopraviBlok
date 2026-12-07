import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

export type ManagedBuilding = { id: string; name: string };

type State = {
  loading: boolean;
  isManager: boolean;
  managedBuildings: ManagedBuilding[];
};

const INITIAL: State = { loading: true, isManager: false, managedBuildings: [] };

export function useIsManager() {
  const { session } = useAuth();
  const uid = session?.user.id;
  const [state, setState] = useState<State>(INITIAL);

  useEffect(() => {
    if (!uid) {
      setState({ loading: false, isManager: false, managedBuildings: [] });
      return;
    }
    let cancelled = false;
    supabase
      .from('memberships')
      .select('building_id, buildings(id, name)')
      .eq('user_id', uid)
      .eq('role', 'MANAGER')
      .eq('status', 'APPROVED')
      .then(({ data }) => {
        if (cancelled) return;
        const rows = (data ?? []) as { buildings: { id: string; name: string } | null }[];
        const managed: ManagedBuilding[] = rows
          .map((r) => r.buildings)
          .filter((b): b is ManagedBuilding => b !== null);
        setState({ loading: false, isManager: managed.length > 0, managedBuildings: managed });
      });
    return () => { cancelled = true; };
  }, [uid]);

  return state;
}
