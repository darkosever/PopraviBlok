// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';

const listComments = vi.fn();
const createComment = vi.fn();

vi.mock('../../lib/api/comments', () => ({
  listComments: (...a: unknown[]) => listComments(...a),
  createComment: (...a: unknown[]) => createComment(...a),
}));

import CommentsSection from '../CommentsSection';

const mkComment = (id: string, body: string, when = '2026-12-09T10:00:00Z', fullName: string | null = 'Ana Novak') => ({
  id,
  issue_id: 'issue-1',
  author_id: `u-${id}`,
  body,
  created_at: when,
  author: { full_name: fullName },
});

beforeEach(() => {
  listComments.mockReset();
  createComment.mockReset();
});

afterEach(() => cleanup());

describe('CommentsSection', () => {
  it('prikaže prazno stanje', async () => {
    listComments.mockResolvedValue([]);
    render(<CommentsSection issueId="issue-1" canComment={false} />);
    expect(await screen.findByText('Še ni komentarjev.')).toBeInTheDocument();
  });

  it('prikaže seznam komentarjev z avtorjem', async () => {
    listComments.mockResolvedValue([
      mkComment('c1', 'Pozdrav, lampa res ne gori.'),
      mkComment('c2', 'Hvala, pogledam jutri.', '2026-12-09T12:00:00Z', 'Boris Kranj'),
    ]);
    render(<CommentsSection issueId="issue-1" canComment={false} />);
    expect(await screen.findByText('Pozdrav, lampa res ne gori.')).toBeInTheDocument();
    expect(screen.getByText('Hvala, pogledam jutri.')).toBeInTheDocument();
    expect(screen.getByText('Ana Novak')).toBeInTheDocument();
    expect(screen.getByText('Boris Kranj')).toBeInTheDocument();
  });

  it('ne prikaže obrazca, kadar canComment=false', async () => {
    listComments.mockResolvedValue([]);
    render(<CommentsSection issueId="issue-1" canComment={false} />);
    await screen.findByText('Še ni komentarjev.');
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /objavi/i })).not.toBeInTheDocument();
  });

  it('po uspešni oddaji prilepi nov komentar in počisti polje', async () => {
    listComments.mockResolvedValue([]);
    createComment.mockResolvedValue(mkComment('c-new', 'Nov komentar'));

    render(<CommentsSection issueId="issue-1" canComment={true} />);
    await screen.findByText('Še ni komentarjev.');

    const textarea = screen.getByLabelText(/dodaj komentar/i) as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: 'Nov komentar' } });
    fireEvent.click(screen.getByRole('button', { name: /objavi/i }));

    await waitFor(() => {
      expect(createComment).toHaveBeenCalledWith('issue-1', 'Nov komentar');
    });
    expect(await screen.findByText('Nov komentar')).toBeInTheDocument();
    expect(textarea.value).toBe('');
  });

  it('prikaže napako iz API-ja', async () => {
    listComments.mockResolvedValue([]);
    createComment.mockRejectedValue(new Error('RLS zavrne'));

    render(<CommentsSection issueId="issue-1" canComment={true} />);
    await screen.findByText('Še ni komentarjev.');

    fireEvent.change(screen.getByLabelText(/dodaj komentar/i), { target: { value: 'Nekaj' } });
    fireEvent.click(screen.getByRole('button', { name: /objavi/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('RLS zavrne');
  });
});
