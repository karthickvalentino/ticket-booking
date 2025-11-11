import fastify from 'fastify';
import { FastifyInstance } from 'fastify';
import fastifyHelmet from '@fastify/helmet';
import { PrismaClient } from '@prisma/client';
import { zodToJsonSchema } from 'zod-to-json-schema';
import { ZodTypeAny } from 'zod';
import cors from '@fastify/cors';

import { registerRoutes } from './api/cinemas/routes';
import { setupSwagger } from './config/swagger';
import { connectRedis } from './cache/redis';
import { connectRabbitMQ } from './messaging/rabbitmq';

import {
  createCinemaBodySchema,
  createCinemaResponseSchema,
  purchaseSeatBodySchema,
  purchaseSeatParamsSchema,
  seatResponseSchema,
  purchaseTwoSeatsResponseSchema,
} from './api/cinemas/schemas';

const app = fastify({ logger: true });
const prisma = new PrismaClient();

declare module 'fastify' {
  interface FastifyInstance {
    prisma: PrismaClient;
  }

  interface FastifyRequest {
    prisma: PrismaClient;
  }
}

app.decorate('prisma', prisma);

app.addHook('onRequest', async (request) => {
  request.prisma = prisma;
});

app.register(cors, {
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
});

function registerZodSchema(app: FastifyInstance, schema: ZodTypeAny, id: string) {
  const jsonSchema = zodToJsonSchema(schema, { target: "jsonSchema7" }) as any; // cast to bypass TS typing
  jsonSchema.$id = id;
  app.addSchema(jsonSchema);
  console.log(jsonSchema);
}

// Register schemas ONCE, each with explicit $id
registerZodSchema(app, createCinemaBodySchema, 'createCinemaBodySchema');
registerZodSchema(app, createCinemaResponseSchema, 'createCinemaResponseSchema');
registerZodSchema(app, purchaseSeatBodySchema, 'purchaseSeatBodySchema');
registerZodSchema(app, purchaseSeatParamsSchema, 'purchaseSeatParamsSchema');
registerZodSchema(app, seatResponseSchema, 'seatResponseSchema');
registerZodSchema(app, purchaseTwoSeatsResponseSchema, 'purchaseTwoSeatsResponseSchema');


// Register routes first so the swagger plugin can pick them up, then register Swagger
registerRoutes(app);
setupSwagger(app);

const start = async () => {
  try {
    await connectRedis();
    await connectRabbitMQ();
    console.log('Schemas:', Object.keys(app.getSchemas()));
    await app.listen({ port: 3000, host: '0.0.0.0' });
    console.log(app.printRoutes());
    console.log('Server listening on http://localhost:3000');
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};

start();
