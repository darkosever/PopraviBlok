# Spec — Komentarji k prijavi (US-10 / F9)

## 1. Namen

Omogočiti stanovalcem, upravnikom in dodeljenim serviserjem, da k prijavi dodajo besedilni komentar. Komentarji so vidni na strani prijave (`IssueDetail`) in dopolnjujejo obstoječo časovnico (`IssueTimeline`), ki prikazuje samo prehode statusov.

## 2. Obseg

**V obsegu:**
- Nova entiteta `comments` v DB (migracija + RLS + DB funkcija `create_comment`).
- Nov razdelek »Komentarji« na strani prijave (`frontend/src/pages/IssueDetail.tsx`) — seznam + obrazec.
- API klient `frontend/src/lib/api/comments.ts` (list + create).
- Validacija vhoda (dolžina, prazen komentar) na klientu + v DB funkciji.
- Vitest testi za validacijo in render komponente.

**Izven obsega (odloženo za kasnejšo iteracijo):**
- Fotografije (US-10 AC-03) — potrebuje Supabase Storage bucket, politike in upload UI. Zabeleženo v tasks.md kot `US-10.1` (nice-to-have).
- Urejanje in brisanje komentarjev (ni v AC US-10).
- Thread-anje / odgovori na komentarje.
- Spremembe `issue_events` ali časovnice (komentar NI dogodek statusa).
- Zaščitene poti (CI, obstoječe migracije, build toolchain).

## 3. Vloge in pravice

| Vloga | Lahko bere komentarje | Lahko doda komentar |
|---|---|---|
| **Stanovalec (RESIDENT, APPROVED)** | Vse komentarje prijav svojega bloka | Komentira prijave svojega bloka |
| **Upravnik (MANAGER, APPROVED)** | Vse komentarje prijav svojega bloka | Komentira katerokoli prijavo svojega bloka |
| **Serviser (TECHNICIAN, APPROVED)** | Samo komentarje prijav, ki so mu dodeljene (`assignee_id = auth.uid()`) | Komentira samo prijave, ki so mu dodeljene |
| Nepovezan uporabnik / drugi blok | Ne | Ne |

Enaka pravila veljajo že za branje prijav in dogodkov; komentarji te politike samo razširijo na novo tabelo.

## 4. Sprejemni kriteriji

**AC-01 — Obrazec**
1. Obrazec je prikazan samo uporabnikom, ki smejo komentirati (glej tabelo v §3).
2. Obrazec ima polje `textarea` z omejitvijo 1000 znakov in indikatorjem preostalih znakov.
3. Prazen komentar (samo whitespace) se ne odda; prikaže se napaka »Komentar ne sme biti prazen.«.
4. Komentar nad 1000 znakov se ne odda; prikaže se napaka »Komentar ima lahko največ 1000 znakov.«.

**AC-02 — Oddaja**
1. Ob uspešni oddaji se komentar takoj pojavi na vrhu seznama (ali na dnu — izbira v plan.md), obrazec se počisti in gumb »Objavi« ostane onemogočen dokler se polje spet ne izpolni.
2. Ob napaki na strežniku (npr. izgubljena seja, RLS zavrne) se prikaže sporočilo pod obrazcem; seznam se ne osveži.
3. Vse napake iz DB funkcije se prikažejo kot uporabniku razumljivo besedilo (slo).

**AC-03 — Seznam komentarjev**
1. Seznam prikazuje komentarje prijave v kronološkem vrstnem redu (najstarejši zgoraj ali najnovejši zgoraj — določi plan.md; cilj je enaka UX kot `IssueTimeline`).
2. Vsak zapis vsebuje: ime avtorja (`profiles.full_name`, fallback »(brez imena)«), datum in uro, besedilo komentarja.
3. Če ni komentarjev, se prikaže »Še ni komentarjev.«.
4. Komentarji so vidni samo uporabnikom, ki smejo brati komentarje prijave (glej §3); RLS zagotavlja isto na DB ravni.

**AC-04 — Varnost (DB)**
1. Vstavljanje gre izključno prek DB funkcije `create_comment(p_issue, p_body)`; neposredni `INSERT` iz klienta zavrne RLS/revoke.
2. Funkcija preveri: uporabnik je prijavljen, je član bloka prijave (APPROVED) z vlogo, ki sme komentirati po §3.
3. Funkcija zavrne prazno besedilo in besedilo nad 1000 znakov z razumljivo napako.
4. `UPDATE` in `DELETE` na tabeli `comments` sta za `anon` in `authenticated` onemogočena (`revoke`).

**AC-05 — Dostopnost in UI jezik**
1. Celoten UI je v slovenščini.
2. Obrazec ima `label` povezan s `textarea` (dostopnost).
3. Seznam uporablja semantične elemente (`<article>`, `<time dateTime=…>`).

## 5. Ne-funkcionalne zahteve

- **TypeScript strict**, tipi izpeljani iz `database.types.ts` (regeneracija po migraciji — ali ročni dodatek tipa, če CLI generiranje ni del delovnega toka).
- **Testi**: Vitest za `validateComment` in render-ski smoke test za `CommentsSection` (po skill `write-test`).
- **Konvencije (AGENTS.md)**: Supabase izključno prek `lib/supabase.ts`, api modul po vzorcu `lib/api/issues.ts`, komponente v `components/`, stili v obstoječem `issue.css` (razširitev, ne nova css datoteka).
- **Jezik UI**: slovenščina.

## 6. Odvisnosti in predpostavke

- Tabeli `issues`, `profiles`, `memberships` in enum-i že obstajajo.
- Obstoječa funkcija `is_manager_of(b uuid)` (iz prejšnjih migracij) se lahko uporabi v politikah.
- Komponenta `IssueDetail` že nalaga podatke prijave in session; komentarji se naložijo paralelno s časovnico.

## 7. Odprta vprašanja za plan.md

1. Vrstni red komentarjev: najnovejši zgoraj (standard) ali najstarejši zgoraj (konsistentno s časovnico)?
2. Ali je `CommentsSection` samostojna komponenta v `components/CommentsSection.tsx`, ali del `IssueDetail`? (Priporočilo: ločena komponenta, konsistentno z `IssueTimeline`.)
3. Osveževanje: po uspešni oddaji fetch celotnega seznama, ali optimistično prilepiti novega iz odgovora funkcije? (Priporočilo: funkcija vrne nov zapis, prilepi se v stanje — brez round-tripa.)
4. Realtime (Supabase channel na `comments`) — DA/NE za MVP? (Priporočilo: NE, osveži se ob mount-u in po lastnem postu.)
