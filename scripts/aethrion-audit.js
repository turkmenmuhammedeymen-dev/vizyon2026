#!/usr/bin/env node
'use strict';

/**
 * AETHRION repository audit (read-only).
 * Usage:
 *   node scripts/aethrion-audit.js
 *   node scripts/aethrion-audit.js --strict
 *   node scripts/aethrion-audit.js --json
 *
 * This tool never edits files, installs dependencies, contacts services, or prints
 * credential values. Legacy backup trees are excluded from active-source checks.
 */
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const args = new Set(process.argv.slice(2));
const strict = args.has('--strict');
const json = args.has('--json');
const excludedDirs = new Set(['.git', 'node_modules', 'yedek', 'coverage', '.next', 'dist', 'build']);
const sourceExts = new Set(['.js', '.html', '.css', '.json', '.py']);
const files = [];

function walk(dir) {
  let entries;
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); }
  catch (error) { return; }
  for (const entry of entries) {
    if (entry.name.startsWith('.') && entry.name !== '.github') continue;
    if (entry.isDirectory() && excludedDirs.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.isFile() && sourceExts.has(path.extname(entry.name).toLowerCase())) files.push(full);
  }
}
walk(ROOT);

const rel = file => path.relative(ROOT, file).split(path.sep).join('/');
const htmlFiles = files.filter(f => f.endsWith('.html'));
const jsFiles = files.filter(f => f.endsWith('.js'));
const cssFiles = files.filter(f => f.endsWith('.css'));
const jsonFiles = files.filter(f => f.endsWith('.json'));
const pyFiles = files.filter(f => f.endsWith('.py'));
const syntaxFailures = [];
const brokenRefs = [];
const duplicateIds = [];

for (const file of jsFiles) {
  const result = spawnSync(process.execPath, ['--check', file], { cwd: ROOT, encoding: 'utf8' });
  if (result.status !== 0) {
    syntaxFailures.push({ file: rel(file), message: 'JavaScript syntax check failed' });
  }
}

const attrPattern = /\b(?:src|href|poster|data-src)\s*=\s*(["'])(.*?)\1/gi;
const ignoredPrefixes = /^(?:https?:|\/\/|data:|mailto:|tel:|javascript:|blob:|#)/i;
const assetExt = /\.(?:html?|css|m?js|json|svg|png|jpe?g|webp|ico|gif|woff2?|ttf|otf|pdf|webmanifest|zip)(?:$|[?#])/i;

for (const file of htmlFiles) {
  const content = fs.readFileSync(file, 'utf8');
  const seen = new Set();
  for (const match of content.matchAll(/\bid\s*=\s*(["'])(.*?)\1/gi)) {
    const id = match[2].trim();
    if (!id) continue;
    if (seen.has(id)) duplicateIds.push({ file: rel(file), line: content.slice(0, match.index).split('\n').length });
    seen.add(id);
  }
  for (const match of content.matchAll(attrPattern)) {
    const raw = match[2].trim();
    if (!raw || ignoredPrefixes.test(raw) || !assetExt.test(raw)) continue;
    if (/[{}$]|%7B|%7D/.test(raw)) continue;
    const refLocation = {
      from: rel(file),
      line: content.slice(0, match.index).split('\n').length,
      attribute: match[0].slice(0, match[0].indexOf('=')).trim()
    };
    let clean;
    try { clean = decodeURIComponent(raw.split(/[?#]/, 1)[0]); }
    catch (error) { brokenRefs.push(refLocation); continue; }
    const target = clean.startsWith('/')
      ? path.join(ROOT, clean.replace(/^\/+/, ''))
      : path.resolve(path.dirname(file), clean);
    if (!fs.existsSync(target)) brokenRefs.push(refLocation);
  }
}

const allText = files.filter(f => ['.js', '.html'].includes(path.extname(f).toLowerCase()))
  .map(f => fs.readFileSync(f, 'utf8')).join('\n');
const legacyContracts = [
  'vizyonAlChat', 'vizyonAlScreenRead', 'vizyonAlLiveScreenStream',
  'vizyonAlFileAnalyze', 'kocChat', 'getKocHistory', 'shareKocConversation',
  'createV27ApiKey', 'createVideoClip', 'generate3DWithHF',
  'sendFounderMessage', 'smartTranslate'
];
const missingContracts = legacyContracts.filter(name => !allText.includes(name));

const summary = {
  mode: strict ? 'strict' : 'report',
  readOnly: true,
  inventory: {
    html: htmlFiles.length,
    javascript: jsFiles.length,
    css: cssFiles.length,
    json: jsonFiles.length,
    python: pyFiles.length,
    scannedFiles: files.length
  },
  checks: {
    javascriptSyntaxFailures: syntaxFailures,
    brokenLocalAssetReferences: brokenRefs,
    duplicateHtmlIds: duplicateIds,
    missingLegacyContracts: missingContracts
  },
  notes: [
    'Static inspection does not prove browser behavior, API availability, authorization, or production deployment.',
    'Legacy backup folders are excluded to avoid treating archived code as active runtime.',
    'Dynamic asset paths and template-generated references may require manual review.'
  ]
};

if (json) {
  process.stdout.write(JSON.stringify(summary, null, 2) + '\n');
} else {
  console.log('AETHRION read-only repository audit');
  console.log('Inventory:', JSON.stringify(summary.inventory));
  console.log('JavaScript syntax failures:', syntaxFailures.length);
  console.log('Broken local asset references:', brokenRefs.length);
  console.log('Duplicate HTML IDs:', duplicateIds.length);
  console.log('Missing legacy contracts:', missingContracts.length);
  for (const item of syntaxFailures) console.log('SYNTAX', item.file, item.message);
  for (const item of brokenRefs) console.log('ASSET', item.from, 'line', item.line, item.attribute);
  for (const item of duplicateIds) console.log('DUPLICATE_ID', item.file, 'line', item.line);
  for (const name of missingContracts) console.log('LEGACY_CONTRACT_MISSING', name);
  for (const note of summary.notes) console.log('NOTE', note);
}

const hardFailures = syntaxFailures.length > 0 || (strict && (brokenRefs.length > 0 || duplicateIds.length > 0 || missingContracts.length > 0));
if (hardFailures) process.exitCode = 1;
