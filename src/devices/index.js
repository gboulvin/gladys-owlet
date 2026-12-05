// -----------------------------------------------------------------------------
// Sock registry and monitor.
//
// The monitor owns the Owlet client and the last reading of every sock. Each
// refresh reads the cloud once per sock, publishes the states, and fires the
// scene events on the TRANSITIONS only (an alert switching on, the sock being
// put on or taken off): never one event per read, the core admits 300
// events per minute and a repeated alert is not a new one.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { OwletClient } from '../owlet.js';
import { buildDevice, buildStates, deviceExternalId } from './sock.js';

const logger = createLogger({ name: 'sock' });

// Scene trigger keys fired here: each must be declared in the manifest.
export const ALERT_RAISED_TRIGGER = 'alert_raised';
export const SOCK_CONNECTION_TRIGGER = 'sock_connection_changed';
export const SCENE_TRIGGER_KEYS = [ALERT_RAISED_TRIGGER, SOCK_CONNECTION_TRIGGER];

export class SockMonitor {
  constructor(createClient = (config) => new OwletClient(config)) {
    this.createClient = createClient;
    this.client = null;
    this.credentials = '';
    this.socks = new Map(); // dsn -> { dsn, name, model, sw_version, readings }
  }

  /** (Re)build the client when the account settings changed. */
  configure(config) {
    const credentials = JSON.stringify([config.region, config.email, config.password]);
    if (credentials !== this.credentials) {
      this.credentials = credentials;
      this.client = this.createClient(config);
      this.socks.clear();
    }
  }

  /** The socks of the account, read from the cloud. */
  async discover() {
    const socks = await this.client.listSocks();
    this.socks = new Map(socks.map((sock) => [sock.dsn, sock]));
    return socks;
  }

  /** Discovery payloads of the socks of the account. */
  async buildDiscoveredDevices(gladys) {
    return (await this.discover()).map((sock) => buildDevice(gladys, sock));
  }

  /** The dsn of the sock a Gladys device external_id stands for. */
  findDsn(gladys, externalId) {
    for (const dsn of this.socks.keys()) {
      if (deviceExternalId(gladys, dsn) === externalId) {
        return dsn;
      }
    }
    return undefined;
  }

  /** Read one sock, publish its states, fire the transition events. */
  async refreshSock(gladys, dsn) {
    const readings = await this.client.readSock(dsn);
    if (!readings) {
      throw new Error(`The device ${dsn} is not a sock`);
    }
    const sock = this.socks.get(dsn) ?? { dsn, name: 'Owlet' };
    const previous = sock.readings;
    this.socks.set(dsn, { ...sock, readings });
    await gladys.publishStates(buildStates(gladys, dsn, readings));
    if (previous) {
      await this.#fireEvents(gladys, dsn, previous, readings);
    }
    return readings;
  }

  /** Read every known sock. A failing sock does not stop the others. */
  async refreshAll(gladys) {
    for (const dsn of [...this.socks.keys()]) {
      try {
        await this.refreshSock(gladys, dsn);
      } catch (err) {
        logger.error(`Refresh of ${dsn} failed: ${err.message}`);
      }
    }
  }

  async #fireEvents(gladys, dsn, previous, readings) {
    const device = deviceExternalId(gladys, dsn);
    for (const [alert, raised] of Object.entries(readings.alerts)) {
      if (raised && !previous.alerts[alert]) {
        await gladys.publishSceneEvent(ALERT_RAISED_TRIGGER, {
          device,
          alert,
          heart_rate: readings.heartRate,
          oxygen: readings.oxygen,
        });
      }
    }
    if (readings.sockConnected !== previous.sockConnected) {
      await gladys.publishSceneEvent(SOCK_CONNECTION_TRIGGER, {
        device,
        connected: readings.sockConnected,
      });
    }
  }

  /** Command: turn the base station of a sock on or off, then re-read it. */
  async setBaseStation(gladys, dsn, on) {
    await this.client.setBaseStation(dsn, on);
    // The cloud takes a moment to reflect the command: publish the intended
    // state now, the next read corrects it if the command was ignored.
    const sock = this.socks.get(dsn);
    if (sock?.readings) {
      sock.readings = { ...sock.readings, baseStationOn: on };
      await gladys.publishStates(buildStates(gladys, dsn, sock.readings));
    }
  }

  /** Start the periodic refresh. Returns the cleanup function. */
  start(gladys, config) {
    const timer = setInterval(() => {
      this.refreshAll(gladys).catch((err) => logger.error('Periodic refresh failed', err));
    }, config.poll_frequency * 1000);
    return () => clearInterval(timer);
  }
}
