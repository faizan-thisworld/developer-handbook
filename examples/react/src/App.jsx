import { Suspense, useActionState, useEffect, useReducer, useRef, useState } from 'react';
import { ThemeProvider, useTheme } from './ThemeContext.jsx';
import { TodoItem } from './TodoItem.jsx';
import { Tip } from './Tip.jsx';
import { todoReducer, filterTodos } from './todoReducer.js';
import { useLocalStorage } from './useLocalStorage.js';

const FILTERS = ['all', 'open', 'done'];

function Board() {
  const { theme, toggle } = useTheme();
  const [stored, setStored] = useLocalStorage('hello-react-todos', []);
  const [todos, dispatch] = useReducer(todoReducer, stored);
  const [filter, setFilter] = useState('all');
  const nextId = useRef(Math.max(0, ...stored.map((t) => t.id)) + 1);

  // Persist after every change; the Effect depends on the data it reads.
  useEffect(() => setStored(todos), [todos, setStored]);

  // Derived data is computed during rendering, not stored in state.
  const visible = filterTodos(todos, filter);
  const remaining = todos.filter((t) => !t.done).length;

  useEffect(() => {
    document.title = `Hello React (${remaining} open)`;
  }, [remaining]);

  // React 19 form Action: the function receives the previous state and the submitted FormData.
  const [error, submitAction] = useActionState((previous, formData) => {
    const text = String(formData.get('text') ?? '').trim();
    if (text === '') return 'Enter some text.';
    dispatch({ type: 'added', id: nextId.current++, text });
    return null;
  }, null);

  return (
    <main className={`app ${theme}`}>
      <h1>Hello React</h1>
      <button type="button" onClick={toggle}>
        Theme: {theme}
      </button>

      <form action={submitAction}>
        <label>
          New task <input name="text" autoComplete="off" />
        </label>
        <button type="submit">Add</button>
        {error && <p role="alert">{error}</p>}
      </form>

      <div role="group" aria-label="Filter">
        {FILTERS.map((name) => (
          <button key={name} type="button" aria-pressed={filter === name} onClick={() => setFilter(name)}>
            {name}
          </button>
        ))}
      </div>

      <ul>
        {visible.map((todo) => (
          <TodoItem
            key={todo.id}
            todo={todo}
            onToggle={(id) => dispatch({ type: 'toggled', id })}
            onRemove={(id) => dispatch({ type: 'removed', id })}
          />
        ))}
      </ul>
      <p>{remaining} open</p>
      <button type="button" onClick={() => dispatch({ type: 'cleared' })}>
        Clear completed
      </button>

      <Suspense fallback={<p>Loading tip...</p>}>
        <Tip />
      </Suspense>
    </main>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <Board />
    </ThemeProvider>
  );
}
