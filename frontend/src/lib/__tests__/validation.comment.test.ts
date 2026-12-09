import { describe, it, expect } from 'vitest';
import { MAX_COMMENT_CHARS, validateComment } from '../validation';

describe('validateComment', () => {
  it('napaka pri praznem komentarju', () => {
    expect(validateComment('')).toBe('Komentar ne sme biti prazen.');
  });

  it('napaka pri whitespace-only', () => {
    expect(validateComment('   \n\t  ')).toBe('Komentar ne sme biti prazen.');
  });

  it('ni napake pri kratkem komentarju', () => {
    expect(validateComment('Pozdravljeni.')).toBeUndefined();
  });

  it('ni napake pri točno MAX znakih', () => {
    expect(validateComment('a'.repeat(MAX_COMMENT_CHARS))).toBeUndefined();
  });

  it('napaka pri MAX + 1 znakih', () => {
    const err = validateComment('a'.repeat(MAX_COMMENT_CHARS + 1));
    expect(err).toBe(`Komentar ima lahko največ ${MAX_COMMENT_CHARS} znakov.`);
  });
});
