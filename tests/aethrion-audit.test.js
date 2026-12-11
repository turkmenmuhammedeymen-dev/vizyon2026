'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const auditScript = path.join(root, 'scripts', 'aethrion-audit.js');
const marker = 'AETHRION_AUDIT_SECRET_SENTINEL';
const fixtureDir = fs.mkdtempSync(path.join(__dirname, 'aethrion-audit-regression-'));
const fixtureRelativePath = path.relative(root, fixtureDir).split(path.sep).join('/');

try {
  fs.writeFileSync(path.join(fixtureDir, 'index.html'), [
    '<div id="duplicate"></div>',
    `<a id="duplicate" href="missing.pdf?token=${marker}">file</a>`
  ].join('\n'));
  fs.writeFileSync(path.join(fixtureDir, 'broken.js'), `const apiKey = "${marker}"; const = ;\n`);

  const result = spawnSync(process.execPath, [auditScript, '--json'], { cwd: root, encoding: 'utf8' });
  assert.ifError(result.error);
  assert.notEqual(result.status, 0, 'syntax errors should keep failing the audit');
  assert(!result.stdout.includes(marker), 'JSON output must not disclose source credentials or URL query values');
  assert(!result.stderr.includes(marker), 'stderr must not disclose source credentials');

  const report = JSON.parse(result.stdout);
  assert(report.checks.javascriptSyntaxFailures.some(item =>
    item.file === `${fixtureRelativePath}/broken.js` &&
    item.message === 'JavaScript syntax check failed'
  ));
  assert(report.checks.brokenLocalAssetReferences.some(item =>
    item.from === `${fixtureRelativePath}/index.html` &&
    item.line === 2 &&
    item.attribute === 'href'
  ));
  assert(report.checks.duplicateHtmlIds.some(item =>
    item.file === `${fixtureRelativePath}/index.html` &&
    item.line === 2
  ));
  console.log('AETHRION audit diagnostics redact source values.');
} finally {
  fs.rmSync(fixtureDir, { recursive: true, force: true });
}
