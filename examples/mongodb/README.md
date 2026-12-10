# Hello World+: MongoDB

## Goal

Run a small shop back end that touches each major concept of MongoDB once, and read it beside the document [MongoDB](../../docs/04-data-infrastructure/mongodb.md). The project is deliberately broad and shallow: the document explains each concept in depth.

## Prerequisites

- Node.js 22 or later and npm. The project was run and tested on Node.js 22.23.5 with npm 10.9.9.
- The official MongoDB Node.js driver 7.10.0, installed from `package-lock.json` by `npm install`. It is the only dependency.
- A MongoDB server running as a **single-node replica set**. Transactions and change streams, both used here, are not available on a standalone server. The tests were run against `mongod` 8.3.7. The code uses only features present since MongoDB 8.0 and is expected to behave identically on 9.0, but it was not run against 9.0.

Start a local server in one terminal (install `mongod` from the [official installation guide](https://www.mongodb.com/docs/manual/installation/) first):

```bash
DBPATH="$(mktemp -d)"
mongod --replSet rs0 --dbpath "$DBPATH" --bind_ip 127.0.0.1 --port 27017
```

Alternatively, run the official container image, published to the loopback interface only. This command was not executed during verification:

```bash
docker run -d --name hello-mongo -p 127.0.0.1:27017:27017 mongo:9.0 --replSet rs0 --bind_ip_all
```

## Steps

```bash
npm install            # install the locked dependency
npm run init-replset   # one-time: initiate the replica set (no mongosh needed; safe to repeat)
npm start              # run the demonstration
npm test               # run the 12 tests with the built-in Node.js test runner
```

The connection string is read from `MONGODB_URI` and defaults to `mongodb://localhost:27017/?directConnection=true`. Each run creates a database named `hello_mongodb_<timestamp>` and drops only that database at the end, so no existing data can be affected. To stop the server, press Ctrl+C in its terminal.

| Step in `npm start` | MongoDB feature |
| --- | --- |
| Create four collections with validators and indexes | Schema validation, unique, compound, and TTL indexes |
| Register a customer twice with the same e-mail address | Duplicate key error (code 11000) |
| Insert products and list them with a filter and a sort | `insertMany`, query operators, projection |
| Open a change stream, then place an order | Multi-document transaction, change streams |
| Order more stock than exists | Transaction abort and rollback |
| Mark an order shipped twice | Atomic `findOneAndUpdate` with update operators |
| Join orders with customers; sales per category | `$lookup`, `$unwind`, `$group` |
| Explain the orders-by-customer query | Index use and `explain("executionStats")` |

## Expected output

The output ends as follows (identifiers and the database name differ):

```text
== Sales by category
[
  { "units": 1, "revenueCents": 4500, "category": "furniture" },
  { "units": 2, "revenueCents": 2400, "category": "stationery" }
]

== Plan for orders by customer
{ "stages": ["FETCH", "IXSCAN"], "nReturned": 1, "totalKeysExamined": 1, "totalDocsExamined": 1 }

Dropped database hello_mongodb_... and closed the connection.
```

The output is printed as indented JSON; it is shown compactly here. Earlier in the run, the line `Transaction aborted (Insufficient stock for LMP-03.); the pen stock is still 8.` shows that the first stock decrement of the failed order was rolled back. `npm test` ends with `# tests 12`, `# pass 12`, and `# fail 0`. When no server is reachable, the tests fail with a message that points back to this file.

## Concepts touched

| Concept | Where to read more |
| --- | --- |
| Documents, BSON types, embedded line items | Sections "Documents and BSON" and "Data modeling" |
| Insert, query, and update operators | Section "CRUD operations" |
| `$jsonSchema` validators | Section "Schema validation" |
| Unique, compound, and TTL indexes; `explain` | Section "Indexes" |
| `$lookup`, `$unwind`, `$group` | Section "The aggregation pipeline" |
| Transactions, write concern, retries | Section "Consistency, transactions, and concerns" |
| Change streams | Section "Change streams, time series, and search" |
| Single-node replica set | Section "Replication" |

## Next steps

Work through the Action items at the end of the document. The natural extension is to place this data layer behind the HTTP routes of the [Express](../../docs/03-runtimes-frameworks/express.md) example.
