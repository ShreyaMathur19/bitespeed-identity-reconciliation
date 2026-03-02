# Bitespeed Identity Reconciliation

## Tech Stack
- Node.js
- TypeScript
- Express
- Prisma ORM
- PostgreSQL

## Setup Instructions

1. Install dependencies
   npm install

2. Setup environment
   Update DATABASE_URL in .env

3. Run migrations
   npx prisma migrate dev --name init

4. Start server
   npm run dev

## Endpoint

POST /identify

Body:
{
  "email": "string",
  "phoneNumber": "string"
}

Response:
{
  "contact": {
    "primaryContactId": number,
    "emails": string[],
    "phoneNumbers": string[],
    "secondaryContactIds": number[]
  }
}
