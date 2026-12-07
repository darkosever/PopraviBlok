---
name: add-page
description: Use when a new route-level page needs to be added to the PopraviBlok frontend (e.g. a new section, dashboard, detail view). Covers component creation, routing registration, auth protection, styling, and smoke test.
---

# Skill: add-page

Dodajanje nove strani v PopraviBlok frontend po obstoječih konvencijah.

## Kdaj uporabiti

- Nova uporabniška zgodba zahteva novo pot (`/some-path`).
- Potrebna je nova admin stran znotraj `AdminLayout`.
- Potrebna je detail stran (`/resource/:id`).

**Ne uporabi**, če dodajaš samo pod-komponento obstoječe strani — v tem primeru komponento daj v `frontend/src/components/`.

## Postopek

### 1. Ustvari komponento strani

Pot: `frontend/src/pages/<PageName>.tsx` (PascalCase).
Za admin podstrani: `frontend/src/pages/admin/<PageName>.tsx`.

Struktura (minimalni skelet):

```tsx
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

export default function <PageName>() {
  const { session } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // fetch data via supabase
  }, []);

  if (loading) return <p>Nalaganje…</p>;
  if (error) return <p role="alert">{error}</p>;

  return (
    <section>
      <h1>Naslov strani</h1>
      {/* vsebina */}
    </section>
  );
}
```

Pravila:
- **default export** komponente.
- Napise v slovenščini.
- Supabase izključno preko `frontend/src/lib/supabase.ts`.
- Nove sloge dodaj v soseda `.css` (npr. `pageName.css`) in jih importaj zgoraj.

### 2. Registriraj pot v routerju

Odpri `frontend/src/main.tsx` in dodaj `<Route>` **znotraj `<ProtectedRoute />`** (če je prijavljeno uporabniško področje) ali zunaj (če je javno).

Primeri:

```tsx
// Protected pot
<Route element={<ProtectedRoute />}>
  <Route path="/<pot>" element={<<PageName> />} />
</Route>

// Admin-only pot
<Route element={<AdminRoute />}>
  <Route path="/admin" element={<AdminLayout />}>
    <Route path="<pot>" element={<<PageName> />} />
  </Route>
</Route>
```

Ne pozabi dodati `import` vrstice zgoraj.

### 3. Dodaj navigacijski link (če je uporabniško dostopna)

Poišči navigacijo (`frontend/src/components/` — npr. navbar/sidebar) in dodaj `<Link to="/<pot>">`.

### 4. Smoke test

Pot: `frontend/src/pages/__tests__/<PageName>.test.tsx` (vedno v `__tests__/` subdir poleg modula, nikoli ob datoteki).
Primer:

```tsx
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import <PageName> from '../<PageName>';

describe('<PageName>', () => {
  it('pokaže naslov strani', () => {
    render(<MemoryRouter><<PageName> /></MemoryRouter>);
    expect(screen.getByRole('heading')).toBeInTheDocument();
  });
});
```

Za natančno pisanje testov glej skill **write-test**.

### 5. Preveri

```sh
cd frontend && npm run lint && npm test && npm run build
```

Vse tri morajo biti zelene. Šele nato commit.

## Checklist pred commit

- [ ] Komponenta v `pages/` (ali `pages/admin/`).
- [ ] Default export, slovenski napisi.
- [ ] Route registrirana v `main.tsx` z ustrezno zaščito (`ProtectedRoute` / `AdminRoute`).
- [ ] Navigacijski link, če je potreben.
- [ ] Smoke test obstaja in se izvaja.
- [ ] `npm run lint`, `npm test`, `npm run build` zeleno.
- [ ] Noben import iz zaščitenih poti (glej AGENTS.md).
