import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const RULES_PATH = path.resolve(__dirname, '../firestore.rules');
const RULES_RAW = fs.readFileSync(RULES_PATH, 'utf8');
const RULES_CLEAN = RULES_RAW.replace(/\/\/.*$/gm, '');

function extractMatchBlock(rulesText, matchHeader) {
  const startIdx = rulesText.indexOf(matchHeader);
  assert.notEqual(startIdx, -1, `Expected match block "${matchHeader}" in firestore.rules`);
  const braceStart = rulesText.indexOf('{', startIdx + matchHeader.length);
  assert.notEqual(braceStart, -1, `Opening brace not found for "${matchHeader}"`);

  let depth = 0;
  for (let i = braceStart; i < rulesText.length; i++) {
    if (rulesText[i] === '{') depth++;
    else if (rulesText[i] === '}') {
      depth--;
      if (depth === 0) {
        return rulesText.slice(startIdx, i + 1);
      }
    }
  }
  assert.fail(`Unclosed match block for "${matchHeader}"`);
}

test('firestore.rules: uses rules_version 2 and has balanced braces/parentheses', () => {
  assert.match(RULES_CLEAN, /rules_version\s*=\s*'2'\s*;/);

  let braces = 0;
  let parens = 0;
  for (const ch of RULES_CLEAN) {
    if (ch === '{') braces++;
    else if (ch === '}') braces--;
    else if (ch === '(') parens++;
    else if (ch === ')') parens--;
    assert.ok(braces >= 0, 'Unexpected closing brace in firestore.rules');
    assert.ok(parens >= 0, 'Unexpected closing parenthesis in firestore.rules');
  }
  assert.equal(braces, 0, 'Unbalanced braces in firestore.rules');
  assert.equal(parens, 0, 'Unbalanced parentheses in firestore.rules');
});

test('firestore.rules: forbids wide-open allow rules (if true)', () => {
  assert.doesNotMatch(
    RULES_CLEAN,
    /allow\s+[^;]*:\s*if\s+true\s*;/i,
    'firestore.rules must never contain an unconditional "if true;" rule'
  );
});

test('firestore.rules: /users/{uid} prevents role/ban/subscription forgery on create and update', () => {
  const block = extractMatchBlock(RULES_CLEAN, 'match /users/{uid}');

  // Create must enforce role == player, banned == false, and only pending (or omitted) subscription
  assert.match(block, /allow\s+create:[\s\S]*request\.resource\.data\.role\s*==\s*'player'/);
  assert.match(block, /allow\s+create:[\s\S]*request\.resource\.data\.banned\s*==\s*false/);
  assert.match(block, /request\.resource\.data\.subscription\.status\s*==\s*'pending'/);
  assert.doesNotMatch(block, /subscription\.status\s+in\s+\[[^\]]*['"](?:free|trial|active)['"]/);

  // Update allowlist for player must never include sensitive fields
  const hasOnlyMatch = block.match(/isOwner\(uid\)[\s\S]*?affectedKeys\(\)\.hasOnly\(\[([\s\S]*?)\]\)/);
  assert.ok(hasOnlyMatch, 'Expected affectedKeys().hasOnly([...]) allowlist for player self-update');
  const allowedKeys = hasOnlyMatch[1];
  for (const forbidden of ['role', 'banned', 'subscription', 'parentEmail', 'dailyLimitMinutes']) {
    assert.doesNotMatch(
      allowedKeys,
      new RegExp(`['"]${forbidden}['"]`),
      `Player self-update must NOT allow modifying "${forbidden}"`
    );
  }

  // Delete restricted strictly to admin
  assert.match(block, /allow\s+delete:\s*if\s+isAdmin\(\)\s*;/);
});

test('firestore.rules: financial and verification collections restrict writes strictly to admin', () => {
  const adminWriteCollections = [
    'match /payments/{paymentId}',
    'match /email_verifications/{uid}',
    'match /family_grants/{emailHash}',
  ];

  for (const header of adminWriteCollections) {
    const block = extractMatchBlock(RULES_CLEAN, header);
    assert.match(
      block,
      /allow\s+create,\s*update,\s*delete:\s*if\s+isAdmin\(\)\s*;/,
      `${header} must restrict create, update, delete strictly to isAdmin()`
    );
  }

  const analyticsBlock = extractMatchBlock(RULES_CLEAN, 'match /analytics_monthly/{monthKey}');
  assert.match(analyticsBlock, /allow\s+read,\s*write:\s*if\s+isAdmin\(\)\s*;/);
});

test('firestore.rules: /world_maps/{mapId} and chunks allow read for signed-in users and write only for admin', () => {
  const block = extractMatchBlock(RULES_CLEAN, 'match /world_maps/{mapId}');
  assert.match(block, /allow\s+read:\s*if\s+isSignedIn\(\)\s*;/);
  assert.match(block, /allow\s+write:\s*if\s+isAdmin\(\)\s*;/);
});

test('firestore.rules: isVerifiedParentOf requires verified email token', () => {
  const fnMatch = RULES_CLEAN.match(/function\s+isVerifiedParentOf\s*\([^)]*\)\s*\{([\s\S]*?)\}/);
  assert.ok(fnMatch, 'Expected function isVerifiedParentOf(...) in firestore.rules');
  assert.match(
    fnMatch[1],
    /request\.auth\.token\.email_verified\s*==\s*true/,
    'isVerifiedParentOf must require request.auth.token.email_verified == true'
  );
});

test('firestore.rules: /p2p_rooms/{roomCode} enforces max 4 players limit', () => {
  const block = extractMatchBlock(RULES_CLEAN, 'match /p2p_rooms/{roomCode}');
  assert.match(block, /request\.resource\.data\.maxPlayers\s*<=\s*4/);
  assert.match(block, /request\.resource\.data\.playerCount\s*<=\s*4/);
});
