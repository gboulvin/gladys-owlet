// -----------------------------------------------------------------------------
// Owlet cloud client (Ayla Networks backend behind the Owlet Care app).
//
// Owlet exposes no local API: the Smart Sock talks to its base station, which
// talks to the cloud. The flow below is the one the Owlet apps and the open
// source `pyowletapi` library (used by the Home Assistant integration) use:
//   1. Firebase identity toolkit: email + password -> id token;
//   2. Owlet "mini" SSO: id token -> mini token;
//   3. Ayla token_sign_in: mini token -> API access token;
//   4. Ayla REST API: devices and their properties.
// The app ids below are public client identifiers embedded in the Owlet apps,
// not user secrets. The user's own email and password are never logged.
// -----------------------------------------------------------------------------

const REGION_INFO = {
  world: {
    url_mini: 'https://ayla-sso.owletdata.com/mini/',
    url_signin: 'https://user-field-1a2039d9.aylanetworks.com/api/v1/token_sign_in',
    url_base: 'https://ads-field-1a2039d9.aylanetworks.com/apiv1',
    api_key: 'AIzaSyCsDZ8kWxQuLJAMVnmEhEkayH1TSxKXfGA',
    app_id: 'sso-prod-3g-id',
    app_secret: 'sso-prod-UEjtnPCtFfjdwIwxqnC0OipxRFU',
  },
  europe: {
    url_mini: 'https://ayla-sso.eu.owletdata.com/mini/',
    url_signin: 'https://user-field-eu-1a2039d9.aylanetworks.com/api/v1/token_sign_in',
    url_base: 'https://ads-field-eu-1a2039d9.aylanetworks.com/apiv1',
    api_key: 'AIzaSyDm6EhV70wudwN3iOSq3vTjtsdGjdFLuuM',
    app_id: 'OwletCare-Android-EU-fw-id',
    app_secret: 'OwletCare-Android-EU-JKupMPBoj_Npce_9a95Pc8Qo0Mw',
  },
};

const IDENTITY_URL = 'https://www.googleapis.com/identitytoolkit/v3/relyingparty/verifyPassword';
const ANDROID_HEADERS = {
  'X-Android-Package': 'com.owletcare.owletcare',
  'X-Android-Cert': '2A3BC26DB0B8B0792DBE28E6FFDC2598F9B12B74',
};
const REQUEST_TIMEOUT_MS = 15_000;

// The user must fix the credentials (as opposed to a transient network error).
export class OwletAuthError extends Error {
  constructor(message) {
    super(message);
    this.name = 'OwletAuthError';
  }
}

const parseJson = (value) => {
  try {
    return JSON.parse(value);
  } catch {
    return {};
  }
};

/**
 * Turn the raw properties of a sock (name -> property) into the readings the
 * integration publishes. Two generations of socks exist: v3 packs its vitals in
 * a JSON `REAL_TIME_VITALS` property, v2 has one property per vital.
 * Returns null for a device that is neither (a base station without a sock...).
 */
export function normalizeProperties(properties) {
  const value = (name) => properties[name]?.value;
  const flag = (name) => value(name) === 1 || value(name) === true || value(name) === '1';
  const alerts = {
    high_heart_rate: flag('HIGH_HR_ALRT'),
    low_heart_rate: flag('LOW_HR_ALRT'),
    high_oxygen: flag('HIGH_OX_ALRT'),
    low_oxygen: flag('LOW_OX_ALRT'),
    low_battery: flag('LOW_BATT_ALRT'),
    critical_battery: flag('CRIT_BATT_ALRT'),
    critical_oxygen: flag('CRIT_OX_ALRT'),
    sock_disconnected: flag('SOCK_DISCON_ALRT'),
    lost_power: flag('LOST_POWER_ALRT'),
  };

  if (properties.REAL_TIME_VITALS) {
    const vitals = parseJson(value('REAL_TIME_VITALS'));
    return {
      version: 3,
      heartRate: Number(vitals.hr ?? 0),
      oxygen: Number(vitals.ox ?? 0),
      movement: Number(vitals.mv ?? 0),
      battery: Number(vitals.bat ?? 0),
      charging: Number(vitals.chg ?? 0) > 0,
      sockConnected: Number(vitals.sc ?? 0) === 1,
      baseStationOn: vitals.bso === true || vitals.bso === 1,
      alerts,
    };
  }
  if (properties.CHARGE_STATUS) {
    return {
      version: 2,
      heartRate: Number(value('HEART_RATE') ?? 0),
      oxygen: Number(value('OXYGEN_LEVEL') ?? 0),
      movement: Number(value('MOVEMENT') ?? 0),
      battery: Number(value('BATT_LEVEL') ?? 0),
      charging: Number(value('CHARGE_STATUS') ?? 0) > 0,
      sockConnected: flag('SOCK_CONNECTION'),
      baseStationOn: flag('BASE_STATION_ON'),
      alerts,
    };
  }
  return null;
}

export class OwletClient {
  /**
   * @param {{ region: string, email: string, password: string }} credentials
   * @param {typeof fetch} [fetchImpl] injected by the tests (no network there)
   */
  constructor({ region, email, password }, fetchImpl = globalThis.fetch) {
    this.info = REGION_INFO[region] ?? REGION_INFO.world;
    this.email = email;
    this.password = password;
    this.fetch = fetchImpl;
    this.token = null;
    this.expiry = 0;
  }

  async #call(url, options = {}) {
    const response = await this.fetch(url, {
      ...options,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    const text = await response.text();
    return { status: response.status, ok: response.ok, body: text ? parseJson(text) : {} };
  }

  async login() {
    if (!this.email || !this.password) {
      throw new OwletAuthError('Email or password missing');
    }
    const identity = await this.#call(`${IDENTITY_URL}?key=${this.info.api_key}`, {
      method: 'POST',
      headers: ANDROID_HEADERS,
      body: new URLSearchParams({
        email: this.email,
        password: this.password,
        returnSecureToken: 'true',
      }),
    });
    if (!identity.ok) {
      const reason = String(identity.body?.error?.message ?? '');
      if (identity.status === 400 && reason.startsWith('INVALID_LOGIN_CREDENTIALS')) {
        throw new OwletAuthError('Invalid login credentials');
      }
      if (reason.startsWith('TOO_MANY_ATTEMPTS')) {
        throw new OwletAuthError('Too many attempts, try again later');
      }
      throw new Error(`Owlet identity service answered ${identity.status}`);
    }

    const mini = await this.#call(this.info.url_mini, {
      headers: { Authorization: identity.body.idToken },
    });
    if (!mini.ok || !mini.body.mini_token) {
      throw new Error(`Owlet SSO answered ${mini.status}`);
    }

    const signIn = await this.#call(this.info.url_signin, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        app_id: this.info.app_id,
        app_secret: this.info.app_secret,
        provider: 'owl_id',
        token: mini.body.mini_token,
      }),
    });
    if (!signIn.ok || !signIn.body.access_token) {
      throw new Error(`Owlet sign-in answered ${signIn.status}`);
    }
    this.token = signIn.body.access_token;
    // One minute of margin so a token never expires mid-request.
    this.expiry = Date.now() + (Number(signIn.body.expires_in) - 60) * 1000;
  }

  async #request(method, path, data) {
    if (!this.token || Date.now() >= this.expiry) {
      await this.login();
    }
    const send = () =>
      this.#call(this.info.url_base + path, {
        method,
        headers: { Authorization: `auth_token ${this.token}`, 'Content-Type': 'application/json' },
        body: data === undefined ? undefined : JSON.stringify(data),
      });
    let result = await send();
    if (result.status === 401) {
      // Token revoked before its expiry: sign in again, once.
      await this.login();
      result = await send();
    }
    if (!result.ok) {
      throw new Error(`Owlet API answered ${result.status} for ${method} ${path}`);
    }
    return result.body;
  }

  // The base station only answers once the app declares itself active.
  #activate(dsn) {
    return this.#request('POST', `/dsns/${dsn}/properties/APP_ACTIVE/datapoints.json`, {
      datapoint: { metadata: {}, value: 1 },
    });
  }

  /** Raw properties of a device, keyed by name. */
  async getProperties(dsn) {
    await this.#activate(dsn);
    const list = await this.#request('GET', `/dsns/${dsn}/properties.json`);
    return Object.fromEntries(
      (Array.isArray(list) ? list : []).map(({ property }) => [property.name, property]),
    );
  }

  /** The socks of the account: `[{ dsn, name, model, sw_version, readings }]`. */
  async listSocks() {
    const devices = await this.#request('GET', '/devices.json');
    const socks = [];
    for (const { device } of Array.isArray(devices) ? devices : []) {
      const readings = normalizeProperties(await this.getProperties(device.dsn));
      if (readings) {
        socks.push({
          dsn: device.dsn,
          name: device.product_name || 'Owlet',
          model: device.model ?? '',
          sw_version: device.sw_version ?? '',
          readings,
        });
      }
    }
    return socks;
  }

  /** Read one sock again. */
  async readSock(dsn) {
    return normalizeProperties(await this.getProperties(dsn));
  }

  /** Turn the base station on or off (sock v3 command). */
  async setBaseStation(dsn, on) {
    await this.#activate(dsn);
    const value = JSON.stringify({ ts: Math.floor(Date.now() / 1000), val: on ? 'true' : 'false' });
    await this.#request('POST', `/dsns/${dsn}/properties/BASE_STATION_ON_CMD/datapoints.json`, {
      datapoint: { metadata: {}, value },
    });
  }
}
