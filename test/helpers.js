// Fake Owlet cloud: an injected fetch, so the tests never touch the network.
import { OwletClient } from '../src/owlet.js';

export const vitals = (overrides = {}) => ({
  hr: 120,
  ox: 98,
  mv: 0,
  bat: 80,
  chg: 0,
  sc: 1,
  bso: true,
  ...overrides,
});

const property = (name, value) => ({ property: { name, value } });

/** Properties payload of a v3 sock. */
export const v3Properties = (v = vitals(), extra = {}) => [
  property('REAL_TIME_VITALS', JSON.stringify(v)),
  ...Object.entries(extra).map(([name, value]) => property(name, value)),
];

/**
 * Build a fetch answering like the Owlet cloud. `state.properties` is the
 * property list returned for every sock, `state.calls` records the requests.
 */
export function createFakeCloud(state = {}) {
  state.calls = [];
  state.properties ??= v3Properties();
  state.devices ??= [{ device: { dsn: 'AC000W000000001', product_name: 'Baby', model: 'OBM' } }];
  const json = (body, status = 200) => new Response(JSON.stringify(body), { status });
  return async (url, options = {}) => {
    const { pathname, host } = new URL(url);
    state.calls.push({ url: String(url), method: options.method ?? 'GET', body: options.body });
    if (host === 'www.googleapis.com') {
      const form = new URLSearchParams(options.body);
      return form.get('password') === 'good'
        ? json({ idToken: 'id-token' })
        : json({ error: { message: 'INVALID_LOGIN_CREDENTIALS' } }, 400);
    }
    if (pathname === '/mini/') return json({ mini_token: 'mini' });
    if (pathname.endsWith('token_sign_in'))
      return json({ access_token: 'access', expires_in: 3600 });
    if (pathname.endsWith('/devices.json')) return json(state.devices);
    if (pathname.endsWith('/properties.json')) return json(state.properties);
    return json({ ok: true }, 201);
  };
}

export const createClient = (state, password = 'good') =>
  new OwletClient({ region: 'world', email: 'a@b.c', password }, createFakeCloud(state));
