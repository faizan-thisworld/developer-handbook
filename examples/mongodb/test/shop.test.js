import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import { connect, resolveUri } from '../src/db.js';
import { DOCUMENT_VALIDATION_FAILED, ensureSchema } from '../src/schema.js';
import {
  addProducts,
  DuplicateEmailError,
  explainOrdersByCustomer,
  InsufficientStockError,
  listProducts,
  markShipped,
  ordersWithCustomer,
  placeOrder,
  registerCustomer,
  salesByCategory,
  watchOrderInserts,
} from '../src/shop.js';

// The tests need a replica set (transactions and change streams). They fail with an
// explicit message, instead of skipping silently, when no server is reachable.
describe('shop on MongoDB', () => {
  let client;
  let db;
  let customerId;

  before(async () => {
    try {
      client = await connect();
    } catch (error) {
      throw new Error(
        `No MongoDB replica set reachable at ${resolveUri()}. See README.md for how to start one. (${error.message})`,
      );
    }
    db = client.db(`hello_mongodb_test_${process.pid}_${Date.now()}`);
    await ensureSchema(db);
  });

  after(async () => {
    if (db) await db.dropDatabase();
    if (client) await client.close();
  });

  beforeEach(async () => {
    await Promise.all(['customers', 'products', 'orders'].map((name) => db.collection(name).deleteMany({})));
    customerId = await registerCustomer(db, { name: 'Test Customer', email: 'test@example.com' });
    await addProducts(db, [
      { sku: 'A', name: 'Item A', category: 'cat1', priceCents: 100, stock: 5 },
      { sku: 'B', name: 'Item B', category: 'cat2', priceCents: 250, stock: 1 },
    ]);
  });

  it('ensureSchema can run twice without error', async () => {
    await ensureSchema(db);
    const names = (await db.listCollections().toArray()).map((c) => c.name).sort();
    assert.deepEqual(names, ['carts', 'customers', 'orders', 'products']);
  });

  it('enforces unique e-mail addresses case-insensitively through normalization', async () => {
    await assert.rejects(registerCustomer(db, { name: 'Other', email: 'TEST@example.com' }), DuplicateEmailError);
  });

  it('rejects documents that violate the schema validator', async () => {
    await assert.rejects(
      db.collection('products').insertOne({ sku: 'X', name: 'Bad', category: 'c', priceCents: 10, stock: -1 }),
      (error) => error.code === DOCUMENT_VALIDATION_FAILED,
    );
  });

  it('creates a TTL index on carts', async () => {
    const indexes = await db.collection('carts').indexes();
    const ttl = indexes.find((i) => i.key.expiresAt === 1);
    assert.equal(ttl.expireAfterSeconds, 0);
  });

  it('filters and sorts products', async () => {
    const result = await listProducts(db, { maxPriceCents: 200 });
    assert.deepEqual(result.map((p) => p.sku), ['A']);
  });

  it('places an order: decrements stock and stores the total', async () => {
    const order = await placeOrder(client, db, { customerId, items: [{ sku: 'A', qty: 3 }] });
    assert.equal(order.totalCents, 300);
    const a = await db.collection('products').findOne({ sku: 'A' });
    assert.equal(a.stock, 2);
    assert.equal(await db.collection('orders').countDocuments(), 1);
  });

  it('aborts the whole transaction when one line lacks stock', async () => {
    await assert.rejects(
      placeOrder(client, db, {
        customerId,
        items: [
          { sku: 'A', qty: 2 },
          { sku: 'B', qty: 2 },
        ],
      }),
      InsufficientStockError,
    );
    const a = await db.collection('products').findOne({ sku: 'A' });
    assert.equal(a.stock, 5, 'the decrement of A must have been rolled back');
    assert.equal(await db.collection('orders').countDocuments(), 0);
  });

  it('does not oversell under concurrent orders', async () => {
    const attempts = Array.from({ length: 5 }, () =>
      placeOrder(client, db, { customerId, items: [{ sku: 'B', qty: 1 }] }).then(
        () => 'ok',
        (error) => error.constructor.name,
      ),
    );
    const outcomes = await Promise.all(attempts);
    assert.equal(outcomes.filter((o) => o === 'ok').length, 1);
    const b = await db.collection('products').findOne({ sku: 'B' });
    assert.equal(b.stock, 0);
  });

  it('ships a pending order only once', async () => {
    const order = await placeOrder(client, db, { customerId, items: [{ sku: 'A', qty: 1 }] });
    const first = await markShipped(db, order._id);
    assert.equal(first.status, 'shipped');
    assert.ok(first.shippedAt instanceof Date);
    assert.equal(await markShipped(db, order._id), null);
  });

  it('joins orders with customers and aggregates sales by category', async () => {
    await placeOrder(client, db, {
      customerId,
      items: [
        { sku: 'A', qty: 2 },
        { sku: 'B', qty: 1 },
      ],
    });
    const joined = await ordersWithCustomer(db, customerId);
    assert.equal(joined[0].customer.name, 'Test Customer');
    const sales = await salesByCategory(db);
    assert.deepEqual(sales, [
      { units: 1, revenueCents: 250, category: 'cat2' },
      { units: 2, revenueCents: 200, category: 'cat1' },
    ]);
  });

  it('serves orders by customer from an index', async () => {
    await placeOrder(client, db, { customerId, items: [{ sku: 'A', qty: 1 }] });
    const plan = await explainOrdersByCustomer(db, customerId);
    assert.ok(plan.stages.some((s) => s.includes('IXSCAN')), `stages: ${plan.stages}`);
    assert.ok(!plan.stages.includes('COLLSCAN'));
    assert.equal(plan.totalDocsExamined, plan.nReturned);
  });

  it('delivers an insert event through a change stream', async () => {
    const stream = await watchOrderInserts(db);
    try {
      const order = await placeOrder(client, db, { customerId, items: [{ sku: 'A', qty: 1 }] });
      const event = await stream.next();
      assert.equal(event.operationType, 'insert');
      assert.deepEqual(event.documentKey._id, order._id);
    } finally {
      await stream.close();
    }
  });
});
