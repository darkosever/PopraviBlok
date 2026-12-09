# PopraviBlok MCP strežnik

MCP (Model Context Protocol) strežnik, ki kodirnemu agentu omogoča uporabo PopraviBlok aplikacije — ne le pisanje kode, ampak tudi dejanski klici proti Supabase REST/PostgREST API-ju.

Strežnik se prijavi kot **ločen Supabase Auth račun za agenta** (brez service-role ključa) in deluje pod istimi RLS politikami kot običajen uporabnik. Vse spremembe gredo prek obstoječih `SECURITY DEFINER` funkcij (`create_comment`, `transition_issue`).

## Komponente

| Vrsta | Ime | Namen |
|---|---|---|
| tool | `list_issues` | **Branje**: aktivne prijave bloka, filtrabilno po statusu in prioriteti. |
| tool | `get_issue` | **Branje**: podrobnosti prijave, časovnica statusov in komentarji. |
| tool | `add_comment` | **Pisanje**: doda komentar prek RPC `create_comment` (US-10). |
| tool | `transition_issue` | **Pisanje**: spremeni status prijave prek RPC `transition_issue`. |
| resource | `popraviblok://schema/data-model` | Markdown s podatkovnim modelom (`docs/03-podatkovni-model.md`) — agent lahko odkriva pravilna polja in povezave. |

Vsako orodje ima [zod](https://zod.dev) validacijsko shemo (`src/tools.ts`), ki jo SDK avtomatično pretvori v JSON Schema za MCP klienta.

## Zahteve

- Node.js 20+
- Supabase projekt s shemo iz `supabase/migrations/` (vključno z `20261209165226_comments.sql` za `add_comment`).
- **Agent račun**:
  - Registriraj poljuben e-naslov v PopraviBlok aplikaciji (npr. `agent+mcp@example.com`).
  - V Supabase Studio dodaj temu uporabniku članstvo v test-bloku z vlogo `MANAGER` in statusom `APPROVED` (ali ustrezno vlogo glede na to, kaj agent počne).
  - **Nikoli** agentu ne dajaj service-role ključa — izgubi se RLS zaščita.

## Zagon lokalno (za razvoj)

```bash
cd mcp-server
cp .env.example .env.local
# izpolni SUPABASE_URL, SUPABASE_ANON_KEY (iz npx supabase status ali Supabase Dashboard),
# AGENT_EMAIL in AGENT_PASSWORD (lastni agent račun — glej Zahteve zgoraj)

npm install
npm run build
npm start           # production zagon
# ali
npm run dev         # razvoj: tsx brez build koraka
```

Dnevniki gredo na **stderr** (MCP uporablja `stdio`); uspešna povezava izpiše:

```
[popraviblok-mcp] povezan prek stdio; agent: agent@popraviblok.example, projekt: https://xxx.supabase.co
```

## Konfiguracija za agenta (`.mcp.json`)

Repozitorij že vsebuje vnos v `.mcp.json`:

```json
{
  "mcpServers": {
    "popraviblok": {
      "command": "node",
      "args": ["mcp-server/dist/index.js"],
      "env": {
        "SUPABASE_URL": "${SUPABASE_URL}",
        "SUPABASE_ANON_KEY": "${SUPABASE_ANON_KEY}",
        "AGENT_EMAIL": "${POPRAVIBLOK_AGENT_EMAIL}",
        "AGENT_PASSWORD": "${POPRAVIBLOK_AGENT_PASSWORD}"
      }
    }
  }
}
```

Agent dobi poverilnice iz okoljskih spremenljivk ljubega procesa (shell, launchd, itd.) — **nič skrivnosti ni v repozitoriju**.

Primer okoljskih spremenljivk za Claude Code (`~/.zshrc` ali `.envrc`):

```bash
export SUPABASE_URL="https://xxx.supabase.co"
export SUPABASE_ANON_KEY="eyJhbGciOi..."
export POPRAVIBLOK_AGENT_EMAIL="agent+mcp@example.com"
export POPRAVIBLOK_AGENT_PASSWORD="..."  # ne commitaj!
```

Pred prvim zagonom prevedi strežnik enkrat:

```bash
cd mcp-server && npm install && npm run build
```

Nato agent (npr. `claude` iz korena repoja) samodejno zazna strežnik `popraviblok` iz `.mcp.json`.

## Primer uporabe z agentom (≥ 2 klica orodij)

**Naloga za agenta**: »Poglej, katere prijave so trenutno **URGENT** v bloku `<UUID>`, in najstarejši dodaj komentar, da jo prevzamem na nujno obravnavo.«

Agent izvede dva klica orodij:

1. **`list_issues`** z argumenti `{ buildingId: "<UUID>", priority: "URGENT", limit: 10 }` → vrne polje prijav.
2. **`add_comment`** z argumenti `{ issueId: "<najstarejsi-id>", body: "Prevzemam na nujno obravnavo — stike vzpostavim danes." }` → vrne nov zapis `comments`.

Opcijsko še:

3. **`get_issue`** z argumenti `{ issueId: "<najstarejsi-id>", includeComments: true }` → agent potrdi, da je komentar viden na seznamu.

Pred vsemi klici lahko agent prebere **resource** `popraviblok://schema/data-model`, da si pojasni polja `priority`, `status`, `building_id` ipd.

## Omejitve

- **RLS**: strežnik deluje pod pravicami `AGENT_EMAIL` računa. Če agentu daš samo RESIDENT vlogo, ne bo mogel klicati `transition_issue` za upravnikove prehode.
- **Brez storage**: fotografije komentarjev niso v obsegu (gl. `docs/specs/002-komentarji/tasks.md`, US-10.1).
- **Brez cache-a**: vsak klic orodja je svež HTTP-klic proti Supabase.
- **Rate limiting**: Supabase privzeti limiti; glej `supabase/config.toml`.

## Arhitektura

```
agent (Claude Code)
   │  stdio (JSON-RPC)
   ▼
mcp-server/dist/index.js
   │  @modelcontextprotocol/sdk
   ▼
Supabase JS klient (anon ključ + AGENT_EMAIL session)
   │  HTTPS / PostgREST
   ▼
Supabase (Postgres + RLS + SECURITY DEFINER funkcije)
```

Celoten tok je zasnovan tako, da **RLS ostane edini vir pravic**: agent nikoli ne prejme service-role ključa in ne obide politik.
