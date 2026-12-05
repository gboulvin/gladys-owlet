import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, normalizeConfig } from '../src/config.js';

test('an empty config falls back to the defaults', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('the types are forced and the refresh interval is bounded', () => {
  const config = normalizeConfig({ region: 'europe', email: ' a@b.c ', poll_frequency: '10' });
  assert.equal(config.region, 'europe');
  assert.equal(config.email, 'a@b.c');
  assert.equal(config.poll_frequency, 60);
  assert.equal(normalizeConfig({ poll_frequency: 99999 }).poll_frequency, 3600);
  assert.equal(normalizeConfig({ region: 'mars' }).region, 'world');
});
