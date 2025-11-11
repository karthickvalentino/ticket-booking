import fastify from 'fastify';
import { PrismaClient } from '@prisma/client';
import { registerRoutes } from './api/cinemas/routes';
import { setupSwagger } from '../src/config/swagger';
import cors from '@fastify/cors';

import { connectRedis } from './cache/redis';
import { connectRabbitMQ } from './messaging/rabbitmq';

const app = fastify({ logger: true });
const prisma = new PrismaClient();

declare module 'fastify' {
  interface FastifyInstance {
    prisma: PrismaClient;
  }
}

app.decorate('prisma', prisma);

app.register(cors, {
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
});

setupSwagger(app);
registerRoutes(app);

const start = async () => {
  try {
    await connectRedis();
    await connectRabbitMQ();
    await app.listen({ port: 3000, host: '0.0.0.0' });
    console.log('Server listening on http://localhost:3000');
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
};

start();
