// -----------------------------------------------------------------------------
// Dashboard widgets (manifest `widgets`). The content is declarative: the core
// renders it with its own theme and translations. Tiles bound to a
// `device_feature` are LIVE (they follow the published states); the status
// rows are computed here and refreshed on the TTL or on a nudge.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { DEVICE_TYPE, FEATURE } from './devices/sock.js';

const logger = createLogger({ name: 'widgets' });

export const SOCK_STATUS_WIDGET = 'sock_status';

const ACTIONS = { REFRESH: 'refresh' };

const YES_NO = {
  true: { en: 'Yes', fr: 'Oui', de: 'Ja', es: 'Sí' },
  false: { en: 'No', fr: 'Non', de: 'Nein', es: 'No' },
};

export const WIDGETS = {
  [SOCK_STATUS_WIDGET]: {
    async get(gladys, { settings, monitor }) {
      logger.debug(`onWidgetGet <- ${SOCK_STATUS_WIDGET}`);
      const dsn = settings?.device ? monitor.findDsn(gladys, settings.device) : undefined;
      if (!dsn) {
        return {
          ttl_seconds: 60,
          components: [
            {
              type: 'text',
              text: {
                en: 'Choose a sock in the widget settings.',
                fr: 'Choisissez une chaussette dans les réglages du widget.',
                de: 'Wählen Sie in den Widget-Einstellungen eine Socke aus.',
                es: 'Elija un calcetín en los ajustes del widget.',
              },
            },
          ],
        };
      }
      const ids = gladys.externalIds(DEVICE_TYPE, dsn);
      const { readings } = monitor.socks.get(dsn);
      const tile = (key, label, icon) => ({
        type: 'value',
        label,
        icon,
        device_feature: ids.feature(key),
      });
      return {
        ttl_seconds: 60,
        components: [
          tile(
            FEATURE.HEART_RATE,
            {
              en: 'Heart rate',
              fr: 'Rythme cardiaque',
              de: 'Herzfrequenz',
              es: 'Frecuencia cardíaca',
            },
            'heart',
          ),
          tile(
            FEATURE.OXYGEN,
            { en: 'Oxygen', fr: 'Oxygène', de: 'Sauerstoff', es: 'Oxígeno' },
            'activity',
          ),
          tile(
            FEATURE.BATTERY,
            { en: 'Battery', fr: 'Batterie', de: 'Batterie', es: 'Batería' },
            'battery',
          ),
          {
            type: 'status',
            items: [
              {
                label: {
                  en: 'Sock on the foot',
                  fr: 'Chaussette portée',
                  de: 'Socke getragen',
                  es: 'Calcetín puesto',
                },
                icon: 'wifi',
                value: YES_NO[readings.sockConnected],
                color: readings.sockConnected ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.NEUTRAL,
              },
              {
                label: {
                  en: 'Base station on',
                  fr: 'Base allumée',
                  de: 'Basisstation an',
                  es: 'Base encendida',
                },
                icon: 'power',
                value: YES_NO[readings.baseStationOn],
                color: readings.baseStationOn ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.NEUTRAL,
              },
            ],
          },
          {
            type: 'button',
            label: { en: 'Refresh', fr: 'Actualiser', de: 'Aktualisieren', es: 'Actualizar' },
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.REFRESH, params: { device: settings.device } },
          },
        ],
      };
    },

    async action(gladys, { actionKey, params, monitor }) {
      logger.info(`onWidgetAction <- ${SOCK_STATUS_WIDGET}.${actionKey}`);
      const dsn = monitor.findDsn(gladys, params.device);
      if (!dsn) {
        throw new Error('Unknown Owlet device');
      }
      if (actionKey === ACTIONS.REFRESH) {
        await monitor.refreshSock(gladys, dsn);
        return { en: 'Updated.', fr: 'Actualisé.', de: 'Aktualisiert.', es: 'Actualizado.' };
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull every widget now (rate-limited core-side). */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
