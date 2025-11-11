import { FastifyInstance } from 'fastify';
import { createCinemaHandler, purchaseSeatHandler, purchaseTwoConsecutiveSeatsHandler } from './controller';
import { createCinemaBodySchema, createCinemaResponseSchema, purchaseSeatBodySchema, purchaseSeatParamsSchema, seatResponseSchema, purchaseTwoSeatsResponseSchema } from './schemas';
import { zodToJsonSchema } from 'zod-to-json-schema';

export const registerRoutes = (app: FastifyInstance) => {
  app.post(
    '/cinemas',
    {
      schema: {
        tags: ['Cinema'],
        summary: 'Create a new cinema',
        body: zodToJsonSchema(createCinemaBodySchema),
        response: {
          201: zodToJsonSchema(createCinemaResponseSchema),
        },
      },
    },
    createCinemaHandler
  );

  app.post(
    '/cinemas/:cinemaId/purchase-seat',
    {
      schema: {
        tags: ['Seats'],
        summary: 'Purchase a specific seat in a cinema',
        params: zodToJsonSchema(purchaseSeatParamsSchema),
        body: zodToJsonSchema(purchaseSeatBodySchema),
        response: {
          200: zodToJsonSchema(seatResponseSchema),
        },
      },
    },
    purchaseSeatHandler
  );

  app.post(
    '/cinemas/:cinemaId/purchase-two-consecutive-seats',
    {
      schema: {
        tags: ['Seats'],
        summary: 'Purchase the first two free consecutive seats in a cinema',
        params: zodToJsonSchema(purchaseSeatParamsSchema),
        response: {
          200: zodToJsonSchema(purchaseTwoSeatsResponseSchema),
        },
      },
    },
    purchaseTwoConsecutiveSeatsHandler
  );
};