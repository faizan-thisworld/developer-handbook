# Hello World+: Express

## Goal

Run a small notes API that touches each major concept of Express once, and read it beside the document [Express](../../docs/03-runtimes-frameworks/express.md). The project is deliberately broad and shallow: the document explains each concept in depth.

## Prerequisites

- Node.js 22 or later and npm. The project was run and tested on Node.js 22.23.5 with npm 10.9.9.
- Express 5.3.0, installed from `package-lock.json` by `npm install`. It is the only dependency.
- `curl` for the manual steps. The tests need no additional tool.

## Steps

```bash
npm install     # install the locked dependency
npm start       # start the server on port 3000 (set PORT to change it)
npm test        # run the tests with the built-in Node.js test runner
```

With the server running, in a second terminal:

```bash
curl -i -X POST localhost:3000/api/notes -H 'Content-Type: application/json' -d '{"text":"first note"}'
curl localhost:3000/api/notes/1
curl -i -X POST localhost:3000/api/notes -H 'Content-Type: application/json' -d '{"text":""}'
curl -i localhost:3000/api/notes/abc
curl -i localhost:3000/no-such-route
curl localhost:3000/api/echo/a/b/c
curl localhost:3000/api/files/report.pdf
curl -H 'Accept: text/plain' localhost:3000/api/greeting
```

| Endpoint | Purpose |
| --- | --- |
| `GET /health` | Liveness check. |
| `GET /api/notes?limit=` | List notes. |
| `POST /api/notes` | Create a note (validated, returns 201 and `Location`). |
| `GET /api/notes/:id`, `DELETE /api/notes/:id` | Read or delete a note; the identifier is validated in `router.param`. |
| `GET /api/echo/*splat` | Express 5 named wildcard; returns the matched segments. |
| `GET /api/files/:name{.:ext}` | Express 5 optional part. |
| `GET /api/greeting` | Content negotiation with `res.format`. |
| `GET /` | A static page served by `express.static`. |

## Expected output

The first request returns (the identifier and timestamp differ):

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

Every failure uses one body shape, for example for the unknown route:

```json
{
  "error": {
    "status": 404,
    "message": "No route for GET /no-such-route.",
    "requestId": "..."
  }
}
```

`npm test` ends with `# tests 11`, `# pass 11`, and `# fail 0`. Stopping the server with Ctrl+C prints `SIGINT received, closing the server`.

## Concepts touched

| Concept | Where to read more |
| --- | --- |
| Separation of `createApp` and `listen` | Section "Project structure" |
| Middleware order, logging, `express.json`, `express.static` | Sections "Middleware" and "Request data" |
| `Router`, mounting, `router.param` | Section "Routing" |
| Validation and the error format | Sections "Request data" and "Error handling" |
| Rejected promises reaching the error handler | Section "Error handling" |
| `*splat`, `{.:ext}` | Section "Path patterns in Express 5" |
| `res.format` | Section "Content negotiation" |
| Signal handling | Section "Performance and deployment" |
| Tests on an ephemeral port | Section "Testing" |

## Next steps

Work through the Action items at the end of the document. The in-memory store is intentionally trivial; replacing it with a database module is the natural extension once the document on the relevant database exists.
