import { buildApp } from './app.js';
import { readConfig } from './config.js';
import { FakeStoreSource } from './adapters/fake-store.js';
import { SmtpEmailSender } from './adapters/smtp-email.js';
const config = readConfig();
const app = buildApp({
  source: new FakeStoreSource({
    ttlMs: config.CATALOG_TTL_MS,
    fixtureOnly: config.CATALOG_SOURCE === 'fixture',
    onFallback: () => app.log.warn('Catalogue upstream unavailable; serving fallback data'),
  }),
  email: new SmtpEmailSender({
    host: config.SMTP_HOST,
    port: config.SMTP_PORT,
    secure: config.SMTP_SECURE,
    user: config.SMTP_USER,
    pass: config.SMTP_PASS,
    from: config.FROM_EMAIL,
    to: config.SALES_EMAIL,
  }),
  featuredIds: config.FEATURED_PRODUCT_IDS,
  origin: config.WEB_ORIGIN,
  logger: true,
});
for (const signal of ['SIGINT', 'SIGTERM'] as const)
  process.once(signal, () => {
    void app.close().then(() => process.exit(0));
  });
try {
  await app.listen({ port: config.PORT, host: config.HOST });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
