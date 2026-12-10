import { use } from 'react';

// The promise is created outside rendering and reused; creating it inside a component
// would start a new request on every render.
const tipPromise = new Promise((resolve) => {
  setTimeout(() => resolve('Keep components small and state close to where it is used.'), 50);
});

/** `use` reads the promise and suspends the component until it resolves. */
export function Tip() {
  const tip = use(tipPromise);
  return <p className="tip">Tip: {tip}</p>;
}
