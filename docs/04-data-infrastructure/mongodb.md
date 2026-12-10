---
title: "MongoDB"
slug: mongodb
track: 04-data-infrastructure
profile: tool
status: draft
versions:
  - "MongoDB Server 9.0 (9.0.9)"
  - "MongoDB Server 8.0 (8.0.38, previous major release, covered for differences)"
  - "MongoDB Node.js driver 7.10.0"
  - "MongoDB Shell (mongosh) 2.14.3"
last_verified: 2026-12-10
reading_time_minutes: 40
level: beginner-to-intermediate
tags: [mongodb, nosql, document-database, bson, aggregation, indexes, replication, sharding, transactions]
related:
  - slug: express
    relation: used-with
  - slug: node-js
    relation: used-with
---

# MongoDB

> [!NOTE]
> **Reading time:** about 40 minutes. **Prerequisites:** familiarity with JSON, basic programming (JavaScript is used for examples), and the idea of a database table. No prior MongoDB knowledge is assumed.

## Currency

| Component | Version covered | Official release information |
| --- | --- | --- |
| MongoDB Server | 9.0 (general availability 2026-09-28; patch 9.0.9 is listed for 2026-12-09, while the official release notes still showed 9.0.8 of 2026-11-10 as the latest published patch on the retrieval date) | [Release notes for 9.0](https://www.mongodb.com/docs/manual/release-notes/9.0/) |
| MongoDB Server | 8.0 (patch 8.0.38), the previous major release | [Release notes index](https://www.mongodb.com/docs/manual/release-notes/) |
| Node.js driver (`mongodb` on npm) | 7.10.0 (requires Node.js 20.19 or later); fully compatible with server 9.0 from version 7.6 | [Driver compatibility tables](https://www.mongodb.com/docs/drivers/compatibility/) |
| MongoDB Shell | 2.14.3 (the `mongosh` package on npm) | [MongoDB Shell documentation](https://www.mongodb.com/docs/mongodb-shell/) |

Last verified: 2026-12-10.

Each major release is supported for five years. The lifecycle dates reported by the endoflife.date tracker are: 7.0 until 2027-08-31, 8.0 until 2029-10-31, and 9.0 until 2031-10-31; version 6.0 reached its end of life on 2025-07-31. A release that has reached its end of life receives no fixes, including security fixes. New projects should select 9.0, or 8.0 where an existing platform has not yet been validated against 9.0.

Beginning with 9.0, MongoDB changed its release scheme: major releases are accompanied by one annual Feature Update release numbered `x.5` that is available to self-managed deployments, while other minor releases are delivered only to Atlas clusters that use automatic upgrades. For a self-managed deployment, the practical rule is to run the latest patch of a major release.

> [!WARNING]
> **Version note.** Several behaviors changed in 9.0. A single query operation is limited to 1 GB of memory or 20 percent of the memory available to the server process, whichever is greater; the number of concurrently open multi-document transactions is limited to 10,000 by default; all BSON received by the server is validated by default; time series collections are stored under a single namespace; and the server-side JavaScript operators `$function`, `$accumulator`, and `$where`, deprecated in 8.0, are no longer deprecated. A known issue at the verification date affects object-document mappers: at feature compatibility version 9.0, `listIndexes` reports an explicit simple collation, which causes the `syncIndexes()` method of Mongoose to drop and rebuild unchanged indexes. The official release notes recommend creating indexes with `createIndexes()` during deployment instead of calling `syncIndexes()` at application startup.

## Introduction

### Learning objectives

After reading this document, the reader will be able to:

1. Explain what a document database is, how MongoDB stores data, and which data shapes it suits.
2. Create, query, update, and delete documents with the query and update operators, and read documents with projections, sorting, and pagination.
3. Design a document schema by choosing between embedding and referencing, and enforce its rules with schema validation.
4. Create indexes that match a query, and verify their use with `explain`.
5. Express multi-stage data processing as an aggregation pipeline.
6. Select write concern, read concern, and transactions to obtain the consistency an operation requires.
7. Describe how replication and sharding provide availability and scale, and secure and operate a deployment.
8. Connect an application through the Node.js driver and handle the common errors.

### What MongoDB is

**MongoDB** is a general-purpose **document database**. A document database stores records as **documents**: self-describing structures made of named fields whose values may be numbers, text, dates, arrays, or nested documents. MongoDB serializes documents in **BSON** (Binary JSON), a binary format that extends JSON with additional types such as dates, 64-bit integers, decimals, and binary data. A group of related documents forms a **collection**, and a group of collections forms a **database**. The closest relational analogy is that a collection corresponds to a table and a document to a row, with the important difference that two documents in one collection may have different fields.

The following document describes a product. It contains a nested array and a nested document, which a relational model would normally place in additional tables:

```json
{
  "_id": { "$oid": "6b1a3b6966121b6f63627960" },
  "sku": "PEN-01",
  "name": "Fountain pen",
  "priceCents": 1200,
  "tags": ["writing", "gift"],
  "dimensions": { "lengthMm": 140, "weightG": 22 }
}
```

### Why it exists

Relational databases require every row of a table to have the same columns and spread an entity over several tables, which must be joined at read time. Many applications handle objects that are naturally nested and that vary in shape, such as product catalogs, content, and user profiles. MongoDB was designed so that data accessed together is stored together as one document, so that the stored shape resembles the objects of the application, so that the schema can evolve without a table-wide migration, and so that data can be distributed over many servers when one is no longer sufficient.

### Where it fits

MongoDB is an operational database: the primary store of an application that reads and writes individual records at low latency. It supports rich queries, secondary indexes, multi-document transactions, an aggregation framework for analysis, and change streams for reacting to data changes. It is distributed in three forms:

| Form | Description | Licence and cost model |
| --- | --- | --- |
| Community Edition | Self-managed server | Source available under the Server Side Public License (SSPL), which the Open Source Initiative does not recognize as an open source licence |
| Enterprise Advanced | Self-managed server with additional features, such as encryption at rest and extra authentication methods | Commercial subscription |
| Atlas | Managed service on cloud providers, including free and small shared tiers | Usage-based |

The official drivers are published under the Apache License 2.0. This document applies to all three forms unless it states otherwise.

### Installing and a first session

The server is installed from the [official installation guide](https://www.mongodb.com/docs/manual/installation/), and the shell is available separately as `mongosh`. A first session against a local server follows. Each command is explained in the sections below.

```javascript
// mongosh
use shop                                  // select (and lazily create) the database "shop"
db.products.insertOne({ sku: "PEN-01", name: "Fountain pen", priceCents: 1200, stock: 10 })
db.products.find({ priceCents: { $lte: 2000 } })
db.products.updateOne({ sku: "PEN-01" }, { $inc: { stock: -1 } })
db.products.countDocuments()
```

A database or collection is created when the first document is written to it, so no definition step precedes the first insert.

## Concept map

```mermaid
flowchart LR
  DOC["Document (BSON)"] --> COL["Collection"]
  COL --> DB["Database"]
  COL --> IDX["Indexes"]
  COL --> VAL["Schema validation"]
  DOC --> MOD["Data modeling: embed or reference"]
  COL --> CRUD["CRUD and operators"]
  COL --> AGG["Aggregation pipeline"]
  CRUD --> CC["Write and read concern, transactions"]
  DB --> RS["Replica set"]
  RS --> SH["Sharded cluster"]
  RS --> CS["Change streams"]
  DB --> SEC["Security and operations"]
  APP["Application and driver"] --> CRUD
  APP --> AGG
```

## Core concepts

### Documents and BSON

A **document** is an ordered set of field-and-value pairs. Every document in a collection has a unique `_id` field that serves as its primary key. When an inserted document lacks `_id`, the driver or server generates an **ObjectId**: a 12-byte value that consists of a 4-byte timestamp in seconds, a 5-byte random value, and a 3-byte counter. ObjectIds therefore sort approximately by creation time and can be generated by clients without coordination. The `_id` of a stored document cannot be changed.

Documentation and export tools often write BSON types in **Extended JSON**, in which a type that JSON lacks is wrapped in an object, such as `{ "$oid": "..." }` for an ObjectId and `{ "$date": "..." }` for a date. Application code works with native types instead.

| BSON type | Purpose | Note |
| --- | --- | --- |
| String | Text, stored as UTF-8 | Comparison is binary unless a collation is specified |
| Int32, Int64, Double | Numbers | The Node.js driver stores an integer within the 32-bit range as Int32 and any other number as Double; use `Long` for larger integers |
| Decimal128 | Exact decimal arithmetic | Appropriate for money; a binary floating-point value cannot represent 0.1 exactly |
| Boolean | `true` or `false` | |
| Date | Milliseconds since the Unix epoch, UTC | Store instants as Date, not as strings |
| ObjectId | 12-byte identifier | Default `_id` |
| Array | Ordered list of values | Each element may have a different type |
| Embedded document | A document as a field value | Queried with dot notation, for example `"dimensions.weightG"` |
| Binary, UUID | Raw bytes and identifiers | UUID is Binary subtype 4 |
| Null | Explicit absence | Distinct from a missing field |

Two limits shape design. A single document may not exceed 16 MiB, and documents may not be nested deeper than 100 levels. Both limits are far above the size of typical documents, and approaching either is a sign that the model should be changed.

### CRUD operations

**CRUD** names the four basic operations: create, read, update, and delete. All operate on one collection.

**Create.** `insertOne` stores one document and `insertMany` stores a list. By default `insertMany` is *ordered*: it stops at the first error. With `{ ordered: false }`, it attempts every document and reports all errors afterward.

**Read.** `find(filter, options)` returns a cursor over the documents that match a filter. A filter is itself a document. Several conditions in one filter document are combined with a logical AND.

```javascript
db.products.find(
  { category: "stationery", priceCents: { $lte: 2000 }, tags: "writing" },
  { projection: { _id: 0, sku: 1, name: 1, priceCents: 1 } }   // include only these fields
).sort({ priceCents: 1 }).limit(10)
```

The query operators used most often are listed below. A field that holds an array matches a scalar condition when any element satisfies it, so `tags: "writing"` matches a document whose `tags` array contains `"writing"`. To require that one array element satisfy several conditions at once, `$elemMatch` is used.

| Operator | Meaning | Example |
| --- | --- | --- |
| `$eq`, `$ne` | Equal, not equal | `{ status: { $ne: "cancelled" } }` |
| `$gt`, `$gte`, `$lt`, `$lte` | Comparison | `{ priceCents: { $gte: 100, $lt: 500 } }` |
| `$in`, `$nin` | Membership in a list | `{ category: { $in: ["a", "b"] } }` |
| `$and`, `$or`, `$nor`, `$not` | Logical combination | `{ $or: [{ stock: 0 }, { discontinued: true }] }` |
| `$exists`, `$type` | Field presence and type | `{ shippedAt: { $exists: false } }` |
| `$regex` | Pattern match | `{ name: { $regex: "^Fountain" } }` |
| `$elemMatch`, `$all`, `$size` | Array conditions | `{ items: { $elemMatch: { sku: "A", qty: { $gt: 1 } } } }` |
| `$expr` | Compare fields of the same document with aggregation expressions | `{ $expr: { $gt: ["$stock", "$reorderLevel"] } }` |

Pagination with `skip` becomes slower as the offset grows, because the server must walk past every skipped entry. For large result sets, **range pagination** is preferred: the client remembers the last sort key it received and queries for values beyond it, for example `{ createdAt: { $lt: lastSeen } }`, supported by an index on that field.

**Update.** `updateOne` and `updateMany` apply **update operators** to the matching documents, and `replaceOne` replaces a whole document. Update operators change fields in place and are applied atomically per document.

| Operator | Effect |
| --- | --- |
| `$set`, `$unset` | Set or remove fields |
| `$inc`, `$mul`, `$min`, `$max` | Arithmetic and bounded updates |
| `$push`, `$addToSet`, `$pull`, `$pop` | Add to or remove from arrays |
| `$currentDate`, `$rename`, `$setOnInsert` | Timestamps, renaming, and values applied only when an upsert inserts |

```javascript
db.orders.updateOne(
  { _id: orderId, status: "pending" },                  // the filter also states the allowed transition
  { $set: { status: "shipped" }, $currentDate: { shippedAt: true } }
)
```

With `{ upsert: true }`, an update inserts a document when none matches. The `findOneAndUpdate` method modifies one document and returns it in one atomic step, which makes it the basis of counters, queues, and reservations. An update may also be written as an aggregation pipeline, which allows a new value to be computed from the existing fields of the same document.

**Delete.** `deleteOne` and `deleteMany` remove the matching documents. Removing every document with `deleteMany({})` leaves the collection and its indexes in place, whereas `drop()` removes the collection.

Writes also return a result that must be inspected: `acknowledged`, `matchedCount`, and `modifiedCount` for updates, and `deletedCount` for deletes. A `matchedCount` of zero is not an error, and application code decides whether it signals a failure.

### Data modeling

A document database does not remove the need for design; it moves the central decision from normalization to **embedding versus referencing**. **Embedding** stores related data inside the parent document. **Referencing** stores the related data in another collection and keeps its identifier in the parent. The guiding rule is to design for the queries: data that is read together is embedded, and each document is shaped around the most frequent access patterns.

| Criterion | Prefer embedding | Prefer referencing |
| --- | --- | --- |
| Access | The parts are almost always read together | The parts are often read alone |
| Cardinality | One to few; the number is bounded | One to many or many to many; growth is unbounded |
| Lifecycle | The child has no meaning without the parent | The child is shared or has its own lifecycle |
| Updates | The child changes rarely or with the parent | The child changes often and independently |
| Atomicity | One write must change parent and child together | Consistency across documents is tolerable or uses a transaction |

The sample shop in the repository applies both choices. The line items of an order are embedded in the order document, because an order is always read whole, the list is short, and the items must not change when a product changes later. Each item copies the unit price at the time of purchase, a deliberate duplication that records history. The customer, in contrast, is referenced by `customerId`, because many orders share one customer and the customer record changes independently.

Several recurring patterns refine this choice:

- **Subset.** The document holds only the most recent or most important part of a large related set, for example the latest ten reviews of a product, while the full set lives in another collection.
- **Extended reference.** A reference is accompanied by a few frequently displayed fields of the target, for example the customer name in an order, to avoid a lookup at read time. The copied fields must tolerate becoming stale or must be updated together.
- **Bucket.** Many small, similar records, such as sensor readings, are grouped into one document per time window to reduce the number of documents and index entries. Time series collections implement this pattern internally.
- **Computed.** A value that is expensive to calculate, such as a total, is stored and updated when its inputs change.
- **Schema versioning.** Each document carries a `schemaVersion` field, so that application code can handle old and new shapes while data is migrated lazily.

Two anti-patterns recur in practice. An **unbounded array**, such as every event of a user stored in the user document, grows toward the 16 MiB limit and makes every update more costly. **Using references everywhere** and joining with `$lookup` at read time reproduces a relational design while forfeiting its optimizer and constraint enforcement.

### Schema validation

MongoDB does not require a schema, but it can enforce one. A **validator** is attached to a collection, written either as query operators or, more commonly, as a **JSON Schema** under `$jsonSchema`. Every insert and update is checked against it.

```javascript
db.createCollection("products", {
  validator: { $jsonSchema: {
    bsonType: "object",
    required: ["sku", "name", "priceCents", "stock"],
    properties: {
      sku:        { bsonType: "string" },
      priceCents: { bsonType: "int", minimum: 0 },
      stock:      { bsonType: "int", minimum: 0 }
    }
  } },
  validationLevel: "strict",     // which documents are checked
  validationAction: "error"      // what happens on a violation
})
```

`validationAction` is `error` (reject the write) or `warn` (record a log entry and allow the write). `validationLevel` selects which writes are checked: `strict` checks every insert and update, `moderate` skips updates to existing documents that already violate the rules, and `off` disables checking. MongoDB 9.0 adds a level named `constraint`, which applies the rules to all inserts and updates and guarantees that every document in the collection satisfies them. A violation raises error code 121. The `collMod` command changes a validator on an existing collection.

A safe introduction of validation to a populated collection starts with `validationAction: "warn"`, corrects the documents reported in the log, and then switches to `error`. Validation complements, and does not replace, validation in the application, because it is the only check that every writer of the collection must pass.

### Indexes

Without an index, a query examines every document of the collection, which the query planner reports as a **collection scan** (`COLLSCAN`). An **index** is an ordered structure, a B-tree, that maps field values to documents so that a query can locate its matches directly (`IXSCAN`) and return results in index order. Every collection has a unique index on `_id`. Further indexes accelerate reads and slow every write, because each insert and update must also maintain them, and they consume memory and storage.

| Index type | Use |
| --- | --- |
| Single-field and compound | Equality, range, and sort on one or more fields |
| Unique | Reject duplicate values, such as an e-mail address |
| Multikey | Created automatically over array fields; one entry per element |
| Partial | Index only documents that match a filter, for example `{ status: "pending" }`, to keep the index small |
| TTL | Delete documents automatically a set time after the date in an indexed field; the background task runs about every 60 seconds |
| Hashed | Even distribution of values, mainly for sharding |
| Wildcard | Index fields whose names are not known in advance |
| Geospatial (`2dsphere`) | Queries over locations on a sphere |
| Search and vector | Full-text and similarity search, managed separately (see "Change streams, time series, and search") |

A **compound index** is ordered, and a query can use any left-to-right prefix of its fields. The widely used guideline for ordering its fields is **Equality, Sort, Range** (ESR): fields tested for equality first, then the fields used for sorting, then the fields with range conditions. An index on `{ customerId: 1, createdAt: -1 }` supports "the orders of one customer, newest first" with no separate sort step.

```javascript
db.orders.createIndex({ customerId: 1, createdAt: -1 })
db.orders.find({ customerId: id }).sort({ createdAt: -1 }).explain("executionStats")
```

The output of `explain("executionStats")` has two parts that matter. The `winningPlan` names the stages: `IXSCAN` followed by `FETCH` is a normal indexed read, and `COLLSCAN` or an in-memory `SORT` indicates a missing or unsuitable index. The execution statistics report `nReturned`, `totalKeysExamined`, and `totalDocsExamined`. A well-matched index examines roughly as many keys and documents as the query returns. A **covered query** needs no document fetch at all, because the index holds every field that the query filters on and returns.

> [!TIP]
> Indexes are best managed as part of deployment: create them idempotently with `createIndex` when the application starts or is released, review `$indexStats` periodically to find indexes that no query uses, and drop those that are unused, because each costs write performance.

### The aggregation pipeline

An **aggregation pipeline** is a sequence of stages. Each stage receives the documents produced by the previous stage and emits a transformed set, so a multi-step computation reads as a list of small steps. The pipeline is the tool for grouping, joining, reshaping, and reporting.

| Stage | Role |
| --- | --- |
| `$match` | Filter documents (can use indexes when it comes first) |
| `$project`, `$addFields` (`$set`), `$unset` | Select, compute, and remove fields |
| `$group` | Group by a key and compute accumulators such as `$sum`, `$avg`, `$min`, `$max`, `$push` |
| `$sort`, `$limit`, `$skip` | Order and trim |
| `$unwind` | Emit one document per element of an array field |
| `$lookup` | Left outer join with another collection |
| `$facet`, `$bucket` | Several analyses in one pass; value histograms |
| `$setWindowFields` | Window functions such as running totals |
| `$merge`, `$out` | Write the result to a collection |

The following pipeline computes revenue and units per product category from orders that contain embedded line items.

```javascript
db.orders.aggregate([
  { $match: { status: { $ne: "cancelled" } } },
  { $unwind: "$items" },
  { $lookup: { from: "products", localField: "items.sku", foreignField: "sku", as: "product" } },
  { $unwind: "$product" },
  { $group: {
      _id: "$product.category",
      units: { $sum: "$items.qty" },
      revenueCents: { $sum: { $multiply: ["$items.qty", "$items.unitPriceCents"] } }
  } },
  { $sort: { revenueCents: -1 } }
])
```

Three rules govern performance. First, filter as early as possible, because a leading `$match` or `$sort` can use an index and a smaller stream makes every later stage cheaper. Second, project away fields that later stages do not need. Third, treat `$lookup` as a convenience for occasional reads and not as the primary access path, because it performs one lookup per input document; when a join runs on every request, embedding the data is usually the better model. A blocking stage such as `$group` or `$sort` is limited to 100 MB of memory and spills to temporary files beyond it, and from MongoDB 9.0 a whole operation is additionally bounded by the per-operation memory limit described in the Currency section.

### Consistency, transactions, and concerns

Every write to one document is **atomic**, including all of its embedded documents and arrays: a concurrent reader sees either the whole change or none of it. A good model uses this guarantee so that a business rule needing atomicity fits in one document, and a conditional update expresses the check and the change together:

```javascript
db.products.findOneAndUpdate(
  { sku: "LMP-03", stock: { $gte: 1 } },   // the condition and the change are one atomic step
  { $inc: { stock: -1 } },
  { returnDocument: "after" }
)
```

When one operation must change several documents or collections together, a **multi-document transaction** provides atomicity across them: either all of its writes become visible at commit, or none do. Transactions are available on replica sets and, since MongoDB 4.2, on sharded clusters. They cost more than single-document writes and are limited: a transaction that runs longer than 60 seconds (the default `transactionLifetimeLimitSeconds`) is aborted, and from 9.0 the server limits concurrently open transactions.

```javascript
const result = await client.withSession((session) =>
  session.withTransaction(async () => {
    const product = await products.findOneAndUpdate(
      { sku, stock: { $gte: qty } }, { $inc: { stock: -qty } },
      { session, returnDocument: "after" });
    if (!product) throw new Error("Insufficient stock");   // throwing aborts the transaction
    await orders.insertOne({ sku, qty, createdAt: new Date() }, { session });
    return product.priceCents * qty;
  }, { readConcern: { level: "snapshot" }, writeConcern: { w: "majority" } }));
```

The `withTransaction` helper reruns the callback when the server reports a transient error, such as a write conflict with a concurrent transaction. The callback must therefore have no side effects outside the database, such as sending an e-mail, and every operation inside must receive the `session`.

Three settings tune the guarantees of individual operations.

| Setting | Question it answers | Common values |
| --- | --- | --- |
| **Write concern** | How many members must confirm a write before it is acknowledged? | `w: 1` (primary only); `w: "majority"` (a majority of voting members; the default for most deployments since 5.0); `j: true` (journaled) |
| **Read concern** | What data may a read return? | `local` (default; may later be rolled back); `majority` (acknowledged by a majority); `snapshot` (a consistent point in time, used in transactions); `linearizable` (reflects all prior majority writes, at the highest cost) |
| **Read preference** | Which member serves the read? | `primary` (default); `primaryPreferred`; `secondary`; `secondaryPreferred`; `nearest` |

Reading from secondaries distributes load but can return data that lags behind the primary, so it suits reports and analytics and not reads that must follow the application's own writes. The drivers also enable **retryable writes** and **retryable reads** by default, which retry an operation once after a transient network error or a primary change without duplicating the write.

### Replication

A **replica set** is a group of `mongod` servers that hold copies of the same data. One member is the **primary** and accepts all writes; the others are **secondaries** that apply the primary's changes, recorded in a capped collection called the **oplog**. Members exchange heartbeats. When the primary becomes unreachable, the secondaries hold an **election**, and a candidate becomes primary only with the votes of a majority of the voting members; with default settings, a failed primary is detected after about 10 seconds. A set therefore has an odd number of voting members, three being the usual minimum for a production system, so that a majority survives the loss of one member. An arbiter, a member that votes but holds no data, is discouraged because it does not add a copy of the data.

Replication provides availability and durability. It is not a backup: a mistaken delete replicates to every member within moments. An application connects with the list of members and the set name, and the driver discovers the current primary and follows it after a failover:

```text
mongodb://db1.example.net:27017,db2.example.net:27017,db3.example.net:27017/shop?replicaSet=rs0
```

A replica set with a single member is valid. It is used in development to enable transactions and change streams, as the Hello World+ example does, but it provides no redundancy.

### Sharding

**Sharding** distributes the documents of a collection over several replica sets, called **shards**, so that storage, memory, and throughput can scale beyond one machine. A sharded cluster has three kinds of components: the shards; **mongos** routers, which applications connect to and which direct each operation to the relevant shards; and **config servers**, a replica set that stores the cluster metadata.

The documents are partitioned by a **shard key**, a field or compound of fields chosen when a collection is sharded. A good key has high cardinality, spreads writes evenly, and appears in the filter of the most frequent queries. A query that includes the shard key is **targeted** at one or a few shards; one that omits it becomes a **scatter-gather** query that visits every shard. A key that increases monotonically, such as a timestamp or an ObjectId, sends all new writes to one shard unless it is **hashed**. Hashed keys spread writes evenly but make range queries on the key visit every shard. Since MongoDB 5.0 a collection can be resharded to a different key, but the operation is expensive, so the choice deserves deliberate analysis.

Sharding adds operational and design complexity. It is justified when a single replica set can no longer hold the data or sustain the write rate after indexes have been tuned and hardware has been scaled up; it is not a remedy for a missing index.

### Change streams, time series, and search

Three further capabilities are available in the same server.

**Change streams** let an application subscribe to the changes of a collection, database, or cluster and receive an event for each insert, update, replace, or delete. They require a replica set or sharded cluster and are resumable through a **resume token**, provided that the oplog still holds the position. They suit cache invalidation, event-driven processing, and synchronization to other systems.

**Time series collections** are specialized for measurements recorded over time. They are created with a `timeField` and optionally a `metaField` that identifies the source, and the server stores the data compressed in buckets. They suit sensor and metric data with append-heavy writes.

**MongoDB Search and Vector Search** provide full-text and similarity search through the aggregation stages `$search` and `$vectorSearch`. They run in a separate process named `mongot`. They are available in Atlas and, since their general availability announced on 2026-06-30, in Community Edition with server version 8.2 or later. They address use cases such as semantic retrieval for retrieval-augmented generation, which a later document in this handbook treats.

### Security

An installation of the self-managed server **does not enable access control by default**: until authentication is configured, any client that can reach the port can read and modify all data. The server binds to the loopback interface by default, which is the main protection of a fresh installation, and exposing it to a network without further configuration has caused many data breaches. The following measures form a minimal baseline; the official security checklist gives the complete list.

| Measure | Detail |
| --- | --- |
| Enable authentication | Use SCRAM-SHA-256 (the default mechanism) or x.509 certificates; Enterprise and Atlas add methods such as LDAP, Kerberos, and OpenID Connect |
| Apply least privilege | Create a user per application with a built-in role such as `read` or `readWrite` on one database, and keep `root` for administrators |
| Restrict the network | Bind to private interfaces only, and permit the port only from application hosts through a firewall or private network |
| Encrypt in transit | Enable TLS for clients and between cluster members |
| Encrypt at rest | Use the encrypted storage engine of Enterprise, volume encryption of the operating system or cloud, or Atlas encryption |
| Protect sensitive fields | Client-side field level encryption and Queryable Encryption encrypt fields before they reach the server; MongoDB 9.0 makes prefix, suffix, and substring queries on encrypted string fields generally available |
| Disable what is unused | Server-side JavaScript can be switched off with `security.javascriptEnabled: false` |
| Patch promptly | A vulnerability disclosed in December 2025, CVE-2025-14847 (an unauthenticated out-of-bounds read), was fixed in 8.2.3, 8.0.17, 7.0.28, 6.0.27, 5.0.32, and 4.4.30; the 9.0.7 release again contained many security fixes |

Applications must also guard against **operator injection**. When a request body is passed directly to a query, as in `find({ user: req.body.user, password: req.body.password })`, a client can send `{ "password": { "$ne": null } }` and match every document. The defense is to validate the type of every input, accept only scalar values where scalars are expected, and never pass client-supplied objects as filters.

> [!CAUTION]
> A server that is reachable from the internet without authentication is the most frequent cause of MongoDB data loss. Never open the database port to untrusted networks, and verify the configuration from outside the private network.

### Using MongoDB from Node.js

Applications connect through a **driver**, and the official Node.js package is `mongodb`. A **connection string** names the servers and options. The scheme `mongodb://` lists hosts explicitly, whereas `mongodb+srv://` resolves a single DNS name to the host list and options through DNS records and enables TLS by default.

```javascript
import { MongoClient } from "mongodb";

const client = new MongoClient(process.env.MONGODB_URI, {
  appName: "shop-api",
  serverApi: { version: "1", strict: true },   // opt in to the Stable API
});
await client.connect();
const products = client.db("shop").collection("products");

const cheap = await products.find({ priceCents: { $lte: 1000 } }).toArray();
await client.close();                          // at process shutdown
```

A process creates **one** `MongoClient` and reuses it, because the client owns a connection pool (up to 100 connections by default) and monitors the topology. Creating a client per request exhausts connections and adds latency. The **Stable API** declaration pins the command behavior to a versioned contract, so that server upgrades do not change the behavior of the application.

Failures arrive as `MongoServerError` objects whose `code` identifies the cause. The most common are listed here.

| Code | Name | Typical cause and response |
| --- | --- | --- |
| 11000 | DuplicateKey | A unique index was violated; report a conflict to the caller |
| 121 | DocumentValidationFailure | The document broke the schema validator; fix the input |
| 112 | WriteConflict | Concurrent transactions touched one document; retry (handled by `withTransaction`) |
| 13 | Unauthorized | The user lacks the required role |
| 18 | AuthenticationFailed | Wrong credentials or mechanism |

When no suitable server can be found, the driver raises a server selection error after `serverSelectionTimeoutMS` (30 seconds by default), which usually indicates a network, firewall, or replica set configuration problem.

An **object-document mapper** such as Mongoose (version 9.13.4 on the verification date) adds application-level schemas, casting, validation, and middleware above the driver. It offers convenience and consistency for teams that want a model layer, at the cost of an abstraction that hides server behavior; the native driver gives full access to every feature, such as new aggregation stages. The choice is a matter of team preference, and both can be used in one application.

### Operations: storage, backup, monitoring, and upgrades

The default storage engine is **WiredTiger**. It provides document-level concurrency, a write-ahead journal for crash recovery, and compression of collections and indexes. Its cache takes a large share of the memory by default, and performance depends on the **working set**, the data and indexes that are accessed regularly, fitting in memory.

**Backup.** `mongodump` and `mongorestore` create and load a logical copy and suit small deployments and migrations; on a replica set, the `--oplog` option makes the dump consistent as of one moment. Large deployments use filesystem or volume snapshots taken in a way that preserves consistency, or the continuous backup and point-in-time restore of a managed service. A backup is credible only after a restore has been tested.

**Monitoring.** The commands `db.serverStatus()` (counters and resources), `db.currentOp()` (running operations), and `db.setProfilingLevel(1, { slowms: 100 })` (log of slow operations) are the basic instruments. The `$indexStats` stage reports index usage, and the `$queryStats` stage, which samples one percent of operations by default in 9.0, reports query shapes and their cost.

**Upgrades.** Upgrading binaries and enabling new features are two separate steps. After the binaries are replaced, the deployment continues to run at the previous **feature compatibility version** (FCV) until the administrator raises it with the `setFeatureCompatibilityVersion` command. While the FCV remains at the earlier value, a downgrade stays possible; raising it is the point of no return. A sound sequence is to read the compatibility changes for the target release, test the application against it in a non-production environment, confirm that the drivers are compatible, take a backup, upgrade the binaries member by member, and raise the FCV last.

## When to use and when not to use

| Situation | Assessment |
| --- | --- |
| Entities with nested or variable structure (catalogs, content, profiles, events) | A good fit: one document holds what a relational model spreads over several tables |
| A schema that evolves quickly, with several versions of a shape in use | A good fit, with schema versioning and validation to retain discipline |
| Data too large or too write-heavy for one server | A good fit: built-in sharding |
| Data that is read and written mostly as whole aggregates (an order, a session, a document) | A good fit |
| Many-to-many relationships queried freely in both directions, with joins in most queries | Poor fit: a relational database expresses and optimizes this directly |
| Strict relational integrity across many entities, enforced by foreign keys and constraints | Poor fit: MongoDB has no foreign keys, and cross-document rules must live in the application or in transactions |
| Ad hoc analytical queries over large, tabular data | Poor fit: a columnar or relational analytical store is better suited |
| A workload dominated by graph traversals | Poor fit: a graph database models it more directly |
| A cache or a pure key-value store | Possible, but a dedicated in-memory store is simpler and faster |

**Alternatives.** A relational database such as PostgreSQL (see the planned SQL document) provides constraints, joins, and a mature analytical ecosystem, and several relational systems also store JSON documents in columns. The reverse caution applies: MongoDB supports transactions and joins, but a design that depends on them in every request uses the system against its grain. The choice is seldom about popularity. It follows from the shape of the data, the access patterns, the consistency required, and the skills of the team.

## Hello World+

**Goal.** Touch each major concept of MongoDB once with a runnable project: schema validation and indexes, inserts and queries, a transaction with rollback, a change stream, an aggregation, and a query plan.

**Prerequisites.** Node.js 22 or later, npm, and a MongoDB server running as a single-node replica set. The project is in [`examples/mongodb/`](../../examples/mongodb/README.md) and was run on Node.js 22.23.5, driver 7.10.0, and `mongod` 8.3.7; it was not run against 9.0.

**Steps.**

```bash
cd examples/mongodb
npm install            # install the locked driver version
npm run init-replset   # one-time: initiate the single-node replica set
npm start              # run the demonstration against a throwaway database
npm test               # run the 12 tests
```

**Expected output.** The demonstration prints the outcome of each step in order: the unique index rejecting a duplicate e-mail address, a filtered product list, the placed order, the change stream event, the aborted transaction with unchanged stock, the joined orders, the sales per category, and a plan that shows `IXSCAN`. It ends by dropping its own database. `npm test` ends with `# pass 12` and `# fail 0`. The README of the example lists every step with the concept it exercises and the sections of this document that explain it.

## Quick reference

### mongosh commands

| Task | Command |
| --- | --- |
| List and select databases | `show dbs`, `use shop` |
| List collections and indexes | `show collections`, `db.orders.getIndexes()` |
| Insert | `db.c.insertOne({...})`, `db.c.insertMany([...])` |
| Query | `db.c.find(filter, projection).sort({f: 1}).limit(n)` |
| Count | `db.c.countDocuments(filter)` |
| Update | `db.c.updateOne(filter, { $set: {...} })` |
| Delete | `db.c.deleteOne(filter)` |
| Create an index | `db.c.createIndex({ a: 1, b: -1 }, { unique: true })` |
| Explain a query | `db.c.find(filter).explain("executionStats")` |
| Aggregate | `db.c.aggregate([ {$match: ...}, {$group: ...} ])` |
| Add a validator | `db.runCommand({ collMod: "c", validator: {...} })` |
| Running operations | `db.currentOp()` |
| Server statistics | `db.serverStatus()` |
| Server version | `db.version()` |

### Connection string options

| Option | Effect |
| --- | --- |
| `replicaSet=rs0` | Name of the replica set the driver connects to |
| `directConnection=true` | Connect to one named member only, as for a single-node set in development |
| `retryWrites=true`, `retryReads=true` | Automatic retry of transient failures (the driver default) |
| `w=majority` | Write concern for operations |
| `maxPoolSize=100` | Upper bound on pooled connections (the default) |
| `tls=true` | Enable TLS (implied by `mongodb+srv://`) |
| `appName=...` | Label that appears in server logs and monitoring |

### Diagnosing a slow query

| Observation in `explain("executionStats")` | Likely cause | Remedy |
| --- | --- | --- |
| `COLLSCAN` | No usable index | Create an index on the filter fields |
| `totalDocsExamined` much larger than `nReturned` | Index is not selective or does not match the filter | Revise the compound index using the ESR guideline |
| In-memory `SORT` stage | Sort fields are not covered by the index | Add the sort field to the index in the correct position |
| `$lookup` dominates the time | Join on every request | Index the foreign field, or embed the data |
| Large documents fetched for small results | Missing projection | Project only the needed fields; consider a covering index |

## Best practices and pitfalls

- **Model for the queries.** List the application's most frequent reads and writes first, then shape the documents around them. The reason is that a poor model cannot be repaired by indexes alone.
- **Bound every array.** Cap growth with a subset or bucket pattern. An unbounded array enlarges every update and ends at the 16 MiB limit.
- **Store money as integers or Decimal128.** Binary floating-point numbers cannot represent most decimal fractions exactly, so sums drift.
- **Store dates as Date values in UTC.** Strings sort and compare incorrectly across formats and time zones, and cannot use date operators or TTL indexes.
- **Enforce rules with validators and unique indexes.** Validation is the one check that every writer passes, and a unique index is the only reliable guard against duplicates under concurrency; checking first and then inserting is a race.
- **Prefer an atomic conditional update to a transaction.** A single-document `findOneAndUpdate` with a condition is cheaper and scales better. Use a transaction only when several documents must change together.
- **Keep transactions short.** Long transactions hold snapshots and conflict with others. Do the reading and computing before opening the transaction where possible.
- **Create indexes deliberately, and verify them.** Confirm with `explain` that the planned query uses the index, and remove indexes that `$indexStats` shows unused, because each one slows every write.
- **Never trust client input as a filter.** Validate types and reject objects where scalars are expected, to prevent operator injection.
- **Reuse one `MongoClient` per process.** Its pool and monitoring are designed for sharing. A client per request leaks connections.
- **Never rely on a single node in production.** Run at least a three-member replica set, so that a restart or failure does not stop the service.
- **Enable authentication and keep the port private before storing any real data.** The default of a self-managed server is open access to anyone who can reach it.
- **Plan upgrades.** Track the end-of-life date of the running major version, test upgrades with a copy of production data, and raise the feature compatibility version only after the new binaries have proved stable.
- **Pitfall: `skip` pagination on large collections.** Its cost grows with the offset; use range pagination on an indexed field.
- **Pitfall: relying on field order or implicit types.** Documents with the same fields in a different order do not compare equal in an exact match, and a number stored as a string is not matched by a numeric query.
- **Pitfall: treating replication as backup.** A destructive command replicates to every member; keep tested backups.

## Decision guide

### Embed or reference

| Question | If yes | If no |
| --- | --- | --- |
| Are the parts almost always read together? | Embed | Reference |
| Is the number of children bounded and small? | Embed | Reference |
| Must the child keep its value when the source changes (a price at purchase)? | Embed a copy | Reference the source |
| Is the child shared by many parents or updated independently? | Reference | Embed |
| Must parent and child change in one atomic write without a transaction? | Embed | Reference, with a transaction when needed |

### Choosing a deployment

| Need | Choice |
| --- | --- |
| Learning and local development | A single-node replica set from a package or container |
| A production system with an operations team | A self-managed replica set of at least three members, with authentication, TLS, monitoring, and tested backups |
| No wish to operate servers, with automatic upgrades, backups, and scaling | A managed service such as Atlas |
| Data volume or write rate beyond one replica set after tuning | A sharded cluster, with the shard key chosen from measured access patterns |

## Related topics

- Used with: [Express](../03-runtimes-frameworks/express.md)
- Used with: Node.js (planned; no document exists yet)

The relational alternative is recorded from the other side, in the planned SQL document, and will be linked when that document exists.

## Resources

| Resource | Type | Best for | Level |
| --- | --- | --- | --- |
| [MongoDB Manual](https://www.mongodb.com/docs/manual/) | Official reference | Authoritative detail on every command, operator, and configuration option | All |
| [Release notes for MongoDB 9.0](https://www.mongodb.com/docs/manual/release-notes/9.0/) | Official release notes | Compatibility changes, new features, and known issues of the current major release | Intermediate |
| [Data modeling](https://www.mongodb.com/docs/manual/data-modeling/) | Official guide | Schema design, embedding versus referencing, and design patterns | Beginner to advanced |
| [Node.js driver documentation](https://www.mongodb.com/docs/drivers/node/current/) | Official reference | Driver usage, connection options, transactions, and upgrade notes | All |
| [Security checklist](https://www.mongodb.com/docs/manual/administration/security-checklist/) | Official guide | The complete list of hardening measures for a deployment | Intermediate |
| [MongoDB versions and upgrade paths](https://www.mongodb.com/docs/mongodb-versions/) | Official reference | Version numbering, release types, support lifecycle, and downgrade rules | Intermediate |

## Action items

- [ ] Start a single-node replica set, run `examples/mongodb`, and read each printed section beside this document. Expected outcome: `npm test` reports 12 passing tests, and each step of the output can be tied to a section of the document.
- [ ] In `mongosh`, insert five products, then find those under a price with a projection and a sort. Expected outcome: the result contains only the requested fields, in the requested order.
- [ ] Query the orders of one customer before and after creating the compound index `{ customerId: 1, createdAt: -1 }`, and compare the `explain("executionStats")` output. Expected outcome: `COLLSCAN` changes to `IXSCAN`, and `totalDocsExamined` equals `nReturned`.
- [ ] Add a validator that rejects a negative `stock`, set it first with `validationAction: "warn"` and then with `"error"`. Expected outcome: a log entry in the first case, and error code 121 in the second.
- [ ] Redesign the sample orders so that the customer name is stored in each order (an extended reference). Expected outcome: a written list of what must be updated when a customer changes the name, and a statement of when the duplication is acceptable.
- [ ] Remove the transaction from `placeOrder` and run the failing-stock scenario. Expected outcome: the stock of the first product is wrongly decremented, which demonstrates what the transaction prevents.
- [ ] Write an aggregation that returns the three best customers by total order value, using `$group`, `$sort`, `$limit`, and `$lookup`. Expected outcome: the pipeline runs, and each stage can be justified.
- [ ] Enable authentication on a local server with a user restricted to one database, then connect with the driver using a connection string with credentials. Expected outcome: reads on the allowed database succeed, and a read on another database fails with error code 13.
- [ ] Send the body `{ "password": { "$ne": null } }` to a route that passes it to `find`, then add type validation that rejects it. Expected outcome: a demonstration of operator injection, and a fixed route that returns a client error.
