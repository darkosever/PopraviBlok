import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AppHeader from '../components/AppHeader';
import FilterChips from '../components/FilterChips';
import StatusCounters from '../components/StatusCounters';
import { useIsManager } from '../hooks/useIsManager';
import { listDashboardIssues } from '../lib/api/issues';
import { countByStatus, COUNTED_STATUSES, type CountedStatus } from '../lib/dashboard/count';
import { filterIssues, type FilterState } from '../lib/dashboard/filter';
import { sortByPriorityAndAge } from '../lib/dashboard/sort';
import { ageInDays } from '../lib/dashboard/age';
import { PRIORITY_LABEL, STATUS_LABEL } from '../lib/issueLabels';
import type { Enums } from '../lib/database.types';
import './manager-dashboard.css';

type DashboardIssue = {
  id: string;
  title: string;
  status: Enums<'issue_status'>;
  priority: Enums<'issue_priority'>;
  location: string;
  created_at: string;
  category_id: string;
  categories: { name: string } | null;
};

const PRIORITIES: Enums<'issue_priority'>[] = ['URGENT', 'NORMAL', 'LOW'];

const EMPTY_FILTER: FilterState = { statuses: [], categories: [], priorities: [] };

function pluralDays(n: number): string {
  if (n === 0) return 'danes';
  if (n === 1) return '1 dan';
  if (n === 2) return '2 dni';
  if (n < 5) return `${n} dni`;
  return `${n} dni`;
}

export default function ManagerDashboard() {
  const { loading: managerLoading, managedBuildings } = useIsManager();
  const navigate = useNavigate();

  const [buildingId, setBuildingId] = useState<string | null>(null);
  const [rows, setRows] = useState<DashboardIssue[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterState>(EMPTY_FILTER);
  const [reloadKey, setReloadKey] = useState(0);

  // Ob prvi pripravljenosti managerLoading false → nastavi privzeti blok.
  useEffect(() => {
    if (managerLoading) return;
    if (!buildingId && managedBuildings.length > 0) {
      setBuildingId(managedBuildings[0].id);
    }
  }, [managerLoading, managedBuildings, buildingId]);

  // Fetch prijav za izbrani blok.
  useEffect(() => {
    if (!buildingId) return;
    let cancelled = false;
    setLoading(true);
    listDashboardIssues(buildingId)
      .then((data) => {
        if (cancelled) return;
        setRows(data as DashboardIssue[]);
        setError(null);
      })
      .catch((e) => !cancelled && setError((e as Error).message))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [buildingId, reloadKey]);

  // Opcije za chip-e kategorij: distinct iz naloženih prijav.
  const categoryOptions = useMemo(() => {
    const seen = new Map<string, string>();
    for (const r of rows) {
      if (!seen.has(r.category_id)) {
        seen.set(r.category_id, r.categories?.name ?? 'Neznana kategorija');
      }
    }
    return [...seen.entries()].map(([id, label]) => ({ id, label }));
  }, [rows]);

  // Če filter kategorije ne obstaja več v opcijah, ga počisti (compromise iz plan.md §4a).
  useEffect(() => {
    if (filter.categories.length === 0) return;
    const existing = new Set(categoryOptions.map((o) => o.id));
    const kept = filter.categories.filter((id) => existing.has(id));
    if (kept.length !== filter.categories.length) {
      setFilter((f) => ({ ...f, categories: kept }));
    }
  }, [categoryOptions, filter.categories]);

  const counts = useMemo(() => countByStatus(rows), [rows]);

  const priorityCounts = useMemo(() => {
    const c: Record<Enums<'issue_priority'>, number> = { URGENT: 0, NORMAL: 0, LOW: 0 };
    for (const r of rows) c[r.priority] += 1;
    return c;
  }, [rows]);

  const visible = useMemo(
    () => sortByPriorityAndAge(filterIssues(rows, filter)),
    [rows, filter],
  );

  function toggleIn<T extends string>(list: T[], id: T): T[] {
    return list.includes(id) ? list.filter((v) => v !== id) : [...list, id];
  }

  function toggleStatus(id: Enums<'issue_status'>) {
    setFilter((f) => ({ ...f, statuses: toggleIn(f.statuses, id) }));
  }
  function togglePriority(id: Enums<'issue_priority'>) {
    setFilter((f) => ({ ...f, priorities: toggleIn(f.priorities, id) }));
  }
  function toggleCategory(id: string) {
    setFilter((f) => ({ ...f, categories: toggleIn(f.categories, id) }));
  }

  function clearFilters() {
    setFilter(EMPTY_FILTER);
  }

  if (managerLoading) {
    return (
      <>
        <AppHeader />
        <main className="mgr-dashboard"><p>Nalaganje…</p></main>
      </>
    );
  }

  return (
    <>
      <AppHeader />
      <main className="mgr-dashboard">
        <header>
          <h1>Nadzorna plošča</h1>
          {managedBuildings.length > 1 && (
            <div className="mgr-building-select">
              <label htmlFor="mgr-building">Blok:</label>
              <select
                id="mgr-building"
                value={buildingId ?? ''}
                onChange={(e) => {
                  setBuildingId(e.target.value);
                  setFilter(EMPTY_FILTER);
                }}
              >
                {managedBuildings.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>
          )}
          {managedBuildings.length === 1 && (
            <span className="mgr-building-select">Blok: <strong>{managedBuildings[0].name}</strong></span>
          )}
        </header>

        <StatusCounters counts={counts} />

        <div className="mgr-filters">
          <FilterChips
            label="Status"
            options={COUNTED_STATUSES.map((s: CountedStatus) => ({
              id: s,
              label: STATUS_LABEL[s].text,
              count: counts[s],
            }))}
            selected={filter.statuses}
            onToggle={(id) => toggleStatus(id as Enums<'issue_status'>)}
          />
          <FilterChips
            label="Prioriteta"
            options={PRIORITIES.map((p) => ({
              id: p,
              label: PRIORITY_LABEL[p],
              count: priorityCounts[p],
            }))}
            selected={filter.priorities}
            onToggle={(id) => togglePriority(id as Enums<'issue_priority'>)}
          />
          <FilterChips
            label="Kategorija"
            options={categoryOptions}
            selected={filter.categories}
            onToggle={toggleCategory}
          />
          <div className="mgr-filters-actions">
            <button type="button" className="mgr-clear-btn" onClick={clearFilters}>
              Počisti filtre
            </button>
          </div>
        </div>

        {loading && <p className="mgr-empty">Nalaganje prijav…</p>}

        {error && !loading && (
          <div className="mgr-error" role="alert">
            {error}
            <button type="button" onClick={() => setReloadKey((k) => k + 1)}>Poskusi znova</button>
          </div>
        )}

        {!loading && !error && visible.length === 0 && (
          <p className="mgr-empty">V izbranem obsegu ni prijav.</p>
        )}

        {!loading && !error && visible.length > 0 && (
          <div className="mgr-list" role="list">
            {visible.map((r) => {
              const age = ageInDays(r.created_at);
              return (
                <button
                  key={r.id}
                  role="listitem"
                  className="mgr-row"
                  onClick={() => navigate(`/issues/${r.id}`)}
                >
                  <span className={`mgr-row-prio mgr-row-prio-${r.priority.toLowerCase()}`}>
                    {PRIORITY_LABEL[r.priority]}
                  </span>
                  <div>
                    <p className="mgr-row-title">{r.title}</p>
                    <p className="mgr-row-meta">
                      {r.categories?.name ?? 'brez kategorije'} · {r.location}
                    </p>
                  </div>
                  <span className="mgr-row-status">{STATUS_LABEL[r.status].text}</span>
                  <span className="mgr-row-age">{pluralDays(age)}</span>
                </button>
              );
            })}
          </div>
        )}
      </main>
    </>
  );
}
