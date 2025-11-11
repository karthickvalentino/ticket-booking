import { FastifyInstance } from 'fastify';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';

export const setupSwagger = (app: FastifyInstance) => {
  app.register(swagger, {
    swagger: {
      info: {
        title: 'Cinema Ticket Purchasing API',
        description: 'API for managing cinemas and purchasing tickets',
        version: '1.0.0',
      },
      // host: 'localhost:3000',
      schemes: ['http', 'https'],
      consumes: ['application/json'],
      produces: ['application/json'],
      tags: [
        { name: 'cinema', description: 'Cinema related endpoints' },
        { name: 'seats', description: 'Seat related endpoints' },
      ],
    },
  });

  app.register(swaggerUi, {
    routePrefix: '/documentation',
    uiConfig: {
      docExpansion: 'list',
      deepLinking: false,
    },
    // uiHooks: {
    //   onRequest: function (request, reply, next) { next(); },
    //   preHandler: function (request, reply, next) { next(); },
    // },
    staticCSP: false,
    transformStaticCSP: (header) => header,
    transformSpecification: (swaggerObject, request, reply) => { return swaggerObject; },
    transformSpecificationClone: true,
  });
  app.addHook('onRequest', async (req, reply) => {
    if (req.url.startsWith('/documentation')) {
      reply.header('Content-Security-Policy', "default-src * 'unsafe-inline' 'unsafe-eval' data: blob:;");
    }
  });
};
