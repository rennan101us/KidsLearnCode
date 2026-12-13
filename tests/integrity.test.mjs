import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

function walkFiles(dir, predicate, results = []) {
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git' || entry.name.startsWith('.')) {
      continue;
    }
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(fullPath, predicate, results);
    } else if (predicate(fullPath)) {
      results.push(fullPath);
    }
  }
  return results;
}

test('JS syntax: all modules in src/, api/, and server/ pass node --check', () => {
  const dirs = ['src', 'api', 'server'];
  const jsFiles = dirs.flatMap((d) =>
    walkFiles(path.join(ROOT, d), (f) => f.endsWith('.js') || f.endsWith('.mjs'))
  );

  assert.ok(jsFiles.length > 0, 'Expected at least one JS file to check');

  const failures = [];
  for (const file of jsFiles) {
    try {
      execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
    } catch (err) {
      failures.push(`${path.relative(ROOT, file)}: ${err.stderr?.toString().trim() || err.message}`);
    }
  }

  assert.deepEqual(failures, [], `Syntax errors found:\n${failures.join('\n')}`);
});

test('JSON configs and core data files are valid JSON', () => {
  const jsonFiles = [
    'package.json',
    'vercel.json',
    'firebase.json',
    'firestore.indexes.json',
    'manifest.webmanifest',
    'assets-manifest.json',
    'src/data/defaultWorldMap.json',
  ];

  for (const rel of jsonFiles) {
    const full = path.join(ROOT, rel);
    assert.ok(fs.existsSync(full), `Missing required JSON file: ${rel}`);
    assert.doesNotThrow(() => JSON.parse(fs.readFileSync(full, 'utf8')), `Invalid JSON in ${rel}`);
  }
});

test('assets-manifest.json: all listed assets exist on disk with no duplicates', () => {
  const manifestPath = path.join(ROOT, 'assets-manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

  assert.ok(Array.isArray(manifest) && manifest.length > 0, 'assets-manifest.json must be a non-empty array');

  const seen = new Set();
  const duplicates = [];
  const missing = [];

  for (const relPath of manifest) {
    if (seen.has(relPath)) duplicates.push(relPath);
    seen.add(relPath);
    if (!fs.existsSync(path.join(ROOT, relPath))) {
      missing.push(relPath);
    }
  }

  assert.deepEqual(duplicates, [], `Duplicate entries in assets-manifest.json: ${duplicates.join(', ')}`);
  assert.deepEqual(missing, [], `Missing assets referenced in assets-manifest.json:\n${missing.join('\n')}`);
});

test('defaultWorldMap.json: valid structure, layers, and unobstructed spawnPoint', () => {
  const mapPath = path.join(ROOT, 'src/data/defaultWorldMap.json');
  const map = JSON.parse(fs.readFileSync(mapPath, 'utf8'));

  assert.ok(typeof map.tileSize === 'number' && map.tileSize > 0, 'tileSize must be a positive number');
  assert.ok(map.spawnPoint && Number.isFinite(map.spawnPoint.x) && Number.isFinite(map.spawnPoint.y), 'spawnPoint must have finite numeric x and y');
  assert.ok(map.layers && typeof map.layers === 'object', 'layers object is required');

  const requiredLayers = ['ground', 'decor', 'solid', 'characters', 'overhead', 'colliders'];
  for (const layerName of requiredLayers) {
    assert.ok(map.layers[layerName] && typeof map.layers[layerName] === 'object', `Missing layer: ${layerName}`);
  }

  const groundCount = Object.keys(map.layers.ground).length;
  assert.ok(groundCount > 0, 'ground layer must not be empty');

  const spawnTileKey = `${Math.floor(map.spawnPoint.x / map.tileSize)},${Math.floor(map.spawnPoint.y / map.tileSize)}`;
  assert.ok(map.layers.ground[spawnTileKey], `spawnPoint tile (${spawnTileKey}) has no ground tile underneath`);
  assert.equal(map.layers.solid[spawnTileKey], undefined, `spawnPoint tile (${spawnTileKey}) is blocked by a solid tile`);
  assert.equal(map.layers.colliders[spawnTileKey], undefined, `spawnPoint tile (${spawnTileKey}) is blocked by a collider`);
});

test('vercel.json rewrites point to existing files', () => {
  const vercelConfig = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
  for (const rewrite of vercelConfig.rewrites || []) {
    const target = rewrite.destination.replace(/^\/+/, '');
    assert.ok(
      fs.existsSync(path.join(ROOT, target)),
      `vercel.json rewrite "${rewrite.source}" -> "${rewrite.destination}" points to missing file`
    );
  }
});

test('HTML pages: local script and stylesheet references resolve to existing files', () => {
  const htmlPages = [
    'index.html',
    'play.html',
    'parent-portal.html',
    'admin-dashboard.html',
    'termos.html',
    'privacidade.html',
    'reembolso.html',
  ];

  const missingRefs = [];
  const attrRegex = /<(?:script\b[^>]*\bsrc|link\b[^>]*\bhref)=["']([^"']+)["']/gi;

  for (const page of htmlPages) {
    const fullPagePath = path.join(ROOT, page);
    assert.ok(fs.existsSync(fullPagePath), `Missing HTML page: ${page}`);
    const html = fs.readFileSync(fullPagePath, 'utf8');

    for (const match of html.matchAll(attrRegex)) {
      const ref = match[1].trim();
      if (
        !ref ||
        ref.startsWith('http://') ||
        ref.startsWith('https://') ||
        ref.startsWith('//') ||
        ref.startsWith('data:') ||
        ref.startsWith('#') ||
        ref.startsWith('mailto:') ||
        ref.startsWith('/api/')
      ) {
        continue;
      }

      const cleanRef = ref.split('?')[0].split('#')[0];
      if (!cleanRef) continue;

      const resolved = cleanRef.startsWith('/')
        ? path.join(ROOT, cleanRef.slice(1))
        : path.resolve(path.dirname(fullPagePath), cleanRef);

      if (!fs.existsSync(resolved)) {
        missingRefs.push(`${page} -> ${ref}`);
      }
    }
  }

  assert.deepEqual(missingRefs, [], `Broken local script/link references:\n${missingRefs.join('\n')}`);
});

test('CSS, HTML, and JS files do not use Cinzel font (GEMINI.md UI rule)', () => {
  const htmlPages = [
    'index.html',
    'play.html',
    'parent-portal.html',
    'admin-dashboard.html',
    'termos.html',
    'privacidade.html',
    'reembolso.html',
  ].map((p) => path.join(ROOT, p));

  const filesToCheck = [
    path.join(ROOT, 'styles.css'),
    ...walkFiles(path.join(ROOT, 'css'), (f) => f.endsWith('.css')),
    ...htmlPages,
    path.join(ROOT, 'server/admin/index.html'),
    ...walkFiles(path.join(ROOT, 'src'), (f) => f.endsWith('.js') || f.endsWith('.css')),
    ...walkFiles(path.join(ROOT, 'api'), (f) => f.endsWith('.js')),
  ].filter((f) => fs.existsSync(f));

  const violations = [];
  for (const file of filesToCheck) {
    const content = fs.readFileSync(file, 'utf8');
    const withoutComments = content
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/^\s*\/\/.*$/gm, '');
    if (/\bCinzel\b/i.test(withoutComments)) {
      violations.push(path.relative(ROOT, file));
    }
  }

  assert.deepEqual(violations, [], `Cinzel font found in UI/source files: ${violations.join(', ')}`);
});
