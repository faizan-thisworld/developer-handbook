import { connect, resolveUri } from './db.js';
import { ensureSchema } from './schema.js';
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
} from './shop.js';

const show = (title, value) => console.log(`\n== ${title}\n${JSON.stringify(value, null, 2)}`);

// A throwaway database per run: nothing existing can be touched or dropped by mistake.
const dbName = `hello_mongodb_${Date.now()}`;
const client = await connect();
const db = client.db(dbName);

try {
  console.log(`Connected to ${resolveUri().replace(/\/\/[^@/]*@/, '//***@')}; using database ${dbName}`);

  await ensureSchema(db);
  console.log('Schema ready: 4 collections, validators, and indexes created.');

  const customerId = await registerCustomer(db, { name: 'Ada Lovelace', email: 'ada@example.com' });
  try {
    await registerCustomer(db, { name: 'Duplicate', email: 'ADA@example.com' });
  } catch (error) {
    if (!(error instanceof DuplicateEmailError)) throw error;
    console.log(`Unique index enforced: ${error.message}`);
  }

  await addProducts(db, [
    { sku: 'PEN-01', name: 'Fountain pen', category: 'stationery', priceCents: 1200, stock: 10, tags: ['writing'] },
    { sku: 'INK-02', name: 'Ink bottle', category: 'stationery', priceCents: 650, stock: 5 },
    { sku: 'LMP-03', name: 'Desk lamp', category: 'furniture', priceCents: 4500, stock: 2 },
  ]);
  show('Stationery up to 1000 cents', await listProducts(db, { category: 'stationery', maxPriceCents: 1000 }));

  const stream = await watchOrderInserts(db);
  const order = await placeOrder(client, db, {
    customerId,
    items: [
      { sku: 'PEN-01', qty: 2 },
      { sku: 'LMP-03', qty: 1 },
    ],
  });
  show('Order placed in a transaction', order);

  const event = await stream.next();
  console.log(`\nChange stream saw an ${event.operationType} of order ${event.documentKey._id}.`);
  await stream.close();

  try {
    await placeOrder(client, db, {
      customerId,
      items: [
        { sku: 'PEN-01', qty: 1 },
        { sku: 'LMP-03', qty: 5 },
      ],
    });
  } catch (error) {
    if (!(error instanceof InsufficientStockError)) throw error;
    const pen = await db.collection('products').findOne({ sku: 'PEN-01' }, { projection: { _id: 0, stock: 1 } });
    console.log(`\nTransaction aborted (${error.message}); the pen stock is still ${pen.stock}.`);
  }

  const shipped = await markShipped(db, order._id);
  console.log(`\nOrder status is now ${shipped.status}; a second markShipped returns`, await markShipped(db, order._id));

  show('Orders joined with the customer', await ordersWithCustomer(db, customerId));
  show('Sales by category', await salesByCategory(db));
  show('Plan for orders by customer', await explainOrdersByCustomer(db, customerId));
} finally {
  await db.dropDatabase();
  await client.close();
  console.log(`\nDropped database ${dbName} and closed the connection.`);
}
