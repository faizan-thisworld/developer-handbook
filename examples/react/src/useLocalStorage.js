import { useEffect, useState } from 'react';

/** A custom Hook: reusable stateful logic that persists a value in localStorage. */
export function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const stored = localStorage.getItem(key);
      return stored === null ? initialValue : JSON.parse(stored);
    } catch {
      return initialValue; // storage unavailable or content invalid
    }
  });

  // An Effect synchronizes React state with an external system (here, the browser storage).
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* storage may be full or blocked; the in-memory state still works */
    }
  }, [key, value]);

  return [value, setValue];
}
