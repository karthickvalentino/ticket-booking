FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
# Copy the Prisma schema and generate the Prisma Client
COPY prisma ./prisma/
RUN npx prisma generate

COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
