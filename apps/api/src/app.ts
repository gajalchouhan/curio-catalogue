import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import { readFile } from 'node:fs/promises';
import { z, ZodError } from 'zod';
import { enquirySchema } from '@curio/contracts';
import { CatalogueService, type ProductSource } from './domain/catalogue.js';
import { EmailUnavailableError, type EmailSender } from './domain/enquiries.js';

const productIdSchema = z.object({ id: z.coerce.number().int().positive() });
const listSchema = z.object({
  category: z.string().trim().min(1).max(100).optional(),
  q: z.string().trim().max(200).optional(),
  featured: z.enum(['true', 'false']).optional(),
});

export function buildApp(options: {
  source: ProductSource;
  email: EmailSender;
  featuredIds?: number[];
  origin?: string;
  logger?: boolean;
  enquiryLimit?: number;
}) {
  const app = Fastify({ logger: options.logger ?? false, bodyLimit: 16_384 });
  const catalogue = new CatalogueService(options.source, options.featuredIds);
  app.register(helmet);
  app.register(cors, {
    origin: options.origin ?? 'http://localhost:5173',
    methods: ['GET', 'POST'],
  });
  app.register(rateLimit, { global: false });

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof ZodError) {
      return reply
        .code(400)
        .send({
          message: 'Please check the supplied details.',
          issues: error.flatten().fieldErrors,
        });
    }
    if (error instanceof EmailUnavailableError) {
      return reply
        .code(503)
        .send({ message: 'We could not send your enquiry. Please try again shortly.' });
    }
    const code = error instanceof Error && 'statusCode' in error ? error.statusCode : undefined;
    const status = typeof code === 'number' && code >= 400 && code < 500 ? code : 500;
    if (status === 500) request.log.error({ err: error }, 'Request failed');
    return reply
      .code(status)
      .send({
        message:
          status === 429
            ? 'Too many enquiries. Please wait a minute and try again.'
            : status === 500
              ? 'Something went wrong. Please try again.'
              : 'Invalid request.',
      });
  });

  // Register routes after plugins so rate-limit's onRoute hook is installed.
  app.register(async function routes(app) {
    app.get('/health', async () => ({ status: 'ok' }));
    app.get('/api/categories', async () => ({ categories: await catalogue.categories() }));
    app.get('/api/products', async (request) => {
      const query = listSchema.parse(request.query);
      return catalogue.list({
        category: query.category,
        query: query.q,
        featured: query.featured === 'true',
      });
    });
    app.get('/api/products/:id', async (request, reply) => {
      const { id } = productIdSchema.parse(request.params);
      const product = await catalogue.find(id);
      return product ?? reply.code(404).send({ message: 'Product not found.' });
    });

    // Serve bundled images locally. Neither the browser nor this route fetches an arbitrary URL.
    app.get('/api/images/:file', async (request, reply) => {
      const { file } = z
        .object({
          file: z
            .string()
            .max(160)
            .regex(/^[a-zA-Z0-9_.+-]+\.(jpg|jpeg|png|webp)$/),
        })
        .parse(request.params);
      try {
        const data = await readFile(new URL(`./assets/${file}`, import.meta.url));
        return reply
          .header('Cache-Control', 'public, max-age=86400')
          .type(
            file.endsWith('.png')
              ? 'image/png'
              : file.endsWith('.webp')
                ? 'image/webp'
                : 'image/jpeg',
          )
          .send(data);
      } catch {
        return reply.code(404).send({ message: 'Image unavailable.' });
      }
    });

    app.post(
      '/api/enquiries',
      {
        config: { rateLimit: { max: options.enquiryLimit ?? 5, timeWindow: '1 minute' } },
      },
      async (request, reply) => {
        const enquiry = enquirySchema.parse(request.body);
        if (enquiry.website)
          return reply.code(202).send({ message: 'Thank you for your enquiry.' });
        const product = await catalogue.find(enquiry.productId);
        if (!product) return reply.code(404).send({ message: 'Product not found.' });
        try {
          await options.email.send(enquiry, product);
        } catch {
          throw new EmailUnavailableError();
        }
        return reply.code(202).send({ message: 'Thank you for your enquiry.' });
      },
    );
  });
  return app;
}
