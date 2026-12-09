import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// dist/resources.js → ../docs/03-podatkovni-model.md
// src/resources.ts  → ../docs/03-podatkovni-model.md (ko teče prek tsx)
const DATA_MODEL_PATH = resolve(__dirname, '..', '..', 'docs', '03-podatkovni-model.md');

export async function loadDataModelMarkdown(): Promise<string> {
  try {
    return await readFile(DATA_MODEL_PATH, 'utf8');
  } catch (e) {
    const err = e as NodeJS.ErrnoException;
    return (
      `# Podatkovni model (fallback)\n\n` +
      `Datoteke ${DATA_MODEL_PATH} ni bilo mogoče prebrati (${err.code}).\n` +
      `Glej docs/03-podatkovni-model.md v repozitoriju PopraviBlok.`
    );
  }
}
