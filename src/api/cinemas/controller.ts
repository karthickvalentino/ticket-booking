import { FastifyReply, FastifyRequest } from 'fastify';
import { CreateCinemaBody, PurchaseSeatBody, PurchaseSeatParams } from './schemas';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/library';
import redisClient from '../../cache/redis';
import { getRabbitMQChannel } from '../../messaging/rabbitmq';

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

    // Cache seat availability
    for (const seat of cinema.seats) {
      await redisClient.set(`cinema:${cinema.id}:seat:${seat.seatNumber}`, 'available');
    }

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
    const seatStatus = await redisClient.get(`cinema:${cinemaId}:seat:${seatNumber}`);

    if (seatStatus === 'booked') {
      return reply.code(409).send({ message: 'Seat already purchased' });
    }
    
    if (seatStatus === 'pending') {
      return reply.code(409).send({ message: 'Seat purchase is pending' });
    }

    await redisClient.set(`cinema:${cinemaId}:seat:${seatNumber}`, 'pending');

    const channel = getRabbitMQChannel();
    channel.sendToQueue('seat_purchase_queue', Buffer.from(JSON.stringify({ cinemaId, seatNumber, isTwoConsecutive: false })));

    return reply.code(202).send({ message: 'Seat purchase request received and is being processed' });
  } catch (error) {
    request.log.error(error);
    return reply.code(500).send({ message: 'Failed to purchase seat' });
  }
};

export const purchaseTwoConsecutiveSeatsHandler = async (request: FastifyRequest<{ Params: PurchaseSeatParams }>, reply: FastifyReply) => {
  const { cinemaId } = request.params;

  try {
    const seats = await request.prisma.seat.findMany({
      where: {
        cinemaId,
        isBooked: false,
      },
      orderBy: {
        seatNumber: 'asc',
      },
    });

    for (let i = 0; i < seats.length - 1; i++) {
      const seat1 = seats[i];
      const seat2 = seats[i + 1];

      if (seat2.seatNumber === seat1.seatNumber + 1) {
        const seat1Status = await redisClient.get(`cinema:${cinemaId}:seat:${seat1.seatNumber}`);
        const seat2Status = await redisClient.get(`cinema:${cinemaId}:seat:${seat2.seatNumber}`);

        if (seat1Status !== 'available' || seat2Status !== 'available') {
          continue;
        }

        await redisClient.set(`cinema:${cinemaId}:seat:${seat1.seatNumber}`, 'pending');
        await redisClient.set(`cinema:${cinemaId}:seat:${seat2.seatNumber}`, 'pending');

        const channel = getRabbitMQChannel();
        channel.sendToQueue('seat_purchase_queue', Buffer.from(JSON.stringify({ cinemaId, seatNumber: seat1.seatNumber, isTwoConsecutive: true })));

        return reply.code(202).send({ message: 'Two consecutive seats purchase request received and is being processed' });
      }
    }

    return reply.code(404).send({ message: 'No two consecutive seats available' });
  } catch (error) {
    request.log.error(error);
    return reply.code(500).send({ message: 'Failed to purchase two consecutive seats' });
  }
};
