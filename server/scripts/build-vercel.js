/**
 * Accountify AI — Build-Time Vercel Asset & Edge Handler Builder
 * 1. Strips TypeScript annotations from shared Deno Edge Function handlers into
 *    clean Node ESM (`.mjs`) modules inside `server/generated-ai/` using Node's
 *    built-in `stripTypeScriptTypes`.
 * 2. Copies ONLY safe public frontend files (`*.html`, `css/`, `js/`, `assets/`)
 *    into `public/` (`outputDirectory`) so `server/`, `supabase/`, `.env*`, and
 *    infra manifests are never exposed as static files on Vercel CDN.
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
const PUBLIC_OUT = path.join(ROOT, 'public');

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

  // Copy strictly safe static web files into `public/` for Vercel CDN serving
  fs.rmSync(PUBLIC_OUT, { recursive: true, force: true });
  fs.mkdirSync(PUBLIC_OUT, { recursive: true });

  let staticFilesCopied = 0;
  for (const entry of fs.readdirSync(ROOT, { withFileTypes: true })) {
    if (entry.isFile() && entry.name.endsWith('.html')) {
      fs.copyFileSync(path.join(ROOT, entry.name), path.join(PUBLIC_OUT, entry.name));
      staticFilesCopied += 1;
    }
  }
  for (const dirName of ['css', 'js', 'assets', 'images']) {
    const srcDir = path.join(ROOT, dirName);
    if (fs.existsSync(srcDir)) {
      fs.cpSync(srcDir, path.join(PUBLIC_OUT, dirName), { recursive: true });
      staticFilesCopied += 1;
    }
  }

  console.log(
    `[Accountify AI Build] Generated ${count} Node ESM AI modules in server/generated-ai/ and staged ${staticFilesCopied} static entries in public/.`
  );
  return count;
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  buildServerAiModules();
}
