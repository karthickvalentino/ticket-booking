import { z } from 'zod';

export const createCinemaBodySchema = z.object({
  name: z.string().min(1, "Cinema name cannot be empty"),
  seats: z.number().int().positive("Number of seats must be a positive integer"),
});

export const createCinemaResponseSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  seats: z.array(z.object({
    id: z.string().uuid(),
    seatNumber: z.number().int(),
    isBooked: z.boolean(),
  })),
});

export const purchaseSeatBodySchema = z.object({
  seatNumber: z.number().int().positive("Seat number must be a positive integer"),
});

export const purchaseSeatParamsSchema = z.object({
  cinemaId: z.string().uuid(),
});

export const seatResponseSchema = z.object({
  id: z.string().uuid(),
  seatNumber: z.number().int(),
  isBooked: z.boolean(),
  cinemaId: z.string().uuid(),
});

export const purchaseTwoSeatsResponseSchema = z.array(seatResponseSchema);

export type CreateCinemaBody = z.infer<typeof createCinemaBodySchema>;
export type PurchaseSeatBody = z.infer<typeof purchaseSeatBodySchema>;
export type PurchaseSeatParams = z.infer<typeof purchaseSeatParamsSchema>;
