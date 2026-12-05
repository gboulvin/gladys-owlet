// -----------------------------------------------------------------------------
// Device type: OWLET SMART SOCK (with its base station).
// One Gladys device per sock, identified by the serial number (DSN) Owlet gives
// it: it never changes, unlike the name the parent chose in the app.
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
} from '@gladysassistant/integration-sdk';

export const DEVICE_TYPE = 'sock';

// Feature keys, kept in one place so discovery and publication always agree.
// Forever: Gladys keys history, scenes and dashboards on them.
export const FEATURE = {
  HEART_RATE: 'heart_rate',
  OXYGEN: 'oxygen',
  MOVEMENT: 'movement',
  BATTERY: 'battery',
  CHARGING: 'charging',
  CONNECTED: 'sock_connected',
  BASE_STATION: 'base_station',
};

export const deviceExternalId = (gladys, dsn) => gladys.externalIds(DEVICE_TYPE, dsn).device;

const sensor = (ids, key, name, category, type, extra) => ({
  name,
  external_id: ids.feature(key),
  category,
  type,
  min: 0,
  max: 1,
  read_only: true,
  has_feedback: false,
  keep_history: true,
  ...extra,
});

/** Discovery payload of one sock. */
export function buildDevice(gladys, sock) {
  const ids = gladys.externalIds(DEVICE_TYPE, sock.dsn);
  const { UNKNOWN } = DEVICE_FEATURE_TYPES;
  return {
    name: sock.name,
    external_id: ids.device,
    // Polling is done by the integration itself (src/devices/index.js): one
    // cloud read feeds every feature of the sock.
    should_poll: false,
    features: [
      sensor(
        ids,
        FEATURE.HEART_RATE,
        'Heart rate (bpm)',
        DEVICE_FEATURE_CATEGORIES.UNKNOWN,
        UNKNOWN.UNKNOWN,
        {
          min: 0,
          max: 300,
        },
      ),
      sensor(
        ids,
        FEATURE.OXYGEN,
        'Oxygen saturation',
        DEVICE_FEATURE_CATEGORIES.UNKNOWN,
        UNKNOWN.UNKNOWN,
        {
          unit: DEVICE_FEATURE_UNITS.PERCENT,
          min: 0,
          max: 100,
        },
      ),
      sensor(
        ids,
        FEATURE.MOVEMENT,
        'Movement',
        DEVICE_FEATURE_CATEGORIES.MOTION_SENSOR,
        DEVICE_FEATURE_TYPES.SENSOR.BINARY,
      ),
      sensor(
        ids,
        FEATURE.BATTERY,
        'Sock battery',
        DEVICE_FEATURE_CATEGORIES.BATTERY,
        DEVICE_FEATURE_TYPES.BATTERY.INTEGER,
        { unit: DEVICE_FEATURE_UNITS.PERCENT, min: 0, max: 100 },
      ),
      sensor(
        ids,
        FEATURE.CHARGING,
        'Sock charging',
        DEVICE_FEATURE_CATEGORIES.BATTERY,
        DEVICE_FEATURE_TYPES.BATTERY.CHARGING,
      ),
      sensor(
        ids,
        FEATURE.CONNECTED,
        'Sock connected',
        DEVICE_FEATURE_CATEGORIES.PRESENCE_SENSOR,
        DEVICE_FEATURE_TYPES.SENSOR.BINARY,
      ),
      {
        name: 'Base station',
        external_id: ids.feature(FEATURE.BASE_STATION),
        category: DEVICE_FEATURE_CATEGORIES.SWITCH,
        type: DEVICE_FEATURE_TYPES.SWITCH.BINARY,
        min: 0,
        max: 1,
        read_only: false,
        has_feedback: true,
        keep_history: false,
      },
    ],
  };
}

/**
 * States to publish for one reading. The heart rate and the oxygen level mean
 * nothing while the sock is off the foot (the cloud reports 0): they are left
 * out, so the history shows no fake zeros.
 */
export function buildStates(gladys, dsn, readings) {
  const ids = gladys.externalIds(DEVICE_TYPE, dsn);
  const states = [
    { key: FEATURE.MOVEMENT, state: readings.movement > 0 ? 1 : 0 },
    { key: FEATURE.BATTERY, state: readings.battery },
    { key: FEATURE.CHARGING, state: readings.charging ? 1 : 0 },
    { key: FEATURE.CONNECTED, state: readings.sockConnected ? 1 : 0 },
    { key: FEATURE.BASE_STATION, state: readings.baseStationOn ? 1 : 0 },
  ];
  if (readings.sockConnected) {
    states.push(
      { key: FEATURE.HEART_RATE, state: readings.heartRate },
      { key: FEATURE.OXYGEN, state: readings.oxygen },
    );
  }
  return states.map(({ key, state }) => ({
    device_feature_external_id: ids.feature(key),
    state,
  }));
}
