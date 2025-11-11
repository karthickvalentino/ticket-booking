# Cinema Ticket Booking Platform (Fastify + TypeScript + PostgreSQL)

A scalable **Cinema Ticket Purchasing API** built with **Node.js**, **TypeScript**, **Fastify**, and **PostgreSQL**.  
It allows users to:

1. Create a cinema with configurable number of seats.  
2. Purchase a specific seat by seat number.  
3. Purchase the first two **consecutive** available seats.  

The implementation ensures **concurrency safety** (no double-booking) and can scale horizontally across multiple servers using **Redis** and **RabbitMQ**.

---

## Features

- Fastify for high-performance API
- PostgreSQL + Prisma ORM
- Type-safe validation with **Zod**
- **Redis** for caching seat states
- **RabbitMQ** for distributed concurrency handling
- Unit testing with Jest / Chai / Sinon
- Linting & formatting with ESLint + Prettier
- Swagger documentation (Fastify Swagger)
- Docker & Docker-Compose support for full local setup

---

## Tech Stack

| Layer | Technology |
|-------|-------------|
| **Runtime** | Node.js (TypeScript) |
| **Framework** | Fastify |
| **Database** | PostgreSQL |
| **ORM** | Prisma |
| **Cache** | Redis |
| **Messaging** | RabbitMQ |
| **Validation** | Zod |
| **Documentation** | Swagger |
| **Testing** | Jest / Chai / Sinon |
| **Code Quality** | ESLint + Prettier |
| **Deployment** | Docker, Docker-Compose |

---

## Folder Structure

ticket-booking/
├── src/
│ ├── api/
│ │ └── cinemas/
│ │ ├── controller.ts
│ │ ├── routes.ts
│ │ └── schemas.ts
│ ├── cache/
│ │ └── redis.ts
│ ├── config/
│ │ └── swagger.ts
│ ├── messaging/
│ │ └── rabbitmq.ts
│ ├── app.ts # Fastify app entrypoint
│ ├── worker.ts # Background worker for distributed tasks
│ └── utils/
│ └── errorHandler.ts
│
├── prisma/
│ ├── schema.prisma # DB schema
│ └── seed.ts # Initial seeding script
│
├── docker-compose.yml
├── Dockerfile
├── package.json
└── README.md


---

## Setup Instructions

### Clone the repo

```bash
git clone https://github.com/yourusername/ticket-booking.git
cd ticket-booking
```

### Running with Docker
To start all services (app, db, redis, rabbitmq):

```bash
npm run docker:up
```

```bash
npm run docker:down

To purge everything (containers, volumes, and images):
npm run docker:purge

Run database migrations:

npm run migrate:dev
```

***Visit the API at:***
http://localhost:3000

### Database Migration Commands
Command	Description
```bash
npm run migrate:create	Create a new migration
npm run migrate:dev	Run all migrations in dev
npm run migrate:deploy	Apply migrations in production
npm run db:seed	Run seeding script
```

## API Endpoints
### Create a Cinema
POST /cinemas

*Request Body*
```bash
{
  "name": "PVR Inox",
  "seats": 10
}
```
*Response*

```bash
{
  "id": "c3b1ad79-1e00-4e17-bf92-3af5a1bb8a92",
  "name": "PVR Inox",
  "seats": [
    { "id": "uuid", "seatNumber": 1, "isBooked": false },
    { "id": "uuid", "seatNumber": 2, "isBooked": false }
  ]
}
```
cURL
```bash
curl -X POST http://localhost:3000/cinemas \
  -H "Content-Type: application/json" \
  -d '{"name":"PVR Inox","seats":10}'
```

### Purchase a Specific Seat
POST /cinemas/:cinemaId/purchase-seat

Request Params
cinemaId – UUID of the cinema

Request Body
```bash
{
  "seatNumber": 4
}
```
Response
```bash
{
  "message": "Seat purchase request received and is being processed"
}
```
Error
```bash
{
  "message": "Seat 4 is already purchased"
}
```
cURL
```bash
curl -X POST http://localhost:3000/cinemas/<cinemaId>/purchase-seat \
  -H "Content-Type: application/json" \
  -d '{"seatNumber":4}'
```

### Purchase Two Consecutive Seats
POST /cinemas/:cinemaId/purchase-two-consecutive-seats

Response
```bash
[
  { "id": "uuid", "seatNumber": 5, "isBooked": true, "cinemaId": "uuid" },
  { "id": "uuid", "seatNumber": 6, "isBooked": true, "cinemaId": "uuid" }
]
```
Error
```bash
{
  "message": "No two consecutive seats are available."
}
```
cURL
```bash
curl -X POST http://localhost:3000/cinemas/<cinemaId>/purchase-two-consecutive-seats
```

## Developer Utilities
Command	Description
```bash
npm run lint	Lint TypeScript code
npm run prettier	Auto-format code
npm run test	Run all Jest tests
npm run worker	Run distributed worker (RabbitMQ consumer)
```

## Concurrency & Scaling
1. Seat purchases are atomic using database transactions and/or Redis locks.

2. RabbitMQ is used to handle purchase messages across multiple worker nodes.

3. This ensures that two users cannot book the same seat simultaneously — even under high load or distributed setups.

## Assumptions & Design Decisions
1. Seats are created automatically as sequential numbers (1..N) per cinema.

2. Each seat belongs to exactly one cinema.

3. Once a seat is booked, it cannot be reverted (no cancellation API in v1).

4. Redis caches seat states to minimize DB reads under heavy traffic.

5. RabbitMQ handles distributed concurrency across multiple servers.

## Testing
Run unit tests:

TODO

## API Documentation
Swagger UI (if enabled):

```bash
http://localhost:3000/documentation
```

## License
MIT License © 2025 — Cinema Ticket Booking API

## Author
Karthick Nagraj