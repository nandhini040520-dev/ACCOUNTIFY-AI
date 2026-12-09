/**
 * Accountify AI — Zero-Dependency Static Lint & Security Hygiene Check
 * Verifies:
 *  1. JavaScript syntax (`node --check`) across all frontend (`js/`) and backend (`server/`) files
 *  2. Zero exposed private credentials (SERVICE_ROLE_KEY, GEMINI_API_KEY, AIza..., admin passwords) in frontend files
 *  3. HTML structural checks (duplicate IDs, broken local href/src references, viewport, CSS links)
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '../..');

const errors = [];

function walkJsFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkJsFiles(full));
    } else if (entry.isFile() && entry.name.endsWith('.js')) {
      results.push(full);
    }
  }
  return results;
}

const jsFiles = [
  ...walkJsFiles(path.join(ROOT, 'js')),
  ...walkJsFiles(path.join(ROOT, 'server')),
  ...(fs.existsSync(path.join(ROOT, 'api', 'index.mjs')) ? [path.join(ROOT, 'api', 'index.mjs')] : [])
];

for (const file of jsFiles) {
  try {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  } catch (err) {
    errors.push(`Syntax error in ${path.relative(ROOT, file)}: ${err.stderr?.toString() || err.message}`);
  }
}

const htmlFiles = fs.readdirSync(ROOT).filter((f) => f.endsWith('.html')).map((f) => path.join(ROOT, f));

for (const file of [...walkJsFiles(path.join(ROOT, 'js')), ...htmlFiles]) {
  const rel = path.relative(ROOT, file);
  const content = fs.readFileSync(file, 'utf8');
  if (/SUPABASE_SERVICE_ROLE_KEY/i.test(content)) {
    errors.push(`Secret variable name leaked in frontend file: ${rel}`);
  }
  if (/AIza[0-9A-Za-z\-_]{30,}/.test(content)) {
    errors.push(`Potential Gemini API key leaked in frontend file: ${rel}`);
  }
  if (/eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\.[A-Za-z0-9_-]{20,}/.test(content)) {
    errors.push(`Hardcoded JWT token leaked in frontend file: ${rel}`);
  }
  if (content.includes('nandhu@45gmail.com') || content.includes('nandhu@45gamil.com')) {
    errors.push(`Hardcoded admin email leaked in frontend file: ${rel}`);
  }
}

for (const htmlFile of htmlFiles) {
  const rel = path.relative(ROOT, htmlFile);
  const html = fs.readFileSync(htmlFile, 'utf8');
  if (!html.includes('viewport')) errors.push(`${rel}: missing viewport meta tag`);
  if (!html.includes('css/style.css')) errors.push(`${rel}: missing css/style.css link`);

  const ids = new Set();
  for (const m of html.matchAll(/\sid=["']([^"']+)["']/g)) {
    if (ids.has(m[1])) errors.push(`${rel}: duplicate DOM id #${m[1]}`);
    ids.add(m[1]);
  }
  for (const m of html.matchAll(/\b(?:src|href)=["']([^"'#?]+)(?:[?#][^"']*)?["']/g)) {
    const ref = m[1];
    if (!ref || /^(https?:|mailto:|tel:|javascript:|data:)/.test(ref)) continue;
    if (!fs.existsSync(path.join(ROOT, ref))) {
      errors.push(`${rel}: broken local asset/page reference "${ref}"`);
    }
  }
}

if (errors.length > 0) {
  console.error(`[Accountify AI Lint] FAILED with ${errors.length} issue(s):`);
  errors.forEach((e) => console.error(`  - ${e}`));
  process.exit(1);
}

console.log(`[Accountify AI Lint] PASSED: checked ${jsFiles.length} JS files and ${htmlFiles.length} HTML pages (0 errors).`);
