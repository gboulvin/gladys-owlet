// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the `config_schema` of
// the manifest. This module provides the defaults and normalizes the received
// object, so the rest of the code never deals with `undefined`.
// -----------------------------------------------------------------------------

// Must stay consistent with the `default` values of the manifest.
export const DEFAULT_CONFIG = {
  region: 'world', // 'world' (Americas, Asia...) | 'europe': the Owlet account region
  email: '',
  password: '',
  // Seconds between two reads of the Owlet cloud (one minute minimum).
  poll_frequency: 60,
};

export const REGIONS = ['world', 'europe'];

/**
 * Merge the user config with the defaults and force the types.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const frequency = Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency);
  return {
    region: REGIONS.includes(raw.region) ? raw.region : DEFAULT_CONFIG.region,
    email: String(raw.email ?? '').trim(),
    password: String(raw.password ?? ''),
    poll_frequency: Number.isFinite(frequency) ? Math.min(Math.max(frequency, 60), 3600) : 60,
  };
}
