import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  ALERT_RAISED_TRIGGER,
  SOCK_CONNECTION_TRIGGER,
  SockMonitor,
} from '../src/devices/index.js';
import { buildDevice, buildStates } from '../src/devices/sock.js';
import { normalizeConfig } from '../src/config.js';
import { createClient, v3Properties, vitals } from './helpers.js';

const DSN = 'AC000W000000001';

async function setup(state = {}) {
  const gladys = createFakeGladys();
  const monitor = new SockMonitor(() => createClient(state));
  monitor.configure(normalizeConfig({ email: 'a@b.c', password: 'good' }));
  await monitor.discover();
  return { gladys, monitor, state };
}

test('Gladys accepts the discovery payload, features carry every NOT NULL column', async () => {
  const { gladys, monitor } = await setup();
  const devices = await monitor.buildDiscoveredDevices(gladys);
  await gladys.publishDiscoveredDevices(devices);
  assert.equal(gladys.fake.discoveredDevices.length, 1);
  for (const feature of devices[0].features) {
    assert.ok(feature.name, 'name');
    assert.ok(Number.isFinite(feature.min) && Number.isFinite(feature.max), 'min/max');
    assert.ok(feature.min <= feature.max);
    assert.equal(typeof feature.read_only, 'boolean');
    assert.equal(typeof feature.has_feedback, 'boolean');
  }
});

test('the external id is built from the serial number', async () => {
  const { gladys } = await setup();
  const device = buildDevice(gladys, { dsn: DSN, name: 'Baby' });
  assert.equal(device.external_id, gladys.externalIds('sock', DSN).device);
});

test('refreshSock publishes the states of every feature', async () => {
  const { gladys, monitor } = await setup();
  await monitor.refreshSock(gladys, DSN);
  const published = gladys.fake.states.map((s) => s.device_feature_external_id.split(':').pop());
  for (const key of ['heart_rate', 'oxygen', 'movement', 'battery', 'sock_connected']) {
    assert.ok(published.includes(key), key);
  }
});

test('heart rate and oxygen are left out while the sock is off the foot', () => {
  const gladys = createFakeGladys();
  const states = buildStates(gladys, DSN, {
    movement: 0,
    battery: 50,
    charging: true,
    sockConnected: false,
    baseStationOn: true,
    heartRate: 0,
    oxygen: 0,
  });
  assert.ok(!states.some((s) => s.device_feature_external_id.endsWith('heart_rate')));
});

test('an alert fires one scene event on its rising edge only', async () => {
  const { gladys, monitor, state } = await setup();
  await monitor.refreshSock(gladys, DSN); // first read: no previous reading
  assert.equal(gladys.fake.sceneEvents.length, 0);

  state.properties = v3Properties(vitals({ ox: 85 }), { LOW_OX_ALRT: 1 });
  await monitor.refreshSock(gladys, DSN);
  await monitor.refreshSock(gladys, DSN); // still raised: no new event
  assert.equal(gladys.fake.sceneEvents.length, 1);
  const [event] = gladys.fake.sceneEvents;
  assert.equal(event.key, ALERT_RAISED_TRIGGER);
  assert.deepEqual(event.data, {
    device: gladys.externalIds('sock', DSN).device,
    alert: 'low_oxygen',
    heart_rate: 120,
    oxygen: 85,
  });
});

test('taking the sock off fires sock_connection_changed', async () => {
  const { gladys, monitor, state } = await setup();
  await monitor.refreshSock(gladys, DSN);
  state.properties = v3Properties(vitals({ sc: 0 }));
  await monitor.refreshSock(gladys, DSN);
  const [event] = gladys.fake.sceneEvents;
  assert.equal(event.key, SOCK_CONNECTION_TRIGGER);
  assert.equal(event.data.connected, false);
});

test('setBaseStation sends the command and publishes the intended state', async () => {
  const { gladys, monitor, state } = await setup();
  await monitor.refreshSock(gladys, DSN);
  await monitor.setBaseStation(gladys, DSN, false);
  assert.ok(state.calls.some((c) => c.url.includes('BASE_STATION_ON_CMD')));
  const published = gladys.fake.states.filter((s) =>
    s.device_feature_external_id.endsWith('base_station'),
  );
  assert.equal(published.at(-1).state, 0);
});

test('findDsn routes an external_id back to the sock, undefined when unknown', async () => {
  const { gladys, monitor } = await setup();
  assert.equal(monitor.findDsn(gladys, gladys.externalIds('sock', DSN).device), DSN);
  assert.equal(monitor.findDsn(gladys, 'ext:other'), undefined);
});

test('the periodic refresh runs at the configured interval and stops on cleanup', async (t) => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  const { gladys, monitor } = await setup();
  const stop = monitor.start(gladys, normalizeConfig({ poll_frequency: 60 }));
  t.mock.timers.tick(60_000);
  await new Promise((resolve) => setImmediate(resolve));
  assert.ok(gladys.fake.states.length > 0);
  stop();
  const count = gladys.fake.states.length;
  t.mock.timers.tick(120_000);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(gladys.fake.states.length, count);
});
