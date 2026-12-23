import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { registerHandlers } from '../src/app.js';
import { SockMonitor } from '../src/devices/index.js';
import { createClient } from './helpers.js';

test('a Gladys error right after the connection does not escape the listener', async () => {
  const gladys = createFakeGladys({
    config: { region: 'world', email: 'a@b.c', password: 'good' },
  });
  const monitor = new SockMonitor(() => createClient({}));
  const app = registerHandlers(gladys, { monitor });
  const read = gladys.getConfig.bind(gladys);
  let reads = 0;
  gladys.getConfig = async () => {
    reads += 1;
    if (reads > 1) throw new Error('GET /config failed (503)');
    return read();
  };
  try {
    await gladys.connect();
    assert.equal(reads, 2);
    // The configuration the SDK read on connection was used: the sock is published.
    assert.equal(gladys.fake.discoveredDevices.length, 1);
  } finally {
    app.stop();
  }
});
