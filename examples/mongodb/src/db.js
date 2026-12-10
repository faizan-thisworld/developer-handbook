import { MongoClient } from 'mongodb';

// A single-node replica set reached with directConnection works on a laptop and
// supports transactions and change streams, which a standalone server does not.
export const DEFAULT_URI = 'mongodb://localhost:27017/?directConnection=true';

export function resolveUri() {
  return process.env.MONGODB_URI ?? DEFAULT_URI;
}

// One MongoClient per process: it owns the connection pool and is safe to share.
export async function connect(uri = resolveUri()) {
  const client = new MongoClient(uri, {
    appName: 'hello-mongodb',
    serverSelectionTimeoutMS: 5000,
  });
  await client.connect();
  return client;
}
