// -----------------------------------------------------------------------------
// SDK wiring of the Owlet integration: every handler, registered on the given
// client BEFORE connect(). Kept out of index.js so the tests can run it against
// the SDK's fake Gladys.
// -----------------------------------------------------------------------------

import { logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './config.js';
import { SockMonitor } from './devices/index.js';
import { DEVICE_TYPE, FEATURE } from './devices/sock.js';
import { OwletAuthError } from './owlet.js';
import { SCENE_ACTIONS } from './scenes.js';
import { WIDGETS, refreshWidgets } from './widgets.js';

/**
 * @param {import('@gladysassistant/integration-sdk').GladysIntegration} gladys
 * @param {{ monitor?: SockMonitor }} [options] the sock monitor, injectable for the tests
 * @returns {{ stop: () => void }} stops the periodic refresh (shutdown)
 */
export function registerHandlers(gladys, { monitor = new SockMonitor() } = {}) {
  let config = normalizeConfig();
  let stopMonitor = null;

  const AUTH_FAILED = {
    en: 'Owlet refused the email or password.',
    fr: "Owlet a refusé l'email ou le mot de passe.",
    de: 'Owlet hat die E-Mail oder das Passwort abgelehnt.',
    es: 'Owlet rechazó el correo o la contraseña.',
  };
  const CLOUD_FAILED = {
    en: 'The Owlet cloud is unreachable, check the integration logs.',
    fr: "Le cloud Owlet est injoignable, consultez les logs de l'intégration.",
    de: 'Die Owlet-Cloud ist nicht erreichbar, prüfen Sie die Logs der Integration.',
    es: 'La nube de Owlet no responde, revise los registros de la integración.',
  };

  // (Re)connect to the Owlet account, publish the socks, start the refresh.
  async function synchronize() {
    stopMonitor?.();
    stopMonitor = null;
    monitor.configure(config);
    try {
      await gladys.publishDiscoveredDevices(await monitor.buildDiscoveredDevices(gladys));
      await monitor.refreshAll(gladys);
      stopMonitor = monitor.start(gladys, config);
      refreshWidgets(gladys);
      await gladys.setConnectionStatus(true);
    } catch (err) {
      // Never log the credentials: the error messages carry none.
      logger.error(`Owlet synchronization failed: ${err.message}`);
      await gladys
        .setConnectionStatus(false, err instanceof OwletAuthError ? AUTH_FAILED : CLOUD_FAILED)
        .catch(() => {});
    }
  }

  gladys.onScanRequest(async () => {
    logger.info('onScanRequest -> publishing the socks of the account');
    monitor.configure(config);
    await gladys.publishDiscoveredDevices(await monitor.buildDiscoveredDevices(gladys));
  });

  // The only command: the base station switch.
  gladys.onSetValue(async (device, feature, value) => {
    logger.info(`onSetValue <- ${feature.external_id} = ${value}`);
    const dsn = monitor.findDsn(gladys, device.external_id);
    if (
      !dsn ||
      feature.external_id !== gladys.externalIds(DEVICE_TYPE, dsn).feature(FEATURE.BASE_STATION)
    ) {
      throw new Error(`No command handler for ${feature.external_id}`);
    }
    await monitor.setBaseStation(gladys, dsn, Number(value) === 1);
  });

  for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
    gladys.onSceneAction(actionKey, (fields) => handler(gladys, { fields, monitor }));
  }

  for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
    gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, monitor }));
    gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
      widget.action(gladys, { actionKey, params, settings, monitor }),
    );
  }

  // Manifest button of the Configuration screen: check the account.
  gladys.onAction('test_connection', async () => {
    monitor.configure(config);
    try {
      const socks = await monitor.discover();
      return {
        en: `Connected: ${socks.length} sock(s) found.`,
        fr: `Connecté : ${socks.length} chaussette(s) trouvée(s).`,
        de: `Verbunden: ${socks.length} Socke(n) gefunden.`,
        es: `Conectado: ${socks.length} calcetín(es) encontrado(s).`,
      };
    } catch (err) {
      if (err instanceof OwletAuthError) {
        return AUTH_FAILED;
      }
      throw err;
    }
  });

  gladys.onConfigUpdated(async (newConfig) => {
    logger.info('onConfigUpdated -> new configuration received');
    config = normalizeConfig(newConfig);
    await synchronize();
  });

  // Nobody awaits this listener: an error escaping it would stop the container.
  // When Gladys refuses the read, the SDK still holds the configuration it read
  // just before emitting 'connected'.
  const onConnected = async () => {
    config = normalizeConfig(await gladys.getConfig().catch(() => gladys.config));
    await synchronize();
  };
  gladys.on('connected', () =>
    onConnected().catch((err) => logger.error(`Start failed: ${err.message}`)),
  );

  gladys.on('disconnected', () => {
    stopMonitor?.();
    stopMonitor = null;
  });

  return { stop: () => stopMonitor?.() };
}
