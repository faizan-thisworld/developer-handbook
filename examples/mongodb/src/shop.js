import { isDuplicateKey } from './schema.js';

export class DuplicateEmailError extends Error {}
export class InsufficientStockError extends Error {
  constructor(sku) {
    super(`Insufficient stock for ${sku}.`);
    this.sku = sku;
  }
}

export async function registerCustomer(db, { name, email }) {
  try {
    const { insertedId } = await db
      .collection('customers')
      .insertOne({ name, email: email.toLowerCase(), createdAt: new Date() });
    return insertedId;
  } catch (error) {
    if (isDuplicateKey(error)) throw new DuplicateEmailError(`Email already registered: ${email}`);
    throw error;
  }
}

export async function addProducts(db, products) {
  const documents = products.map((p) => ({
    sku: p.sku,
    name: p.name,
    category: p.category,
    priceCents: p.priceCents,
    stock: p.stock,
    tags: p.tags ?? [],
  }));
  const result = await db.collection('products').insertMany(documents);
  return result.insertedCount;
}

// Atomic order placement. Each product is decremented only if enough stock remains
// (the condition and the change are one atomic operation on one document). The
// transaction makes the whole set of decrements plus the order document all-or-nothing.
export async function placeOrder(client, db, { customerId, items }) {
  const products = db.collection('products');
  const orders = db.collection('orders');

  return client.withSession((session) =>
    session.withTransaction(
      async () => {
        const lines = [];
        for (const { sku, qty } of items) {
          const product = await products.findOneAndUpdate(
            { sku, stock: { $gte: qty } },
            { $inc: { stock: -qty } },
            { session, returnDocument: 'after' },
          );
          if (!product) throw new InsufficientStockError(sku);
          lines.push({ sku, qty: qty, unitPriceCents: product.priceCents });
        }
        const totalCents = lines.reduce((sum, l) => sum + l.qty * l.unitPriceCents, 0);
        const order = {
          customerId,
          items: lines,
          totalCents: totalCents,
          status: 'pending',
          createdAt: new Date(),
        };
        const { insertedId } = await orders.insertOne(order, { session });
        return { _id: insertedId, totalCents };
      },
      { readConcern: { level: 'snapshot' }, writeConcern: { w: 'majority' } },
    ),
  );
}

// Update operators change fields in place; the filter makes the transition idempotent.
export async function markShipped(db, orderId) {
  return db.collection('orders').findOneAndUpdate(
    { _id: orderId, status: 'pending' },
    { $set: { status: 'shipped' }, $currentDate: { shippedAt: true } },
    { returnDocument: 'after' },
  );
}

export async function listProducts(db, { category, maxPriceCents } = {}) {
  const filter = {};
  if (category) filter.category = category;
  if (maxPriceCents !== undefined) filter.priceCents = { $lte: maxPriceCents };
  return db
    .collection('products')
    .find(filter, { projection: { _id: 0, sku: 1, name: 1, priceCents: 1, stock: 1 } })
    .sort({ priceCents: 1 })
    .toArray();
}

// Reference lookup: orders reference customers by _id; $lookup joins them at read time.
export async function ordersWithCustomer(db, customerId) {
  return db
    .collection('orders')
    .aggregate([
      { $match: { customerId } },
      { $sort: { createdAt: -1 } },
      { $lookup: { from: 'customers', localField: 'customerId', foreignField: '_id', as: 'customer' } },
      { $unwind: '$customer' },
      { $project: { _id: 1, status: 1, totalCents: 1, 'customer.name': 1, 'customer.email': 1 } },
    ])
    .toArray();
}

// Revenue and units per product category, excluding cancelled orders.
export async function salesByCategory(db) {
  return db
    .collection('orders')
    .aggregate([
      { $match: { status: { $ne: 'cancelled' } } },
      { $unwind: '$items' },
      { $lookup: { from: 'products', localField: 'items.sku', foreignField: 'sku', as: 'product' } },
      { $unwind: '$product' },
      {
        $group: {
          _id: '$product.category',
          units: { $sum: '$items.qty' },
          revenueCents: { $sum: { $multiply: ['$items.qty', '$items.unitPriceCents'] } },
        },
      },
      { $sort: { revenueCents: -1 } },
      { $project: { _id: 0, category: '$_id', units: 1, revenueCents: 1 } },
    ])
    .toArray();
}

// Returns the names of the plan stages and the examination counts of a query.
export async function explainOrdersByCustomer(db, customerId) {
  const explain = await db
    .collection('orders')
    .find({ customerId })
    .sort({ createdAt: -1 })
    .explain('executionStats');
  const stages = [...JSON.stringify(explain.queryPlanner.winningPlan).matchAll(/"stage":"([A-Z_]+)"/g)].map(
    (m) => m[1],
  );
  const { nReturned, totalKeysExamined, totalDocsExamined } = explain.executionStats;
  return { stages: [...new Set(stages)], nReturned, totalKeysExamined, totalDocsExamined };
}

// Change streams require a replica set. The first tryNext() establishes the cursor so
// that events produced afterwards cannot be missed.
export async function watchOrderInserts(db) {
  const stream = db.collection('orders').watch([{ $match: { operationType: 'insert' } }]);
  await stream.tryNext();
  return stream;
}
