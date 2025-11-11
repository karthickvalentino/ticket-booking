import amqp from 'amqplib';
import dotenv from 'dotenv';

dotenv.config();

let channel: amqp.Channel | undefined;

export const connectRabbitMQ = async () => {
  try {
    const connection = await amqp.connect(process.env.RABBITMQ_URL || 'amqp://localhost:5672');
    channel = await connection.createChannel();
    await channel.assertQueue('seat_purchase_queue', { durable: true });
    console.log('RabbitMQ connected!');
  } catch (error) {
    console.error('RabbitMQ Connection Error', error);
    process.exit(1);
  }
};

export const getRabbitMQChannel = () => {
  if (!channel) {
    throw new Error('RabbitMQ channel not established');
  }
  return channel;
};
