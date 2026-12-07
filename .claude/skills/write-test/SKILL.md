---
name: write-test
description: Use when writing Vitest unit or component tests for PopraviBlok frontend. Covers file location, naming, Supabase mocking, and React Testing Library patterns used in this repo.
---

# Skill: write-test

Pisanje testov za PopraviBlok frontend po obstoječih konvencijah.

## Kdaj uporabiti

- Dodajaš novo poslovno logiko v `frontend/src/lib/` ali `frontend/src/hooks/`.
- Dodajaš novo stran ali komponento (glej tudi skill `add-page`).
- Spreminjaš obstoječo validacijo, mapping ali utility funkcijo.

**Ne uporabi** za E2E teste — tega projekt trenutno ne pokriva.

## Osnove

- **Framework**: Vitest (`frontend/vitest.config.ts`).
- **UI**: `@testing-library/react` + `jsdom` (že nameščeni v `devDependencies`).
- **Zagon**: `cd frontend && npm test` (CI) ali `npm run test:coverage` (pokritost).

### DOM okolje — per-file pragma

`vitest.config.ts` uporablja `environment: 'node'` (zaščitena pot v AGENTS.md — se ne spreminja). Za komponentne in hook teste, ki potrebujejo DOM, dodaj na **prvo vrstico** test datoteke:

```ts
// @vitest-environment jsdom
```

Pure funkcijski testi (brez DOM-a, brez `render`, brez `renderHook`) ostanejo v privzetem `node` okolju — nič ne dodajaš.

Če `@testing-library/react` ali `jsdom` manjkata (star checkout), poženi:

```sh
cd frontend && npm i -D @testing-library/react @testing-library/jest-dom \
  @testing-library/dom jsdom
```

> Opomba: `@testing-library/jest-dom` je pinnan na `^6` zaradi `vitest@3` peer-dep omejitve; `v8` bo smiseln po nadgradnji vitest-a.

## Lokacija in poimenovanje

| Kaj testiraš | Kam |
|---|---|
| utility v `lib/` | `frontend/src/lib/__tests__/<ime>.test.ts` |
| hook v `hooks/` | `frontend/src/hooks/__tests__/<ime>.test.ts` |
| komponenta | `frontend/src/components/__tests__/<Ime>.test.tsx` |
| stran | `frontend/src/pages/__tests__/<Ime>.test.tsx` |

Vedno `*.test.ts` ali `*.test.tsx` (ne `.spec.`).

## Minimalni vzorec — pure funkcija

```ts
import { describe, it, expect } from 'vitest';
import { imeFunkcije } from '../ime';

describe('imeFunkcije', () => {
  it('obdela veljaven vhod', () => {
    expect(imeFunkcije('input')).toBe('output');
  });

  it('vrne null za prazno', () => {
    expect(imeFunkcije('')).toBeNull();
  });
});
```

## Vzorec — React komponenta

```tsx
// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import MyComponent from '../MyComponent';

afterEach(() => cleanup());

describe('MyComponent', () => {
  it('prikaže naslov', () => {
    render(<MemoryRouter><MyComponent /></MemoryRouter>);
    expect(screen.getByRole('heading', { name: /naslov/i })).toBeInTheDocument();
  });
});
```

Boilerplate razlaga:
- `// @vitest-environment jsdom` — prva vrstica, aktivira DOM okolje samo za ta file.
- `import '@testing-library/jest-dom/vitest'` — razširi `expect` z matcher-ji (`toBeInTheDocument`, `toHaveAttribute`, ...). Brez tega: `Invalid Chai property: toBeInTheDocument`.
- `afterEach(cleanup)` — RTL ne nalaga globalnega setupa (zaščitena pot `vitest.config.ts`), zato odmontiraj ročno; brez tega se prejšnji render nabira v DOM in naslednji test najde "fantome".

## Mock Supabase

Supabase client je singleton v `frontend/src/lib/supabase.ts`. Za mock uporabi `vi.mock`:

```ts
import { vi, describe, it, expect, beforeEach } from 'vitest';

vi.mock('../supabase', () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn().mockResolvedValue({ data: [{ id: 1 }], error: null }),
    })),
    auth: {
      signInWithPassword: vi.fn().mockResolvedValue({ data: {}, error: null }),
    },
  },
}));

beforeEach(() => vi.clearAllMocks());
```

## Pokritost — kaj testirati

- Vse veje poslovne logike (`if/else`, `switch`).
- Validacije (prazen vhod, nevaljaven vhod, veljaven vhod).
- Mapiranje statusov / prioritet (glej `lib/__tests__/issueLabels.test.ts` kot referenco).
- Pri komponentah: rendering + user-visible text + role-based queries.
- **Ne testiraj** implementacijskih detajlov (notranje state spremenljivke, ki se ne vidijo navzven).

## Checklist

- [ ] Ime: `<kaj>.test.ts(x)` v `__tests__/` mapi.
- [ ] Vsak `describe` opisuje enoto, vsak `it` en scenarij.
- [ ] Napisi v slovenščini (konzistentno z obstoječimi testi).
- [ ] Supabase mockiran, ne pravi klici.
- [ ] `npm test` zeleno.
- [ ] Nov test vključi v `tasks.md` pri spec-flow.
