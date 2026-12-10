---
title: "Express"
slug: express
track: 03-runtimes-frameworks
profile: framework
status: draft
versions:
  - "Express 5.3.0"
  - "Express 4.22.3 (maintenance line, covered for migration only)"
  - "Node.js 22, 24, and 26 (LTS lines)"
last_verified: 2026-12-10
reading_time_minutes: 35
level: beginner-to-intermediate
tags: [express, node, http, middleware, routing, rest, backend]
related:
  - slug: node-js
    relation: depends-on
  - slug: rest-api
    relation: used-with
---

# Express

> [!NOTE]
> **Reading time:** about 35 minutes. **Prerequisites:** working knowledge of JavaScript (functions, callbacks, promises, `async` and `await`, ES modules) and a basic understanding of HTTP requests and responses. Node.js is introduced where needed.

## Currency

| Component | Version covered | Official release information |
| --- | --- | --- |
| Express | 5.3.0 (published 2026-10-09; the `latest` tag on npm) | [Release changelog](https://expressjs.com/en/changelog) |
| Express 4 | 4.22.3 (the `latest-4` tag on npm) | [Release changelog](https://expressjs.com/en/changelog) |
| Node.js | Express 5 declares `"node": ">= 18"` in `package.json`; the examples were run on Node.js 22 | [Node.js releases](https://nodejs.org/en/about/releases/) |

Last verified: 2026-12-10.

Node.js 18, 20, and 25 had reached end of life by the verification date, and the lines 22, 24, and 26 are listed as long-term support. New projects should select a long-term support line of Node.js, even though the Express 5 package still accepts Node.js 18.

> [!WARNING]
> **Version note.** Express 5 became the default `latest` release on npm on 2025-03-31, so `npm install express` installs version 5. Many tutorials, books, and answers on the web still describe Express 4. The most visible differences are the route path syntax, the automatic handling of rejected promises, and several removed methods. They are collected in the section "Migrating from Express 4 to Express 5".

The Express project published a proposed support schedule in 2025, in which Express 4 entered a maintenance phase (security patches and high-priority fixes only) on 2025-04-01 and could reach end of life no sooner than 2026-10-01. The project describes the dates as goals, not commitments, and no formal end-of-life date for Express 4 had been announced by the verification date. The recommended choice for any new project is Express 5.

## Introduction

### Learning objectives

After reading this document, the reader will be able to:

1. Explain what Express adds to the HTTP server of Node.js, and where it fits in a web architecture.
2. Build an application from routes, routers, and middleware, and state in which order middleware runs.
3. Read request data, validate it, and produce correct responses, including content negotiation and status codes.
4. Handle errors in synchronous and asynchronous code with error-handling middleware.
5. Apply the Express 5 path syntax and migrate code from Express 4.
6. Structure, test, secure, and deploy an Express application with an understanding of the trade-offs.

### What Express is

**Express** is a minimal web framework for Node.js. A **web framework** is a library that supplies the recurring parts of a web server so that application code can concentrate on its own logic. Express supplies four such parts: a way to **route** an incoming request to a function according to its HTTP method and URL path, a pipeline of reusable functions called **middleware** that process requests and responses in sequence, a set of convenience methods on the request and response objects, and a mechanism for **error handling**.

Express is deliberately unopinionated. It does not prescribe a database, a template language, a validation library, an authentication scheme, or a directory layout. The choices belong to the application, and a large ecosystem of middleware packages exists for the common ones. This design is the reason for both the popularity of Express and the principal criticism of it: the freedom is useful to experienced developers and a source of inconsistency in large teams.

### Where Express fits

**Node.js** is a JavaScript runtime that executes JavaScript outside a browser. It includes a built-in `node:http` module that can accept connections and parse HTTP messages, but the module exposes only a low-level interface: the application receives a request object and a response object and must itself inspect the URL, parse bodies, set headers, and decide what to send. Express wraps these objects and adds the parts listed above, without replacing them. Every Express application is therefore also a Node.js `http` request listener, and everything that Node.js offers (streams, file access, timers, worker threads) remains available.

In a typical deployment, Express serves the application logic behind a **reverse proxy** such as Nginx or a cloud load balancer, which terminates TLS, compresses responses, and distributes traffic. The usual client of such an application is a browser, a mobile application, or another service calling a JSON API in the style described in the document on REST APIs.

### Installing and a first application

Create a project, install Express, and enable ES modules by setting `"type": "module"` in `package.json`:

```bash
mkdir hello && cd hello
npm init -y
npm pkg set type=module
npm install express
```

A complete application of six lines follows. It is saved as `server.js` and started with `node server.js`.

```js
import express from 'express';

const app = express();

app.get('/', (req, res) => {
  res.send('Hello, World');
});

app.listen(3000, () => console.log('Listening on http://localhost:3000'));
```

The call `express()` creates an **application** object. The call `app.get` registers a **route**: when a request arrives with the method `GET` and the path `/`, the handler runs. The handler receives the request object `req` and the response object `res`, and `res.send` writes the response and ends it. The call `app.listen` starts the underlying Node.js HTTP server on port 3000.

## Concept map

```mermaid
flowchart LR
  CLIENT["Client"] --> PROXY["Reverse proxy"]
  PROXY --> APP["Express application"]
  APP --> MW["Middleware stack"]
  MW --> ROUTES["Routers and routes"]
  ROUTES --> HANDLER["Handlers"]
  HANDLER --> RES["Response"]
  HANDLER -. "error" .-> ERR["Error-handling middleware"]
  MW -. "error" .-> ERR
  ERR --> RES
  APP --- SET["Settings"]
  APP --- NODE["Node.js http server"]
  HANDLER --> DATA["Data stores, services, files"]
```

## Core concepts

### The request-response cycle

Every HTTP interaction consists of one **request** from a client and one **response** from the server. A request has a method (`GET`, `POST`, and so on), a target (path and query string), headers, and an optional body. A response has a status code, headers, and an optional body. Express receives the Node.js request, passes it through a sequence of functions, and the sequence ends when some function sends a response. If no function sends one, the client waits until a timeout occurs; forgetting to respond is a common beginner error.

### The application, request, and response objects

Three objects structure all code written with Express.

| Object | Created by | Purpose | Examples |
| --- | --- | --- | --- |
| `app` | `express()` | Holds settings, middleware, and routes; starts the server. | `app.use`, `app.get`, `app.set`, `app.listen` |
| `req` | Express, per request | Describes the incoming request. | `req.method`, `req.path`, `req.params`, `req.query`, `req.body`, `req.get('Header')`, `req.ip` |
| `res` | Express, per request | Builds the outgoing response. | `res.status`, `res.json`, `res.send`, `res.redirect`, `res.set`, `res.sendFile` |

Both `req` and `res` extend the corresponding Node.js objects. Middleware may attach its own properties to them (for example `req.user` after authentication), and Express offers `res.locals` and `app.locals` as designated places for data that is local to one response or to the whole application.

### Middleware

**Middleware** is a function that receives `req`, `res`, and a callback named `next`, and that does one of three things: it ends the response, it calls `next()` to pass control to the following function, or it calls `next(err)` to signal an error. The functions registered on an application form a **stack** that is traversed in registration order for each request.

```js
function timing(req, res, next) {
  const start = Date.now();
  res.on('finish', () => console.log(`${req.method} ${req.originalUrl} ${Date.now() - start} ms`));
  next(); // without this call, the request would never reach the following function
}

app.use(timing);
```

The registration order is the execution order, and a large share of Express defects originate in an incorrect order. Three consequences follow.

- Middleware that every request needs (logging, body parsing, authentication) is registered before the routes that depend on it.
- A route registered earlier takes precedence over a later route that also matches.
- The fallback for unmatched requests (the "not found" handler) and the error-handling middleware are registered last.

Middleware is classified by where it is attached.

| Kind | Attached with | Runs for |
| --- | --- | --- |
| Application-level | `app.use(fn)` or `app.METHOD(path, fn)` | Every request, or requests that match the path. |
| Router-level | `router.use(fn)` or `router.METHOD(path, fn)` | Requests that reach the router. |
| Built-in | `express.json()`, `express.urlencoded()`, `express.static()`, and others | As configured. |
| Third-party | `app.use(helmet())` and similar | As configured. |
| Error-handling | `app.use((err, req, res, next) => ...)` | Requests during which an error was signaled. |

A route handler is middleware as well: it differs only in being attached to a method and path, and in usually ending the response. Several functions may be supplied to one route, which is the idiomatic way to attach authorization to a single route:

```js
app.delete('/api/notes/:id', requireLogin, requireRole('editor'), deleteNote);
```

Calling `next('route')` inside such a chain skips the remaining functions of that route and continues with the next matching route. Calling `next('router')` leaves the current router entirely.

When `app.use` is given a path prefix, the middleware runs for every request whose path starts with that prefix, and Express removes the prefix from `req.url` while the middleware runs. The original value remains available as `req.originalUrl`, and the matched prefix as `req.baseUrl`. This is what allows a router to be mounted at any location without knowing it.

### Routing

**Routing** determines which handler answers a request. A route has three parts: an HTTP method, a path pattern, and one or more handlers. Express registers routes with `app.get`, `app.post`, `app.put`, `app.patch`, `app.delete`, and the generic `app.all` that matches every method. Express 4 also accepted `app.del`, which was removed in Express 5.

#### Path patterns in Express 5

Express 5 delegates path matching to a newer major version of the `path-to-regexp` library, which deliberately removed regular-expression features to eliminate a class of denial-of-service defects (see "Security"). The accepted syntax is summarized below.

| Purpose | Syntax | Example | Result for the request path |
| --- | --- | --- | --- |
| Static path | literal text | `/about` | Matches `/about` only. |
| Named parameter | `:name` | `/users/:id` | `/users/42` gives `req.params.id === '42'`. |
| Optional part | `{ ... }` | `/files/:name{.:ext}` | Matches `/files/report` and `/files/report.pdf`. |
| Named wildcard | `*name` | `/docs/*path` | `/docs/a/b` gives `req.params.path` equal to `['a', 'b']`. |
| Wildcard including the root | `{*name}` | `/{*path}` | Also matches `/`. |
| Alternatives | an array of paths | `['/discussion/:slug', '/page/:slug']` | Matches any listed path. |
| Literal special character | backslash escape | `/what\\?` | Characters `( ) [ ] ? + !` are reserved and must be escaped. |

Parameter values are always strings. Parameter names must be valid JavaScript identifiers, or be written in quotes. An unnamed `*`, a trailing `?`, and an inline regular expression such as `/:id(\\d+)` are rejected in Express 5 with an error when the route is registered; this early failure makes the incompatibility easy to find during migration. Constraints that were expressed with a regular expression are now enforced by validating the parameter in a handler or in `router.param`.

#### Routers

A **router** is an isolated mini-application that holds its own middleware and routes, created with `express.Router()`. Routers let a large application be divided by feature, each router mounted at a prefix.

```js
// src/routes/notes.js
import { Router } from 'express';
const router = Router();

router.get('/', listNotes);          // GET  /api/notes
router.post('/', createNote);        // POST /api/notes
router.get('/:id', getNote);         // GET  /api/notes/42

export default router;

// src/app.js
import notes from './routes/notes.js';
app.use('/api/notes', notes);
```

By default, a router does not see the parameters of the path on which it is mounted. Creating it with `express.Router({ mergeParams: true })` makes those parameters visible, which is required for nested resources such as `/users/:userId/notes`. Other options of the constructor control case sensitivity and strictness about trailing slashes; both are off by default, so `/About` and `/about/` match `/about`.

Two further tools reduce repetition. `app.route('/notes/:id')` returns a chainable object that attaches several methods to one path. `router.param('id', fn)` registers a function that runs once for every route in that router whose path contains `:id`, which is a convenient place to validate the value and load a record (the example project validates the note identifier in this manner).

#### Order and specificity

Routes are tested in registration order, and the first handler that ends the response wins. A parameterized route such as `/users/:id` therefore captures `/users/new` if it is registered before a static route `/users/new`. The remedy is to register the more specific route first.

### Request data

A request carries data in several places, and Express exposes each separately.

| Source | Property | Notes |
| --- | --- | --- |
| Path | `req.params` | Strings. In Express 5 the object has a null prototype for string paths, and unmatched optional parameters are omitted instead of being set to `undefined`. |
| Query string | `req.query` | Parsed with the `simple` parser by default in Express 5 (Node.js `querystring` semantics, flat values). `app.set('query parser', 'extended')` restores nested objects. In Express 5 the property is a getter and cannot be assigned. |
| Headers | `req.get('Name')`, `req.headers` | Header names are case insensitive. |
| Body | `req.body` | Populated only by a body-parsing middleware. In Express 5 the value is `undefined` when no parser ran, whereas Express 4 provided `{}`. |
| Cookies | `req.cookies` | Not built in; supplied by the `cookie-parser` middleware, or read from the `Cookie` header. |
| Connection | `req.ip`, `req.protocol`, `req.hostname` | Meaningful behind a proxy only after the `trust proxy` setting is configured (see "Settings"). |

#### Body parsing

A request body is a stream of bytes, and Express does not read it unless asked. Four built-in middleware functions, derived from the `body-parser` package, cover the common content types.

| Middleware | Content type | Result | Default limit |
| --- | --- | --- | --- |
| `express.json()` | `application/json` | Parsed object or array in `req.body`. | 100 kilobytes |
| `express.urlencoded()` | `application/x-www-form-urlencoded` | Parsed object in `req.body`. In Express 5 the `extended` option defaults to `false`. | 100 kilobytes |
| `express.text()` | `text/plain` | String. | 100 kilobytes |
| `express.raw()` | `application/octet-stream` | `Buffer`. | 100 kilobytes |

The `limit` option should be set to the smallest value that the application needs, because it bounds the memory that a single request can consume. File uploads use the `multipart/form-data` content type, which none of these functions parse; a dedicated package such as `multer` or `busboy` is used for that purpose.

#### Validation

A client controls every byte of a request, so request data is validated before use. Validation checks that the data has the expected shape (types, ranges, lengths, allowed values), and is distinct from **sanitization**, which transforms data into a safe form, and from **authorization**, which decides whether the caller may perform the action. Express provides no validator; applications write checks by hand, as the example project does for short inputs, or use a schema library such as Zod or Ajv for larger ones. Whatever the tool, validation belongs at the boundary, the handler or a middleware in front of it, and the failure response uses status 400 or 422 with a stable error body.

### Responses

A response is built through the methods of `res`. A handler must end the response exactly once.

| Method | Effect |
| --- | --- |
| `res.send(body)` | Sends a string, `Buffer`, `Uint8Array`, or object; sets `Content-Type` and `ETag` when absent. |
| `res.json(value)` | Serializes the value as JSON and sets the content type. |
| `res.status(code)` | Sets the status code and returns `res` for chaining. In Express 5 only integers from 100 to 999 are accepted. |
| `res.sendStatus(code)` | Sets the status and sends its standard text as the body. |
| `res.set(name, value)` | Sets a header. |
| `res.location(url)` | Sets the `Location` header. |
| `res.redirect([status,] url)` | Sends a redirect; the default status is 302. |
| `res.sendFile(path, { root })` | Streams a file; a relative path requires the `root` option. |
| `res.download(path)` | Sends a file as an attachment. |
| `res.cookie(name, value, options)` | Sets a cookie. |
| `res.format({ ... })` | Chooses a handler according to the `Accept` header. |
| `res.end()` | Ends the response without a body. |

Methods that set headers or the status can be chained, and the chain ends with a method that sends the body:

```js
res.status(201).location(`/api/notes/${note.id}`).json(note);
```

#### Status codes

The status code communicates the outcome before the body is read, and correct use is part of an API contract.

| Range | Meaning | Common codes |
| --- | --- | --- |
| 2xx | Success | 200 OK, 201 Created (with `Location`), 204 No Content |
| 3xx | Redirection | 301 and 308 (permanent), 302 and 307 (temporary), 304 Not Modified |
| 4xx | Client error | 400 Bad Request, 401 Unauthorized, 403 Forbidden, 404 Not Found, 409 Conflict, 422 Unprocessable Content, 429 Too Many Requests |
| 5xx | Server error | 500 Internal Server Error, 502 Bad Gateway, 503 Service Unavailable |

The status 401 means that valid authentication is missing, and 403 means that the authenticated caller is not permitted; the two are frequently confused.

#### Content negotiation

A resource may be offered in several representations, and the client states its preference in the `Accept` request header. `res.format` implements the selection, and its `default` entry handles clients that accept none of the listed types:

```js
app.get('/api/greeting', (req, res) => {
  res.format({
    'text/plain': () => res.send('Hello'),
    'application/json': () => res.json({ message: 'Hello' }),
    default: () => res.status(406).send('Not Acceptable'),
  });
});
```

#### Static files

`express.static(directory)` serves the files of a directory, with caching headers and range-request support. Since Express 5 the option `dotfiles` defaults to `"ignore"`, and hidden directories in the requested path are also ignored. A request for `/.well-known/...`, which is used by certificate authorities and by mobile platforms for domain verification, therefore returns 404 unless the application mounts a second static middleware for that directory with `dotfiles: 'allow'`.

### Error handling

An **error-handling middleware** is a function with four parameters: `(err, req, res, next)`. Express identifies it by the parameter count, so the fourth parameter must be declared even when it is unused. Such a function is skipped during normal processing and runs only after an error has been signaled.

An error is signaled in three ways:

1. A synchronous handler throws; Express catches the exception.
2. A handler calls `next(err)` with an argument other than the strings `'route'` and `'router'`.
3. In Express 5, a handler returns a rejected promise, which includes any exception thrown inside an `async` function.

The third rule is the most important difference from Express 4, in which a rejected promise was not observed and had to be passed to `next` explicitly with `.catch(next)`. Express 5 handles the rejected promise, so an `async` handler needs no wrapper:

```js
app.get('/api/notes/:id', async (req, res) => {
  const note = await store.get(Number(req.params.id)); // a rejection here reaches the error handler
  if (!note) throw new HttpError(404, 'Note not found.');
  res.json(note);
});
```

The rule applies to handlers and middleware that return the promise. It does not cover errors raised inside callbacks of older APIs (for example a callback passed to `fs.readFile`), inside `setTimeout`, or inside an event emitter listener; such errors must be forwarded with `next(err)`, or the API must be replaced by its promise form. The promise rule also covers only rejections, not the resolution of a promise: calling `next()` after an `await` is still the handler's responsibility in middleware that continues the chain.

A final error handler converts any error into a response. A robust version distinguishes errors that are safe to describe to a client from unexpected ones, which are logged and replaced by a generic message:

```js
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err); // the response has begun; delegate to the default handler
  const status = Number.isInteger(err.status) ? err.status : 500;
  const message = status < 500 ? err.message : 'Internal Server Error';
  if (status >= 500) console.error(err);
  res.status(status).json({ error: { status, message } });
});
```

Express supplies a default handler that runs when the application registers none. It sends the status carried by the error and, outside production mode, the stack trace, which is a reason to set `NODE_ENV=production` for deployed applications and to register an explicit handler. The check `res.headersSent` matters because an error can occur after the first bytes of a response were written, when a new response can no longer be started.

Errors from the body parsers carry a `status` property (400 for malformed JSON, 413 for a body over the limit), so the handler above converts them to correct client-error responses without extra code. The "not found" response is not an error in the Express sense: a request that no route handled simply falls through the stack. A final middleware registered after all routes can create an error with status 404 and pass it on, which gives the application one place that defines the error format.

### Settings and environments

`app.set(name, value)` and `app.get(name)` read and write application **settings**. The most relevant are listed below.

| Setting | Default | Purpose |
| --- | --- | --- |
| `trust proxy` | `false` | Declares which proxies are trusted to supply `X-Forwarded-For` and `X-Forwarded-Proto`. |
| `x-powered-by` | enabled | Adds an `X-Powered-By: Express` header; disable with `app.disable('x-powered-by')`. |
| `etag` | `weak` | Controls entity-tag generation for conditional requests. |
| `query parser` | `simple` (Express 5) | Selects how query strings are parsed: `simple`, `extended`, or a function. |
| `json spaces` | none | Indentation of `res.json` output; useful in development only. |
| `case sensitive routing`, `strict routing` | disabled | Control path matching details. |
| `view engine`, `views` | none | Template rendering configuration (not covered further here). |

The setting `trust proxy` deserves attention. Behind a reverse proxy, the socket address that Node.js sees is the address of the proxy, so `req.ip` is wrong and `req.protocol` reports `http` even when the client used HTTPS. Setting `app.set('trust proxy', 1)` instructs Express to trust one proxy hop and to read the client address and protocol from the forwarding headers. A value that trusts too much (`true`) allows a client to spoof its address by sending its own `X-Forwarded-For` header, which defeats IP-based rate limiting; the value must match the real number of proxies.

The environment variable `NODE_ENV` is read by Express and by many libraries. The value `production` enables view caching and removes stack traces from default error responses, and it is the conventional value for deployed applications.

### Project structure

Express prescribes none, and two layouts are common. In a **layer-based** layout the directories correspond to technical roles (`routes/`, `controllers/`, `services/`, `models/`); in a **feature-based** layout each directory holds everything for one capability (`notes/` with its router, handlers, and data access). The feature-based layout scales better because a change usually touches one directory, while the layer-based layout is easy to explain to beginners.

Independently of the layout, one structural rule pays for itself in every project: separate the construction of the application from the act of listening. A module exports a function that builds and returns `app`, and a second module calls `app.listen`. Tests can then start the application on an arbitrary port, or exercise it without a network, and the process entry point remains a few lines long. The example project follows this pattern (`src/app.js` and `src/server.js`).

```text
src/
  app.js          builds and exports the application
  server.js       starts listening, handles signals
  routes/         routers, one file per feature
  middleware/     reusable middleware
  services/       business logic without HTTP concerns
test/
```

A second rule keeps handlers thin: a handler translates HTTP into a call to a function that knows nothing about `req` and `res`, then translates the result back. Logic placed in such functions is tested without HTTP and reused by other entry points such as command-line scripts.

### Security

Express supplies mechanisms, and the application is responsible for using them. The official security guidance consists of the measures below.

| Concern | Measure | Reason |
| --- | --- | --- |
| Transport | Terminate TLS at a reverse proxy or load balancer, and redirect HTTP to HTTPS. | Prevents interception and modification of traffic. |
| Headers | Use the `helmet` middleware, which sets headers such as `Strict-Transport-Security` and `X-Content-Type-Options`; disable `x-powered-by`. | Reduces exposure to common browser-based attacks and removes needless fingerprinting. |
| Input | Validate every input; parse and check the target of any redirect that originates from user data. | Prevents injection and open-redirect defects. |
| Queries | Use parameterized queries or an object mapper, never string concatenation. | Prevents SQL and NoSQL injection. |
| Cookies and sessions | Set `secure`, `httpOnly`, and an appropriate `sameSite` value; use a session store designed for production; avoid the default cookie name. | Limits theft and cross-site use of session identifiers. |
| Abuse | Apply rate limiting, with stricter limits on authentication endpoints. | Limits brute-force and resource-exhaustion attacks. |
| Resources | Set limits on body size, and set server timeouts. | Bounds the cost of each request. |
| Dependencies | Run `npm audit` regularly, commit the lockfile, and update promptly. | Most vulnerabilities in a Node.js application reside in dependencies. |
| Cross-origin access | Enable cross-origin resource sharing (CORS) only for named origins, with the `cors` middleware. | A wildcard origin on an authenticated API exposes it to every website. |

The removal of regular expressions from route paths in Express 5 is itself a security measure. Regular expressions with nested repetition can take exponential time on crafted input, a defect called **regular-expression denial of service** (ReDoS), and a framework that converts path strings into regular expressions is exposed to it. Applications remain responsible for the regular expressions in their own validation code.

> [!CAUTION]
> **Trusting forwarded headers.** Setting `trust proxy` to `true`, or to a number larger than the actual proxy count, lets a client choose the address that `req.ip` reports. Rate limits, audit logs, and allow lists that depend on `req.ip` are then ineffective.

### Performance and deployment

An Express application runs JavaScript on a single thread per Node.js process, and the event loop handles many concurrent connections as long as no handler blocks it. Four practices follow from this property.

1. Never use synchronous variants of file, crypto, or compression functions in a request path, and move CPU-heavy work to a worker thread or to a separate service.
2. Run several processes to use all cores, with a process manager, the Node.js `cluster` module, or several container replicas behind a load balancer. Each process holds its own memory, so state shared between requests (sessions, caches, rate-limit counters) belongs in an external store.
3. Set `NODE_ENV=production`, and let the reverse proxy compress responses and serve static assets.
4. Handle `SIGTERM` by stopping the acceptance of connections with `server.close()`, allowing in-flight requests to finish, and exiting. Orchestrators send this signal before replacing a container, and ignoring it drops requests during every deployment.

Logging should be structured (one JSON object per line) and carry a request identifier, which the example project assigns in a middleware. A health endpoint such as `/health` lets a load balancer or orchestrator decide whether to route traffic to an instance.

### Testing

A test of an Express application can send real HTTP requests to an instance bound to an ephemeral port (port 0), which makes the test independent of the machine's port usage. The built-in Node.js test runner (`node --test`) and the global `fetch` function suffice, and the example project uses them without any additional dependency. Libraries such as `supertest` offer a more compact syntax for the same approach. Tests should cover, for every route, the success case, the validation failure, the missing-resource case, and one authorization failure where authorization applies, and they should assert the status code and the shape of the body.

## Migrating from Express 4 to Express 5

Express 5 is intentionally conservative: it removes deprecated interfaces, tightens security, and adds promise support. Applications that avoided deprecated methods often migrate with few changes. The official migration guide lists every difference, and codemods exist for the mechanical ones (`npx codemod@latest @expressjs/v5-migration-recipe`).

| Area | Express 4 | Express 5 |
| --- | --- | --- |
| Minimum Node.js | Older versions accepted | 18 or later |
| Wildcard | `app.get('/*', fn)` | `app.get('/*splat', fn)`, or `'/{*splat}'` to include the root path; `req.params.splat` is an array |
| Optional parameter | `/:file.:ext?` | `/:file{.:ext}` |
| Regular expressions in paths | `/:id(\\d+)`, `/[a\|b]/x` | Not supported; validate in code, or list alternatives in an array |
| Rejected promise in a handler | Not handled; required `.catch(next)` | Forwarded to the error handler automatically |
| `req.body` without a parser | `{}` | `undefined` |
| `req.query` | Writable; `extended` parser | Getter; `simple` parser by default |
| `express.urlencoded` `extended` | `true` | `false` |
| `express.static` dotfiles | Served | Ignored by default, including hidden directories |
| `res.status(code)` | Any value | Integers from 100 to 999 only |
| `res.redirect(url, status)` | Accepted | Use `res.redirect(status, url)` |
| `res.redirect('back')` | Accepted | Use `res.redirect(req.get('Referrer') \|\| '/')` |
| `res.json(obj, status)`, `res.send(body, status)` | Accepted | Use `res.status(status).json(obj)` |
| `res.sendfile`, `app.del`, `req.param()` | Deprecated | Removed; use `sendFile`, `app.delete`, and `req.params`, `req.query`, or `req.body` |
| `app.listen` startup errors | Thrown | Passed to the callback |
| `req.host` | Without the port | Includes the port |
| Debug namespaces | `express:router*` | `router*` (requires 5.1 or later) |

A practical migration proceeds in five steps: upgrade Node.js to a supported line; run the application on the latest Express 4 release with deprecation warnings visible and fix them; apply the codemods; install `express@5` and rewrite the route paths that fail at registration; and run the test suite, adding tests for the behaviors in the table that the application relies on. The route registration errors appear at startup, so a path incompatibility cannot remain hidden until a request arrives.

## When to use and when not to use

Express is a **minimal** framework, and the trade-offs derive from that property.

| Use Express when | Prefer another approach when |
| --- | --- |
| The service is a JSON API or a server-rendered site of small to medium size. | The team wants a prescribed architecture with dependency injection, modules, and conventions; a structured framework such as NestJS (which can run on Express or Fastify) provides these. |
| The team knows JavaScript and wants a gentle learning curve. | Throughput per core, built-in schema validation, or request-lifecycle hooks are primary requirements; Fastify is designed around them. |
| A large choice of mature middleware and tutorials is valuable. | The code must run on edge runtimes or in several JavaScript runtimes; frameworks written on web-standard `Request` and `Response` objects, such as Hono, are portable, while Express depends on Node.js APIs. |
| The application sits behind a proxy and the logic is straightforward. | The product is a full-stack React or similar application whose routing, rendering, and data loading are handled by a meta-framework. |
| A prototype must exist in an hour and may later be hardened. | A batteries-included server framework with an object-relational mapper, authentication, and an administration interface is wanted; frameworks such as Laravel or Django provide these in other languages. |

Express does not by itself provide validation, authentication, database access, background jobs, or an API specification. Each must be chosen and integrated, and the cost of that integration grows with the size of the team. Two weaknesses are structural: the framework offers no standard for organizing code, so consistency depends on conventions that the team writes down, and error handling depends on the registration order of middleware, so a misplaced `app.use` changes behavior silently.

## Hello World+

The Hello World+ is a small notes API that touches each major concept once: application construction, middleware, a router, `router.param`, body parsing, validation, asynchronous handlers, error-handling middleware, Express 5 path syntax, content negotiation, static files, graceful shutdown, and tests. The code is in [`examples/express/`](../../examples/express/README.md).

**Prerequisites:** Node.js 22 or later and npm. The project depends on `express` 5.3.0 only.

**Steps:**

1. Install and start the application:

   ```bash
   cd examples/express
   npm install
   npm start
   ```

2. In a second terminal, create and read a note:

   ```bash
   curl -i -X POST localhost:3000/api/notes \
     -H 'Content-Type: application/json' -d '{"text":"first note"}'
   curl localhost:3000/api/notes/1
   ```

3. Provoke each error path and observe the single error format:

   ```bash
   curl -i -X POST localhost:3000/api/notes -H 'Content-Type: application/json' -d '{"text":""}'   # 422
   curl -i localhost:3000/api/notes/abc                                                            # 400
   curl -i localhost:3000/no-such-route                                                            # 404
   ```

4. Try the Express 5 path syntax and content negotiation:

   ```bash
   curl localhost:3000/api/echo/a/b/c            # {"segments":["a","b","c"]}
   curl localhost:3000/api/files/report.pdf      # name "report", ext "pdf"
   curl -H 'Accept: text/plain' localhost:3000/api/greeting
   ```

5. Stop the server with Ctrl+C and observe the graceful shutdown message, then run the tests:

   ```bash
   npm test
   ```

**Expected output** of the first request (the identifier and timestamp differ):

```text
HTTP/1.1 201 Created
X-Request-Id: 6f1c2c9e-...
Location: /api/notes/1
Content-Type: application/json; charset=utf-8

{
  "id": 1,
  "text": "first note",
  "createdAt": "2026-12-10T04:30:20.274Z"
}
```

The test command ends with eleven passing tests.

| Concept | Where to read more |
| --- | --- |
| `createApp` and `server.js` separation | "Project structure" |
| Request log middleware, `express.json`, `express.static` | "Middleware" and "Request data" |
| `router.param`, `Router`, mounting | "Routing" |
| `HttpError`, final handlers, rejected promises | "Error handling" |
| `*splat` and `{.:ext}` | "Path patterns in Express 5" |
| `res.format` | "Content negotiation" |
| Signal handling | "Performance and deployment" |

## Quick reference

### Application skeleton

```js
import express from 'express';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);                 // only behind exactly one proxy

app.use(express.json({ limit: '100kb' })); // parsers and cross-cutting middleware first
app.use('/api/things', thingsRouter);      // routers
app.use((req, res, next) => next(new HttpError(404, 'Not found'))); // fallback
app.use((err, req, res, next) => { /* format the error */ });       // error handler last

const server = app.listen(3000, (error) => { if (error) throw error; });
```

### Routing syntax

| Intent | Pattern |
| --- | --- |
| Parameter | `/users/:id` |
| Optional segment | `/users/:id{/posts}` |
| Optional extension | `/files/:name{.:ext}` |
| Named wildcard | `/assets/*path` |
| Wildcard including the root | `/{*path}` |
| Several paths | `['/a/:x', '/b/:x']` |
| Escape a reserved character | `\\?` |

### Request and response cheat sheet

| Task | Code |
| --- | --- |
| Read a path parameter | `req.params.id` |
| Read a query value | `req.query.page` |
| Read a header | `req.get('Authorization')` |
| Read a JSON body safely | `req.body?.field` |
| Send JSON with a status | `res.status(201).json(obj)` |
| Send no content | `res.sendStatus(204)` |
| Redirect | `res.redirect(303, '/done')` |
| Send a file | `res.sendFile('report.pdf', { root: '/srv/files' })` |
| Set a header | `res.set('Cache-Control', 'no-store')` |
| Signal an error | `throw err`, or `next(err)` |
| Skip the rest of a route | `next('route')` |

### Status code choices for an API

| Situation | Code |
| --- | --- |
| Resource created | 201 with `Location` |
| Success without body | 204 |
| Malformed syntax or unparsable JSON | 400 |
| Not authenticated | 401 |
| Authenticated but not permitted | 403 |
| Unknown resource or route | 404 |
| Valid syntax, invalid content | 422 |
| Conflict with current state | 409 |
| Rate limit exceeded | 429 |
| Unexpected failure | 500 |

### Commands

| Purpose | Command |
| --- | --- |
| Install the current release | `npm install express` |
| Install a specific major version | `npm install "express@5"` |
| Show the installed version | `npm ls express` |
| Check for vulnerable dependencies | `npm audit` |
| Run tests with the built-in runner | `node --test` |
| Enable debug output of the router | `DEBUG=express:*,router,router:* node src/server.js` |
| Production mode | `NODE_ENV=production node src/server.js` |

## Best practices and pitfalls

| Recommendation | Reason |
| --- | --- |
| Build the application in a function and start it elsewhere. | Tests can bind it to an ephemeral port, and the entry point stays minimal. |
| Register middleware deliberately: parsers and security first, routes next, fallback and error handler last. | Order is behavior; a handler placed before its dependencies fails in ways that are hard to see. |
| Use `async` handlers and throw errors, relying on Express 5 to forward rejections. | Removes the wrapper code that Express 4 required, and prevents unhandled rejections in the request path. |
| Register one final error handler that logs unexpected errors and returns a generic message. | Prevents the leakage of stack traces and internal messages, and fixes the error format in one place. |
| Validate every input at the boundary and return 400 or 422 with a consistent body. | Handlers then work with data of a known shape, and clients receive actionable errors. |
| Set explicit limits on body size and server timeouts. | Bounds the resources that one client can consume. |
| Pin `express` to a minor range and commit the lockfile, and run `npm audit` in continuous integration. | Reproducible builds; vulnerabilities are found before deployment. |
| Keep handlers thin and place logic in plain functions. | Logic is testable without HTTP and reusable. |
| Terminate TLS at the proxy, set `trust proxy` to the exact hop count, and use `helmet`. | Correct client addresses and protocol, and secure default headers. |
| Handle `SIGTERM` with a graceful close. | Avoids dropped requests during deployments. |

Common mistakes:

- **A middleware that never calls `next()` and never responds.** The request hangs until the client times out. Every code path must end the response or call `next`.
- **Sending two responses.** A second `res.send` after a response was sent raises the error "Cannot set headers after they are sent". A typical cause is a missing `return` after an early response (`return res.status(400).json(...)`), which is unnecessary when the handler throws instead.
- **Error-handling middleware with three parameters.** Express then treats it as ordinary middleware and never calls it with an error.
- **Registering the error handler before the routes.** Errors raised in later routes are not delivered to it.
- **Building paths from user input.** A value such as `../../etc/passwd` passed to `res.sendFile` or `fs` reads files outside the intended directory; `sendFile` with the `root` option resists traversal, and any custom file access must resolve and check the final path.
- **Assuming `req.body` exists.** In Express 5 it is `undefined` when no parser matched the content type, so a handler that destructures it throws a `TypeError`.
- **Copying Express 4 route patterns.** `'/*'`, `'/:id?'`, and inline regular expressions fail at registration in Express 5.
- **Keeping state in process memory in a multi-process deployment.** Each process sees a different copy; use an external store.
- **Using `cors()` with the default wildcard on an API that uses cookies or credentials.** Name the permitted origins.

## Decision guide

| Question | Guidance |
| --- | --- |
| Express 4 or 5 for a new project? | Express 5. It is the `latest` release and the recommended line; Express 4 is in maintenance. |
| Upgrade an existing Express 4 application? | Yes, on the schedule of other maintenance work. The migration is usually small, and the project has signaled that Express 4 will reach end of life. Where an upgrade is impossible, plan for a commercial extended-support arrangement or accept the risk explicitly. |
| Layer-based or feature-based layout? | Feature-based once the application has more than a few resources; layer-based for a small application or a teaching project. |
| Hand-written validation or a schema library? | Hand-written for a handful of short inputs; a schema library when the same shapes are reused, documented, or typed. |
| Sessions or tokens for authentication? | Server-side sessions for browser applications served from one origin; tokens for clients that are not browsers or for service-to-service calls. Both need the cookie and transport measures in "Security". |
| One process or several? | Several, for availability and to use all cores, with shared state moved out of memory. |

## Glossary

| Term | Definition |
| --- | --- |
| Middleware | A function `(req, res, next)` that processes a request, ends the response, or passes control onward. |
| Route | The combination of an HTTP method, a path pattern, and handlers. |
| Router | An isolated collection of middleware and routes that can be mounted on a path. |
| Handler | The function that produces the response for a route. |
| Error-handling middleware | A function with the signature `(err, req, res, next)` that runs after an error is signaled. |
| Reverse proxy | A server in front of the application that terminates TLS and forwards requests. |
| ReDoS | Regular-expression denial of service: input crafted to make a regular expression run for an excessive time. |
| Idempotent | Describing an operation that has the same effect when repeated; `PUT` and `DELETE` are idempotent by definition. |
| CORS | Cross-origin resource sharing: the browser mechanism that lets a server permit requests from other origins. |

## Related topics

- Depends on: Node.js (planned; no document exists yet)
- Used with: REST APIs (planned; no document exists yet)

Further relations, for example with MongoDB and the Cloudflare Workers document, are recorded in the registry and will be linked as those documents are written.

## Resources

| Resource | Type | Best for | Level |
| --- | --- | --- | --- |
| [Express documentation](https://expressjs.com/) | Official reference | Guides, the API reference for versions 4 and 5, and the changelog | All |
| [Upgrade to Express v5](https://expressjs.com/en/guide/migrating-5) | Official guide | Every removed interface and changed behavior, with replacements and codemods | Intermediate |
| [Production best practices: security](https://www.expressjs.com/en/advanced/best-practice-security.html) | Official guide | The project's security recommendations for deployed applications | Intermediate |
| [Express 5.1 and the support schedule](https://expressjs.com/en/blog/2025-03-31-v5-1-latest-release) | Official announcement | The release phases, the proposed schedule for versions 4 and 5, and the changes in 5.1 | Intermediate |
| [Express repository](https://github.com/expressjs/express) | Source and release notes | Reading the source, issues, and release notes of each version | Advanced |
| [Node.js release schedule](https://nodejs.org/en/about/releases/) | Official reference | Choosing a supported Node.js line | All |

## Action items

- [ ] Run the six-line application from "Installing and a first application" and confirm that `curl localhost:3000` returns `Hello, World`. Expected outcome: the three objects `app`, `req`, and `res` can each be named from memory.
- [ ] Add a middleware that logs the method, path, and duration of each request, then move it after a route and observe the difference. Expected outcome: a statement of why order determines behavior.
- [ ] Run `examples/express`, then add a `PUT /api/notes/:id` route with validation and a test. Expected outcome: all tests pass, and an invalid body returns 422 in the common error format.
- [ ] Write a route that fails on purpose inside an `async` handler, and confirm that the error handler receives it without any `.catch(next)`. Expected outcome: the response is the generic 500 body, and the stack trace appears only in the log.
- [ ] Take three route definitions from an Express 4 tutorial (a wildcard, an optional parameter, and a regular-expression constraint) and rewrite them in Express 5 syntax. Expected outcome: the routes register without error and match the same requests.
- [ ] Place the example behind a local reverse proxy, then compare `req.ip` and `req.protocol` with and without `trust proxy`. Expected outcome: a written explanation of the spoofing risk of an over-broad setting.
- [ ] Apply the security table to the example: add `helmet`, a rate limit on the `POST` route, and a restrictive CORS configuration, with a test for each. Expected outcome: three new tests pass, and the response carries the additional security headers.
