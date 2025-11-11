import { FastifyInstance } from 'fastify';
import { createCinemaHandler, purchaseSeatHandler, purchaseTwoConsecutiveSeatsHandler } from './controller';
import { createCinemaBodySchema, createCinemaResponseSchema, purchaseSeatBodySchema, purchaseSeatParamsSchema, seatResponseSchema, purchaseTwoSeatsResponseSchema } from './schemas';
import { FromSchema } from 'zod-to-json-schema';

export const registerRoutes = (app: FastifyInstance) => {
  app.post<{ Body: FromSchema<typeof createCinemaBodySchema> }>(
    '/cinemas',
    {
      schema: {
        tags: ['Cinema'],
        summary: 'Create a new cinema',
        body: createCinemaBodySchema,
        response: {
          201: createCinemaResponseSchema,
        },
      },
    },
    createCinemaHandler
  );

  app.post<{ Params: FromSchema<typeof purchaseSeatParamsSchema>, Body: FromSchema<typeof purchaseSeatBodySchema> }>(
    '/cinemas/:cinemaId/purchase-seat',
    {
      schema: {
        tags: ['Seats'],
        summary: 'Purchase a specific seat in a cinema',
        params: purchaseSeatParamsSchema,
        body: purchaseSeatBodySchema,
        response: {
          200: seatResponseSchema,
        },
      },
    },
    purchaseSeatHandler
  );

  app.post<{ Params: FromSchema<typeof purchaseSeatParamsSchema> }>(
    '/cinemas/:cinemaId/purchase-two-consecutive-seats',
    {
      schema: {
        tags: ['Seats'],
        summary: 'Purchase the first two free consecutive seats in a cinema',
        params: purchaseSeatParamsSchema,
        response: {
          200: purchaseTwoSeatsResponseSchema,
        },
      },
    },
    purchaseTwoConsecutiveSeatsHandler
  );
};