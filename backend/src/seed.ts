import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { ensureAdmin, seedDemoEvents } from './bootstrap.js';
import { loadConfig } from './config.js';
import { buildContainer } from './container.js';

/** `npm run seed`: creates an admin (from ADMIN_EMAIL/ADMIN_PASSWORD or demo defaults) and demo events. */
const config = loadConfig(process.env);
if (config.databasePath !== ':memory:') mkdirSync(dirname(config.databasePath), { recursive: true });

const container = buildContainer(config);
const admin = config.admin ?? { email: 'admin@example.com', password: 'admin12345' };

await ensureAdmin(container, admin);
seedDemoEvents(container);

console.log(`Seeded demo events. Admin login: ${admin.email} / ${admin.password}`);
