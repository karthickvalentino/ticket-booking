import { FastifyReply, FastifyRequest } from 'fastify';
import { CreateCinemaBody, PurchaseSeatBody, PurchaseSeatParams } from './schemas';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/library';

export const createCinemaHandler = async (request: FastifyRequest<{ Body: CreateCinemaBody }>, reply: FastifyReply) => {
  const { name, seats } = request.body;
  try {
    const cinema = await request.prisma.cinema.create({
      data: {
        name,
        seats: {
          createMany: {
            data: Array.from({ length: seats }, (_, i) => ({ seatNumber: i + 1 })),
          },
        },
      },
      include: {
        seats: true,
      },
    });
    return reply.code(201).send(cinema);
  } catch (error) {
    if (error instanceof PrismaClientKnownRequestError && error.code === 'P2002') {
      return reply.code(409).send({ message: 'Cinema with this name already exists' });
    }
    request.log.error(error);
    return reply.code(500).send({ message: 'Failed to create cinema' });
  }
};

export const purchaseSeatHandler = async (request: FastifyRequest<{ Params: PurchaseSeatParams; Body: PurchaseSeatBody }>, reply: FastifyReply) => {
  const { cinemaId } = request.params;
  const { seatNumber } = request.body;

  try {
    const seat = await request.prisma.seat.findUnique({
      where: {
        cinemaId_seatNumber: {
          cinemaId,
          seatNumber,
        },
      },
    });

    if (!seat) {
      return reply.code(404).send({ message: 'Seat not found' });
    }

    if (seat.isBooked) {
      return reply.code(409).send({ message: 'Seat already purchased' });
    }

    const updatedSeat = await request.prisma.seat.update({
      where: {
        id: seat.id,
      },
      data: {
        isBooked: true,
      },
    });

    return reply.code(200).send(updatedSeat);
  } catch (error) {
    request.log.error(error);
    return reply.code(500).send({ message: 'Failed to purchase seat' });
  }
};

export const purchaseTwoConsecutiveSeatsHandler = async (request: FastifyRequest<{ Params: PurchaseSeatParams }>, reply: FastifyReply) => {
  const { cinemaId } = request.params;

  try {
    const seats = await request.prisma.$transaction(async (prisma) => {
      const availableSeats = await prisma.seat.findMany({
        where: {
          cinemaId,
          isBooked: false,
        },
        orderBy: {
          seatNumber: 'asc',
        },
      });

      for (let i = 0; i < availableSeats.length - 1; i++) {
        const seat1 = availableSeats[i];
        const seat2 = availableSeats[i + 1];

        if (seat2.seatNumber === seat1.seatNumber + 1) {
          // Found two consecutive seats
          await prisma.seat.update({
            where: {
              id: seat1.id,
            },
            data: {
              isBooked: true,
            },
          });
          await prisma.seat.update({
            where: {
              id: seat2.id,
            },
            data: {
              isBooked: true,
            },
          });
          return [seat1, seat2];
        }
      }
      throw new Error('No two consecutive seats available');
    });
    return reply.code(200).send(seats);
  } catch (error: any) {
    if (error.message === 'No two consecutive seats available') {
      return reply.code(404).send({ message: error.message });
    }
    request.log.error(error);
    return reply.code(500).send({ message: 'Failed to purchase two consecutive seats' });
  }
};
