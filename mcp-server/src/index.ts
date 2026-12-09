#!/usr/bin/env node
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { loadEnv } from './env.js';
import { createAgentClient } from './supabase.js';
import { loadDataModelMarkdown } from './resources.js';
import {
  makeTools,
  ListIssuesInput,
  GetIssueInput,
  AddCommentInput,
  TransitionIssueInput,
} from './tools.js';

async function main() {
  const env = loadEnv();
  const supabase = await createAgentClient(env);
  const tools = makeTools(supabase);

  const server = new McpServer({
    name: 'popraviblok-mcp',
    version: '0.1.0',
  });

  server.registerTool(
    'list_issues',
    {
      title: 'List issues',
      description:
        'Vrne aktivne prijave izbranega bloka (opcijsko filtrirane po statusu in prioriteti). ' +
        'Branje — ne spreminja ničesar.',
      inputSchema: ListIssuesInput.shape,
    },
    async (args) => tools.listIssues(args),
  );

  server.registerTool(
    'get_issue',
    {
      title: 'Get issue',
      description:
        'Vrne eno prijavo po ID (podrobnosti, časovnica statusov, komentarji). Branje.',
      inputSchema: GetIssueInput.shape,
    },
    async (args) => tools.getIssue(args),
  );

  server.registerTool(
    'add_comment',
    {
      title: 'Add comment',
      description:
        'Doda nov komentar k prijavi preko SECURITY DEFINER funkcije create_comment. Pisanje. ' +
        'Dovoljeni avtor: upravnik bloka, stanovalec bloka z APPROVED članstvom ali dodeljeni serviser. ' +
        'Validacija: body 1..1000 znakov, prazno/whitespace zavrnjeno.',
      inputSchema: AddCommentInput.shape,
    },
    async (args) => tools.addComment(args),
  );

  server.registerTool(
    'transition_issue',
    {
      title: 'Transition issue status',
      description:
        'Spremeni status prijave preko funkcije transition_issue. Pisanje. ' +
        'Dovoljeni prehodi: NEW→REJECTED (manager), ASSIGNED→IN_PROGRESS|NEW (technician), ' +
        'IN_PROGRESS→RESOLVED (technician), RESOLVED→CLOSED|REOPENED (reporter). ' +
        'note je obvezen pri REJECTED, REOPENED in ASSIGNED→NEW.',
      inputSchema: TransitionIssueInput.shape,
    },
    async (args) => tools.transitionIssue(args),
  );

  server.registerResource(
    'data-model',
    'popraviblok://schema/data-model',
    {
      title: 'Podatkovni model',
      description:
        'Podatkovni model PopraviBlok (entitete, povezave, polja) — markdown. ' +
        'Pomaga agentu izbrati prave tabele/polja pri klicih orodij.',
      mimeType: 'text/markdown',
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: 'text/markdown',
          text: await loadDataModelMarkdown(),
        },
      ],
    }),
  );

  const transport = new StdioServerTransport();
  await server.connect(transport);

  // MCP uporablja stdin/stdout; vsi dnevniki morajo iti na stderr.
  console.error(
    `[popraviblok-mcp] povezan prek stdio; agent: ${env.AGENT_EMAIL}, projekt: ${env.SUPABASE_URL}`,
  );
}

main().catch((e) => {
  console.error('[popraviblok-mcp] kritična napaka:', e instanceof Error ? e.message : e);
  process.exit(1);
});
