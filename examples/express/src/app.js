import express from 'express';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';

/** An error that carries an HTTP status and a safe, client-visible message. */
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/** A deliberately small in-memory store with an asynchronous interface. */
function createStore() {
  const notes = new Map();
  let nextId = 1;
  return {
    async list(limit) {
      return [...notes.values()].slice(0, limit);
    },
    async get(id) {
      return notes.get(id);
    },
    async create(text) {
      const note = { id: nextId++, text, createdAt: new Date().toISOString() };
      notes.set(note.id, note);
      return note;
    },
    async remove(id) {
      return notes.delete(id);
    },
  };
}

/** Application-level middleware: assigns a request identifier and logs the outcome. */
function requestLog(log) {
  return (req, res, next) => {
    req.id = randomUUID();
    res.setHeader('X-Request-Id', req.id);
    const started = process.hrtime.bigint();
    res.on('finish', () => {
      const ms = Number(process.hrtime.bigint() - started) / 1e6;
      log(`${req.id} ${req.method} ${req.originalUrl} ${res.statusCode} ${ms.toFixed(1)}ms`);
    });
    next();
  };
}

function notesRouter(store) {
  const router = express.Router();

  // Runs once per request for any route that declares :id.
  router.param('id', (req, res, next, value) => {
    const id = Number(value);
    if (!Number.isInteger(id) || id < 1) {
      return next(new HttpError(400, 'The note identifier must be a positive integer.'));
    }
    req.noteId = id;
    next();
  });

  router.get('/', async (req, res) => {
    const limit = Math.min(Number(req.query.limit) || 20, 100);
    res.json(await store.list(limit));
  });

  router.get('/:id', async (req, res) => {
    const note = await store.get(req.noteId);
    if (!note) throw new HttpError(404, 'Note not found.');
    res.json(note);
  });

  router.post('/', async (req, res) => {
    const text = req.body?.text; // req.body is undefined when no body was parsed (Express 5)
    if (typeof text !== 'string' || text.trim() === '' || text.length > 500) {
      throw new HttpError(422, 'The field "text" must be a non-empty string of at most 500 characters.');
    }
    const note = await store.create(text.trim());
    res.status(201).location(`${req.baseUrl}/${note.id}`).json(note);
  });

  router.delete('/:id', async (req, res) => {
    if (!(await store.remove(req.noteId))) throw new HttpError(404, 'Note not found.');
    res.sendStatus(204);
  });

  return router;
}

/**
 * Builds the application without starting it, so that tests can bind it to any port.
 * @param {{ log?: (line: string) => void }} [options]
 */
export function createApp({ log = () => {} } = {}) {
  const app = express();
  const store = createStore();

  app.disable('x-powered-by');
  app.set('json spaces', 2);

  app.use(requestLog(log));
  app.use(express.json({ limit: '100kb' }));
  app.use(express.static(fileURLToPath(new URL('../public', import.meta.url))));

  app.get('/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/notes', notesRouter(store));

  // Express 5 path syntax: a wildcard must be named, and it yields an array of segments.
  app.get('/api/echo/*splat', (req, res) => {
    res.json({ segments: req.params.splat });
  });

  // Express 5 path syntax: braces mark an optional part (Express 4 used a trailing "?").
  app.get('/api/files/:name{.:ext}', (req, res) => {
    res.json({ name: req.params.name, ext: req.params.ext ?? null });
  });

  // Content negotiation: the same resource in two representations.
  app.get('/api/greeting', (req, res) => {
    res.format({
      'text/plain': () => res.send('Hello, World+'),
      'application/json': () => res.json({ message: 'Hello, World+' }),
      default: () => res.status(406).send('Not Acceptable'),
    });
  });

  // Reached only when no earlier route or middleware handled the request.
  app.use((req, res, next) => {
    next(new HttpError(404, `No route for ${req.method} ${req.path}.`));
  });

  // The four-parameter signature identifies error-handling middleware.
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    const status = Number.isInteger(err.status) ? err.status : 500;
    if (status >= 500) log(`${req.id} ERROR ${err.stack}`);
    const message = status < 500 ? err.message : 'Internal Server Error';
    res.status(status).json({ error: { status, message, requestId: req.id } });
  });

  return app;
}
