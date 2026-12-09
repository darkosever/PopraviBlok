import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';

// Zod sheme vhodnih argumentov — uporabljene tudi za generiranje JSON-Schema v SDK-ju.

export const ListIssuesInput = z.object({
  buildingId: z.string().uuid('buildingId mora biti uuid'),
  status: z
    .enum(['NEW', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'REOPENED', 'REJECTED', 'MERGED'])
    .optional()
    .describe('Opcijski filter po statusu prijave.'),
  priority: z
    .enum(['LOW', 'NORMAL', 'URGENT'])
    .optional()
    .describe('Opcijski filter po prioriteti.'),
  limit: z.number().int().min(1).max(100).default(20).describe('Največje število zapisov (1..100).'),
});

export const GetIssueInput = z.object({
  issueId: z.string().uuid('issueId mora biti uuid'),
  includeComments: z.boolean().default(true).describe('Vključi komentarje.'),
  includeTimeline: z.boolean().default(true).describe('Vključi zgodovino statusov.'),
});

export const AddCommentInput = z.object({
  issueId: z.string().uuid('issueId mora biti uuid'),
  body: z
    .string()
    .trim()
    .min(1, 'Komentar ne sme biti prazen.')
    .max(1000, 'Komentar ima lahko največ 1000 znakov.'),
});

export const TransitionIssueInput = z.object({
  issueId: z.string().uuid('issueId mora biti uuid'),
  to: z.enum(['REJECTED', 'IN_PROGRESS', 'NEW', 'RESOLVED', 'CLOSED', 'REOPENED']),
  note: z
    .string()
    .trim()
    .max(1000, 'Razlog ima lahko največ 1000 znakov.')
    .optional()
    .describe('Obvezen pri REJECTED, REOPENED in ASSIGNED→NEW.'),
});

// Enotna oblika odgovora za MCP: contents[0] je JSON stringified rezultat.
function ok(data: unknown) {
  return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
}

function fail(msg: string) {
  return { content: [{ type: 'text' as const, text: `NAPAKA: ${msg}` }], isError: true };
}

export function makeTools(supabase: SupabaseClient) {
  return {
    async listIssues(args: z.infer<typeof ListIssuesInput>) {
      let q = supabase
        .from('issues')
        .select(
          'id, title, status, priority, location, created_at, building_id, category_id, assignee_id, categories(name)',
        )
        .eq('building_id', args.buildingId)
        .order('created_at', { ascending: false })
        .limit(args.limit);
      if (args.status) q = q.eq('status', args.status);
      if (args.priority) q = q.eq('priority', args.priority);
      const { data, error } = await q;
      if (error) return fail(error.message);
      return ok({ count: data?.length ?? 0, issues: data ?? [] });
    },

    async getIssue(args: z.infer<typeof GetIssueInput>) {
      const { data: issue, error } = await supabase
        .from('issues')
        .select(
          '*, categories(name), buildings(name), reporter:profiles!issues_reporter_id_fkey(full_name, email), assignee:profiles!issues_assignee_id_fkey(full_name, email)',
        )
        .eq('id', args.issueId)
        .maybeSingle();
      if (error) return fail(error.message);
      if (!issue) return fail('Prijava ne obstaja ali nimate dostopa.');

      const result: Record<string, unknown> = { issue };

      if (args.includeTimeline) {
        const { data: events, error: evErr } = await supabase
          .from('issue_events')
          .select('*, actor:profiles(full_name)')
          .eq('issue_id', args.issueId)
          .order('created_at', { ascending: true });
        if (evErr) return fail(`Zgodovina: ${evErr.message}`);
        result.timeline = events ?? [];
      }

      if (args.includeComments) {
        const { data: comments, error: cErr } = await supabase
          .from('comments')
          .select('*, author:profiles!comments_author_id_fkey(full_name)')
          .eq('issue_id', args.issueId)
          .order('created_at', { ascending: true });
        if (cErr) return fail(`Komentarji: ${cErr.message}`);
        result.comments = comments ?? [];
      }

      return ok(result);
    },

    async addComment(args: z.infer<typeof AddCommentInput>) {
      const { data, error } = await supabase.rpc('create_comment', {
        p_issue: args.issueId,
        p_body: args.body,
      });
      if (error) return fail(error.message);
      return ok({ added: data });
    },

    async transitionIssue(args: z.infer<typeof TransitionIssueInput>) {
      const { data, error } = await supabase.rpc('transition_issue', {
        p_issue: args.issueId,
        p_to: args.to,
        p_note: args.note,
      });
      if (error) return fail(error.message);
      return ok({ updated: data });
    },
  };
}
