import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { SockMonitor } from '../src/devices/index.js';
import { SOCK_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';
import { createClient } from './helpers.js';

const widget = WIDGETS[SOCK_STATUS_WIDGET];

async function setup() {
  const gladys = createFakeGladys();
  const monitor = new SockMonitor(() => createClient({}));
  monitor.configure(normalizeConfig({ email: 'a@b.c', password: 'good' }));
  const devices = await monitor.buildDiscoveredDevices(gladys);
  return { gladys, monitor, devices, device: devices[0].external_id };
}

test('the content is valid, and its live tiles reference published features', async () => {
  const { gladys, monitor, devices, device } = await setup();
  const content = await widget.get(gladys, { settings: { device }, monitor });
  assert.deepEqual(validateWidgetContent(content), []);
  const featureIds = new Set(devices[0].features.map((f) => f.external_id));
  const tiles = content.components.filter((c) => c.device_feature);
  assert.ok(tiles.length >= 3);
  for (const tile of tiles) assert.ok(featureIds.has(tile.device_feature));
});

test('without a chosen sock the widget asks for one', async () => {
  const { gladys, monitor } = await setup();
  const content = await widget.get(gladys, { settings: {}, monitor });
  assert.deepEqual(validateWidgetContent(content), []);
  assert.equal(content.components[0].type, 'text');
});

test('the refresh button reads the sock and answers a short toast', async () => {
  const { gladys, monitor, device } = await setup();
  const { components } = await widget.get(gladys, { settings: { device }, monitor });
  const { action } = components.find((c) => c.type === 'button');
  const toast = await widget.action(gladys, {
    actionKey: action.key,
    params: action.params,
    monitor,
  });
  assert.ok(toast.en.length <= 200);
  assert.ok(gladys.fake.states.length > 0);
});

test('an unknown widget action fails', async () => {
  const { gladys, monitor, device } = await setup();
  await assert.rejects(
    widget.action(gladys, { actionKey: 'nope', params: { device }, monitor }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const gladys = createFakeGladys();
  refreshWidgets(gladys);
  assert.deepEqual(gladys.fake.widgetRefreshes, Object.keys(WIDGETS));
});
