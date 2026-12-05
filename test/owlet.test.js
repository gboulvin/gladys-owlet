import { test } from 'node:test';
import assert from 'node:assert/strict';
import { OwletAuthError, normalizeProperties } from '../src/owlet.js';
import { createClient, v3Properties, vitals } from './helpers.js';

test('login chains the identity, SSO and sign-in services', async () => {
  const state = {};
  const client = createClient(state);
  await client.login();
  assert.equal(client.token, 'access');
  assert.equal(state.calls.length, 3);
});

test('wrong credentials raise an authentication error', async () => {
  await assert.rejects(createClient({}, 'bad').login(), OwletAuthError);
});

test('missing credentials raise an authentication error without a request', async () => {
  const state = {};
  const client = createClient(state);
  client.email = '';
  await assert.rejects(client.login(), OwletAuthError);
  assert.equal(state.calls.length, 0);
});

test('listSocks returns the sock with its normalized readings', async () => {
  const [sock] = await createClient({}).listSocks();
  assert.equal(sock.dsn, 'AC000W000000001');
  assert.equal(sock.name, 'Baby');
  assert.equal(sock.readings.heartRate, 120);
});

test('a device that is not a sock is ignored', async () => {
  assert.deepEqual(await createClient({ properties: [] }).listSocks(), []);
});

test('normalizeProperties reads a v3 sock', () => {
  const properties = Object.fromEntries(
    v3Properties(vitals({ mv: 5, chg: 1, sc: 0 }), { LOW_OX_ALRT: 1 }).map((p) => [
      p.property.name,
      p.property,
    ]),
  );
  const readings = normalizeProperties(properties);
  assert.equal(readings.version, 3);
  assert.equal(readings.movement, 5);
  assert.equal(readings.charging, true);
  assert.equal(readings.sockConnected, false);
  assert.equal(readings.alerts.low_oxygen, true);
  assert.equal(readings.alerts.high_oxygen, false);
});

test('normalizeProperties reads a v2 sock', () => {
  const readings = normalizeProperties({
    CHARGE_STATUS: { value: 0 },
    HEART_RATE: { value: 130 },
    OXYGEN_LEVEL: { value: 97 },
    BATT_LEVEL: { value: 60 },
    SOCK_CONNECTION: { value: 1 },
    BASE_STATION_ON: { value: 1 },
  });
  assert.equal(readings.version, 2);
  assert.equal(readings.heartRate, 130);
  assert.equal(readings.sockConnected, true);
  assert.equal(readings.baseStationOn, true);
});

test('setBaseStation posts the command datapoint', async () => {
  const state = {};
  await createClient(state).setBaseStation('DSN1', false);
  const command = state.calls.find((c) => c.url.includes('BASE_STATION_ON_CMD'));
  assert.equal(JSON.parse(JSON.parse(command.body).datapoint.value).val, 'false');
});
