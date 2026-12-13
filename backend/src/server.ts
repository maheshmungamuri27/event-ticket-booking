import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { ensureAdmin, seedDemoEventsIfEmpty } from './bootstrap.js';
import { loadConfig } from './config.js';
import { buildContainer } from './container.js';
import { createApp } from './http/app.js';

const config = loadConfig(process.env);

if (config.databasePath !== ':memory:') mkdirSync(dirname(config.databasePath), { recursive: true });

const container = buildContainer(config);
if (config.admin) await ensureAdmin(container, config.admin);
seedDemoEventsIfEmpty(container);

createApp(container, { corsOrigin: config.corsOrigin }).listen(config.port, () => {
  console.log(`Event Ticket Booking API listening on http://localhost:${config.port}`);
});
