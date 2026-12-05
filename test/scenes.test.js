import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { SockMonitor } from '../src/devices/index.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { normalizeConfig } from '../src/config.js';
import { createClient } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const outputsOf = (key) =>
  manifest.scene_actions.find((a) => a.key === key).outputs.map((o) => o.key);

async function setup() {
  const gladys = createFakeGladys();
  const state = {};
  const monitor = new SockMonitor(() => createClient(state));
  monitor.configure(normalizeConfig({ email: 'a@b.c', password: 'good' }));
  await monitor.discover();
  return { gladys, monitor, state, device: gladys.externalIds('sock', 'AC000W000000001').device };
}

test('refresh_sock returns the declared outputs', async () => {
  const { gladys, monitor, device } = await setup();
  const outputs = await SCENE_ACTIONS.refresh_sock(gladys, { fields: { device }, monitor });
  assert.deepEqual(outputs, { heart_rate: 120, oxygen: 98, battery: 80, sock_connected: true });
  assert.deepEqual(Object.keys(outputs).sort(), outputsOf('refresh_sock').sort());
});

test('set_base_station sends the command and returns the declared output', async () => {
  const { gladys, monitor, state, device } = await setup();
  const outputs = await SCENE_ACTIONS.set_base_station(gladys, {
    fields: { device, state: 'off' },
    monitor,
  });
  assert.deepEqual(outputs, { base_station_on: false });
  assert.deepEqual(Object.keys(outputs), outputsOf('set_base_station'));
  assert.ok(state.calls.some((c) => c.url.includes('BASE_STATION_ON_CMD')));
});

test('an unknown device fails the action', async () => {
  const { gladys, monitor } = await setup();
  await assert.rejects(
    SCENE_ACTIONS.refresh_sock(gladys, { fields: { device: 'ext:nope' }, monitor }),
    /Unknown Owlet device/,
  );
});
