// Initiates a single-node replica set on a freshly started mongod that was launched
// with --replSet rs0. It needs no mongosh. Safe to run again: it exits quietly if
// the replica set already exists.
import { MongoClient } from 'mongodb';

const host = process.env.MONGO_HOST ?? 'localhost:27017';
const client = new MongoClient(`mongodb://${host}/?directConnection=true`, {
  serverSelectionTimeoutMS: 5000,
});

try {
  await client.connect();
  const admin = client.db('admin');
  try {
    await admin.command({
      replSetInitiate: { _id: 'rs0', members: [{ _id: 0, host }] },
    });
    console.log('Replica set rs0 initiated.');
  } catch (error) {
    if (error.codeName === 'AlreadyInitialized') {
      console.log('Replica set rs0 is already initiated.');
    } else {
      throw error;
    }
  }
  for (let attempt = 0; attempt < 30; attempt += 1) {
    const { ismaster, isWritablePrimary } = await admin.command({ hello: 1 });
    if (isWritablePrimary ?? ismaster) {
      console.log('The node is primary and ready.');
      break;
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
} finally {
  await client.close();
}
