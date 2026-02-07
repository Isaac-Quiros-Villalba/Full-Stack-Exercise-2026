import mongoose from 'mongoose';

/**
 * Connects to MongoDB. Call once at application startup.
 * Uses the default mongoose connection for the process.
 */
export async function connect(mongoUri: string): Promise<typeof mongoose> {
  const conn = await mongoose.connect(mongoUri);
  return conn;
}

/**
 * Disconnects from MongoDB. Useful for tests or graceful shutdown.
 */
export async function disconnect(): Promise<void> {
  await mongoose.disconnect();
}
