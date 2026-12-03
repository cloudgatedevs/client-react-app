import test from 'node:test';
import assert from 'node:assert/strict';
import { verifyPlatform } from '../scripts/verify-platform.mjs';
test('shared platform snapshot matches its recorded upstream revision and file hashes', async () => {
  const source = await verifyPlatform();
  assert.equal(source.repository, 'https://github.com/cloudgatedevs/client-react');
  assert.ok(source.files['index.js']); assert.ok(source.files['platform.d.ts']);
});
