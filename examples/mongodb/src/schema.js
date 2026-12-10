// Collections, validators, and indexes. ensureSchema is idempotent: it may run at
// every deployment, which is the recommended way to manage indexes.

const DUPLICATE_KEY = 11000;
const NAMESPACE_EXISTS = 48;

const validators = {
  customers: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['name', 'email', 'createdAt'],
      properties: {
        name: { bsonType: 'string', minLength: 1 },
        email: { bsonType: 'string', pattern: '^[^@\\s]+@[^@\\s]+$' },
        createdAt: { bsonType: 'date' },
      },
    },
  },
  products: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['sku', 'name', 'category', 'priceCents', 'stock'],
      properties: {
        sku: { bsonType: 'string' },
        name: { bsonType: 'string' },
        category: { bsonType: 'string' },
        priceCents: { bsonType: 'int', minimum: 0 },
        stock: { bsonType: 'int', minimum: 0 },
        tags: { bsonType: 'array', items: { bsonType: 'string' } },
      },
    },
  },
  orders: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['customerId', 'items', 'totalCents', 'status', 'createdAt'],
      properties: {
        customerId: { bsonType: 'objectId' },
        items: {
          bsonType: 'array',
          minItems: 1,
          items: {
            bsonType: 'object',
            required: ['sku', 'qty', 'unitPriceCents'],
            properties: {
              sku: { bsonType: 'string' },
              qty: { bsonType: 'int', minimum: 1 },
              unitPriceCents: { bsonType: 'int', minimum: 0 },
            },
          },
        },
        totalCents: { bsonType: 'int', minimum: 0 },
        status: { enum: ['pending', 'shipped', 'cancelled'] },
        createdAt: { bsonType: 'date' },
      },
    },
  },
};

async function ensureCollection(db, name, options = {}) {
  try {
    await db.createCollection(name, options);
  } catch (error) {
    if (error.code !== NAMESPACE_EXISTS) throw error;
    if (options.validator) {
      await db.command({
        collMod: name,
        validator: options.validator,
        validationLevel: 'strict',
        validationAction: 'error',
      });
    }
  }
}

export async function ensureSchema(db) {
  for (const [name, validator] of Object.entries(validators)) {
    await ensureCollection(db, name, {
      validator,
      validationLevel: 'strict',
      validationAction: 'error',
    });
  }
  // Carts are disposable: a TTL index removes each document after its expiresAt date.
  await ensureCollection(db, 'carts');

  await db.collection('customers').createIndex({ email: 1 }, { unique: true });
  await db.collection('products').createIndex({ sku: 1 }, { unique: true });
  await db.collection('products').createIndex({ category: 1, priceCents: 1 });
  await db.collection('orders').createIndex({ customerId: 1, createdAt: -1 });
  await db.collection('carts').createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
}

export function isDuplicateKey(error) {
  return error?.code === DUPLICATE_KEY;
}

export const DOCUMENT_VALIDATION_FAILED = 121;
