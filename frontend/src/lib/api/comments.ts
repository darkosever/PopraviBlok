import { supabase } from '../supabase';

export type Comment = {
  id: string;
  issue_id: string;
  author_id: string;
  body: string;
  created_at: string;
  author?: { full_name: string | null } | null;
};

export async function listComments(issueId: string): Promise<Comment[]> {
  const { data, error } = await supabase
    .from('comments')
    .select('*, author:profiles!comments_author_id_fkey(full_name)')
    .eq('issue_id', issueId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as unknown as Comment[];
}

export async function createComment(issueId: string, body: string): Promise<Comment> {
  const { data, error } = await supabase.rpc('create_comment', {
    p_issue: issueId,
    p_body: body,
  });
  if (error) throw error;
  return data as unknown as Comment;
}
