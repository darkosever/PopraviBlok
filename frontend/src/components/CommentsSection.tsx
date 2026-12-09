import { useEffect, useState, type FormEvent } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import { listComments, createComment, type Comment } from '../lib/api/comments';
import { MAX_COMMENT_CHARS, validateComment } from '../lib/validation';

type Props = { issueId: string; canComment: boolean };

const fmt = (s: string) => new Date(s).toLocaleString('sl-SI');

export default function CommentsSection({ issueId, canComment }: Props) {
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    listComments(issueId)
      .then((data) => { if (!cancelled) setComments(data); })
      .catch((e) => { if (!cancelled) setLoadError((e as Error).message || 'Napaka pri nalaganju komentarjev.'); });
    return () => { cancelled = true; };
  }, [issueId]);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const err = validateComment(body);
    if (err) { setFormError(err); return; }
    setFormError(null);
    setSubmitting(true);
    try {
      const created = await createComment(issueId, body.trim());
      setComments((prev) => (prev ? [...prev, created] : [created]));
      setBody('');
    } catch (e) {
      setFormError((e as Error).message || 'Napaka pri oddaji komentarja.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="comments-section" aria-labelledby="comments-heading">
      <h2 id="comments-heading" className="section-title">
        <MessageSquare size={18} aria-hidden /> Komentarji
      </h2>

      {loadError && <p className="field-error" role="alert">{loadError}</p>}

      {!loadError && comments === null && <p>Nalaganje …</p>}

      {!loadError && comments !== null && comments.length === 0 && (
        <p className="empty">Še ni komentarjev.</p>
      )}

      {!loadError && comments !== null && comments.length > 0 && (
        <ol className="comments-list">
          {comments.map((c) => (
            <article key={c.id} className="comment">
              <header className="comment-head">
                <strong>{c.author?.full_name || '(brez imena)'}</strong>
                <time dateTime={c.created_at}>{fmt(c.created_at)}</time>
              </header>
              <p className="comment-body">{c.body}</p>
            </article>
          ))}
        </ol>
      )}

      {canComment && (
        <form className="comment-form" onSubmit={onSubmit}>
          <label htmlFor="comment-body">Dodaj komentar</label>
          <textarea
            id="comment-body"
            name="body"
            rows={3}
            maxLength={MAX_COMMENT_CHARS}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Napiši komentar…"
            aria-describedby={formError ? 'comment-form-error' : undefined}
          />
          <div className="comment-form-foot">
            <span className="comment-counter" aria-live="polite">
              {body.length}/{MAX_COMMENT_CHARS}
            </span>
            <button type="submit" className="btn btn-primary" disabled={submitting || !body.trim()}>
              <Send size={14} aria-hidden /> {submitting ? 'Pošiljam …' : 'Objavi'}
            </button>
          </div>
          {formError && (
            <p id="comment-form-error" className="field-error" role="alert">{formError}</p>
          )}
        </form>
      )}
    </section>
  );
}
