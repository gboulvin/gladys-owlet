// -----------------------------------------------------------------------------
// Scene actions (manifest `scene_actions`), keyed by the manifest key.
// Each handler receives the RESOLVED fields (a `"source": "devices"` field is
// the device external_id) and returns the declared scalar `outputs`. Throwing
// fails this action only. Scene TRIGGERS are fired by the monitor
// (src/devices/index.js), never as a consequence of an action received here.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'scenes' });

function requireSock(gladys, monitor, externalId) {
  const dsn = monitor.findDsn(gladys, externalId);
  if (!dsn) {
    throw new Error('Unknown Owlet device');
  }
  return dsn;
}

export const SCENE_ACTIONS = {
  // Read the sock now instead of waiting for the next periodic read.
  async refresh_sock(gladys, { fields, monitor }) {
    logger.info(`Scene action refresh_sock <- ${fields.device}`);
    const readings = await monitor.refreshSock(gladys, requireSock(gladys, monitor, fields.device));
    return {
      heart_rate: readings.heartRate,
      oxygen: readings.oxygen,
      battery: readings.battery,
      sock_connected: readings.sockConnected,
    };
  },

  async set_base_station(gladys, { fields, monitor }) {
    logger.info(`Scene action set_base_station <- ${fields.device} ${fields.state}`);
    await monitor.setBaseStation(
      gladys,
      requireSock(gladys, monitor, fields.device),
      fields.state === 'on',
    );
    return { base_station_on: fields.state === 'on' };
  },
};
