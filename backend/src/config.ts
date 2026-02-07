export const config = {
  port: process.env.PORT ? Number(process.env.PORT) : 3000,
  mongoUri: process.env.MONGO_URI || 'mongodb://localhost:27017/claims-db',
};
