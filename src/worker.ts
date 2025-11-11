import { PrismaClient } from '@prisma/client';
import { connectRabbitMQ, getRabbitMQChannel } from './messaging/rabbitmq';
import redisClient, { connectRedis } from './cache/redis';

const prisma = new PrismaClient();

const processSeatPurchase = async () => {
  await connectRedis();
  await connectRabbitMQ();
  const channel = getRabbitMQChannel();

  channel.consume('seat_purchase_queue', async (msg) => {
    if (msg) {
      const { cinemaId, seatNumber, isTwoConsecutive } = JSON.parse(msg.content.toString());
      console.log(`Processing purchase for cinemaId: ${cinemaId}, seatNumber: ${seatNumber}, isTwoConsecutive: ${isTwoConsecutive}`);

      try {
        if (isTwoConsecutive) {
          // Handle two consecutive seats purchase
          await prisma.$transaction(async (tx) => {
            const seat1 = await tx.seat.findUnique({
              where: {
                cinemaId_seatNumber: {
                  cinemaId,
                  seatNumber,
                },
              },
            });

            const seat2 = await tx.seat.findUnique({
              where: {
                cinemaId_seatNumber: {
                  cinemaId,
                  seatNumber: seatNumber + 1,
                },
              },
            });

            if (!seat1 || !seat2 || seat1.isBooked || seat2.isBooked) {
              await redisClient.set(`cinema:${cinemaId}:seat:${seatNumber}`, 'available');
              await redisClient.set(`cinema:${cinemaId}:seat:${seatNumber + 1}`, 'available');
              throw new Error('Seats not available or already booked');
            }

            await tx.seat.update({
              where: {
                id: seat1.id,
              },
              data: {
                isBooked: true,
              },
            });
            await tx.seat.update({
              where: {
                id: seat2.id,
              },
              data: {
                isBooked: true,
              },
            });

            // Update cache for these seats
            await redisClient.set(`cinema:${cinemaId}:seat:${seatNumber}`, 'booked');
            await redisClient.set(`cinema:${cinemaId}:seat:${seatNumber + 1}`, 'booked');
          });
        } else {
          // Handle single seat purchase
          const seat = await prisma.seat.findUnique({
            where: {
              cinemaId_seatNumber: {
                cinemaId,
                seatNumber,
              },
            },
          });

          if (!seat || seat.isBooked) {
            await redisClient.set(`cinema:${cinemaId}:seat:${seatNumber}`, 'available');
            throw new Error('Seat not available or already booked');
          }

          await prisma.seat.update({
            where: {
              id: seat.id,
            },
            data: {
              isBooked: true,
            },
          });

          // Update cache for this seat
          await redisClient.set(`cinema:${cinemaId}:seat:${seatNumber}`, 'booked');
        }
        channel.ack(msg);
      } catch (error) {
        console.error('Error processing seat purchase:', error);
        channel.nack(msg, false, true); // Requeue the message
      }
    }
  }, { noAck: false });

  console.log('Worker started, waiting for messages...');
};

processSeatPurchase();
