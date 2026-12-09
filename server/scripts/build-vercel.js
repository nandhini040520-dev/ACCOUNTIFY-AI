/**
 * Accountify AI — Build-Time Edge Handler Transpiler for Node/Vercel Deployment
 * Strips TypeScript annotations from shared Deno Edge Function handlers into
 * clean Node ESM (`.mjs`) modules inside `server/generated-ai/` using Node's
 * built-in `stripTypeScriptTypes` (zero extra dependencies, single source of truth).
 */

import fs from 'node:fs';
import path from 'node:path';
import { stripTypeScriptTypes } from 'node:module';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '../..');
const SRC_ROOT = path.join(ROOT, 'supabase', 'functions');
const OUT_ROOT = path.join(ROOT, 'server', 'generated-ai');

const TARGET_FILES = [
  '_shared/accounting-validator.ts',
  '_shared/cors.ts',
  '_shared/gemini.ts',
  '_shared/ai-provider.ts',
  '_shared/prompts.ts',
  '_shared/rate-limit.ts',
  'ai-tutor/handler.ts',
  'ai-accounting-solver/handler.ts',
  'ai-question-scanner/handler.ts',
  'ai-error-detective/handler.ts',
  'ai-practice-evaluator/handler.ts',
  'ai-exam-evaluator/handler.ts',
  'ai-paper-extractor/handler.ts'
];

export function buildServerAiModules() {
  fs.rmSync(OUT_ROOT, { recursive: true, force: true });
  fs.mkdirSync(OUT_ROOT, { recursive: true });
  fs.writeFileSync(path.join(OUT_ROOT, 'package.json'), '{\n  "type": "module"\n}\n', 'utf8');

  let count = 0;
  for (const rel of TARGET_FILES) {
    const srcPath = path.join(SRC_ROOT, rel);
    const outPath = path.join(OUT_ROOT, rel.replace(/\.ts$/, '.mjs'));
    fs.mkdirSync(path.dirname(outPath), { recursive: true });

    const tsCode = fs.readFileSync(srcPath, 'utf8');
    let jsCode = stripTypeScriptTypes(tsCode, { mode: 'strip', sourceUrl: srcPath });
    jsCode = jsCode
      .replace(/(['"])(\.\.?\/[^'"]+)\.ts\1/g, '$1$2.mjs$1')
      .replace(/export\s+type\s+\{[^}]*\}\s+from\s+['"][^'"]+['"];?/g, '');

    fs.writeFileSync(outPath, jsCode, 'utf8');
    count += 1;
  }

  console.log(`[Accountify AI Build] Generated ${count} Node ESM AI modules in server/generated-ai/.`);
  return count;
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  buildServerAiModules();
}
