// -----------------------------------------------------------------------------
// Entry point of the Owlet integration: SDK bootstrap only. The handlers are
// registered by src/app.js BEFORE connect(); the logic lives in src/ (the
// Owlet cloud client, the sock monitor, scene actions, widgets).
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { registerHandlers } from './src/app.js';

const gladys = new GladysIntegration();
const app = registerHandlers(gladys);

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
  app.stop();
});

logger.info('Starting the Owlet integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
