import { createApp } from './app.js';

const port = Number(process.env.PORT) || 3000;
const app = createApp({ log: (line) => console.log(line) });

// In Express 5, startup errors such as EADDRINUSE reach this callback instead of being thrown.
const server = app.listen(port, (error) => {
  if (error) {
    console.error(error);
    process.exit(1);
  }
  console.log(`Listening on http://localhost:${server.address().port}`);
});

// Graceful shutdown: stop accepting connections, let in-flight requests finish.
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    console.log(`${signal} received, closing the server`);
    server.close(() => process.exit(0));
    server.closeIdleConnections();
  });
}
