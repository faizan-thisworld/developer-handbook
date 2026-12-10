---
title: "React"
slug: react
track: 03-runtimes-frameworks
profile: framework
status: draft
versions:
  - "React 19.3.1"
  - "Vite 8.4.2 (used in the example)"
  - "Vitest 5.1.2 and React Testing Library 16.3.3 (used in the example)"
last_verified: 2026-12-10
reading_time_minutes: 40
level: beginner-to-intermediate
tags: [react, javascript, components, hooks, ui, frontend, jsx]
related:
  - slug: javascript-advanced
    relation: depends-on
  - slug: typescript
    relation: used-with
---

# React

> [!NOTE]
> **Reading time:** about 40 minutes. **Prerequisites:** working knowledge of JavaScript (functions, arrays and objects, destructuring, arrow functions, ES modules, promises) and of HTML and CSS. Node.js and npm are needed to run the examples.

## Currency

| Component | Version covered | Official release information |
| --- | --- | --- |
| React and React DOM | 19.3.1 (published 2026-10-14; the `latest` tag on npm) | [React versions](https://react.dev/versions), [React 19.3](https://react.dev/blog/2026/09/09/react-19-3) |
| Vite (example) | 8.4.2 | [Vite](https://vite.dev/) |
| Vitest, Testing Library (example) | 5.1.2 and 16.3.3 | [Vitest](https://vitest.dev/) |

Last verified: 2026-12-10.

React 19.0 was released in December 2024, 19.1 in March 2025, 19.2 in October 2025, and 19.3 in September 2026. The 19.x releases are additive: the features of each are described in the section "What changed in React 19". Version 18.3.1 remains the last release of the 18 line.

> [!WARNING]
> **Version note.** Many tutorials describe React 18 or earlier, in which class components, `forwardRef`, `<Context.Provider>`, and Create React App were common. They still work in most cases, but the current documentation at react.dev teaches function components, Hooks, and a framework or a build tool such as Vite. Create React App was officially sunset in February 2025 and is not a starting point for new projects.

## Introduction

### Learning objectives

After reading this document, the reader will be able to:

1. Explain what React is, what problem it solves, and how it differs from a framework that includes routing and data loading.
2. Build a user interface from function components, props, and JSX, and explain how React renders and updates it.
3. Manage state correctly with `useState` and `useReducer`, share it with Context, and avoid derived-state and mutation errors.
4. Use Effects only for synchronization with external systems, and write them with correct dependencies and cleanup.
5. Use the React 19 features for forms, asynchronous data, and references, and apply the Rules of React.
6. Choose a project setup, test components, and decide when to optimize.

### What React is

**React** is a JavaScript library for building user interfaces from small, reusable pieces called **components**. A **user interface** (UI) is everything a person sees and operates in an application: text, buttons, forms, lists. A component is a JavaScript function that returns a description of what should appear on screen for given inputs. Complex screens are composed by nesting components in the way HTML elements nest.

React is **declarative**. The programmer describes what the UI should look like for the current data, and React works out which changes to the browser's document are necessary. In an **imperative** approach (for example, plain DOM programming), the programmer instead writes the individual steps that find elements and modify them, and must keep those steps consistent as the application grows. The declarative approach removes a whole category of defects in which the screen and the data disagree.

React is a library, not a complete framework. It provides rendering, state, and composition. It does not include routing, data fetching, forms with validation, or a build system. These parts come from the ecosystem or from a framework built on React, which is the reason for the section on project setup below.

### Where React fits

React runs in three main places. In the browser it is paired with `react-dom` and renders to the document. On the server it can produce HTML in advance (server rendering) and, with a supporting framework, run **Server Components** that execute only on the server. On mobile devices it is paired with React Native, which renders native interface elements instead of HTML (a separate document in this handbook). The component model, Hooks, and rules are the same in all three.

### A first component

A **JSX** expression is a syntax extension that looks like HTML inside JavaScript; a build tool translates it into ordinary function calls. A component is a function whose name begins with a capital letter:

```jsx
function Greeting({ name }) {
  return <h1>Hello, {name}</h1>;
}

export default function App() {
  return (
    <main>
      <Greeting name="World" />
    </main>
  );
}
```

The curly braces insert a JavaScript expression into the markup. The element `<Greeting name="World" />` calls the function with an object of **props** (properties), here `{ name: 'World' }`. The application is attached to the page with a few lines:

```jsx
import { createRoot } from 'react-dom/client';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(<App />);
```

## Concept map

```mermaid
flowchart LR
  JSX["JSX"] --> COMP["Components"]
  COMP --> PROPS["Props (inputs)"]
  COMP --> STATE["State (memory)"]
  STATE --> RENDER["Render"]
  PROPS --> RENDER
  RENDER --> COMMIT["Commit to the DOM"]
  COMMIT --> EFFECTS["Effects (synchronize with outside)"]
  EFFECTS -. "set state" .-> STATE
  EVENTS["Event handlers"] -. "set state" .-> STATE
  CTX["Context"] --> COMP
  HOOKS["Hooks"] --- STATE
  HOOKS --- EFFECTS
  HOOKS --- CTX
  SUSP["Suspense and use"] --> RENDER
```

## Core concepts

### Components and JSX

A component must be **pure** with respect to rendering: for the same props, state, and context it returns the same JSX, and it does not change anything that existed before it started rendering. This property is what allows React to render a component more than once, to pause rendering, or to discard a render without visible effects. Section "The Rules of React" states the consequences.

JSX differs from HTML in a few ways that cause most beginner errors.

| Aspect | HTML | JSX |
| --- | --- | --- |
| Attribute names | `class`, `for`, `tabindex` | `className`, `htmlFor`, `tabIndex` (camelCase) |
| Closing | Some tags are self-closing implicitly (`<br>`) | Every tag must be closed (`<br />`) |
| Root | Any number of siblings | One root element, or a fragment `<>...</>` |
| Style | A string | An object: `style={{ color: 'red' }}` |
| Expressions | Not available | `{expression}` in content and attribute values |
| Booleans and empty values | Attribute presence | `{false}`, `null`, `undefined` render nothing |

Conditional content uses ordinary JavaScript: the conditional operator, `&&`, or an early `return`. A caution applies to `&&`: the expression `{count && <List />}` renders the number `0` when `count` is zero, because `0` is a renderable value. The comparison `{count > 0 && <List />}` avoids the defect.

### Props

**Props** are the inputs of a component, passed as attributes and received as one object. Data flows in one direction, from parent to child. A component must treat its props as read-only: a child that needs to change a value receives a function from the parent (a callback prop) and calls it.

```jsx
function Counter({ label, onIncrement, step = 1 }) {
  return <button onClick={() => onIncrement(step)}>{label}</button>;
}
```

The special prop `children` holds the content nested between the tags of a component, which allows components such as layouts and cards to wrap arbitrary content. In React 19, function components also receive `ref` as an ordinary prop (see "Refs").

### State

A component cannot keep information in an ordinary local variable between renders, because the function runs again from the start each time. **State** is the memory that React preserves for a component between renders. The Hook `useState` declares a state variable and returns its current value and a function that replaces it and requests a new render.

```jsx
import { useState } from 'react';

function Likes() {
  const [count, setCount] = useState(0);
  return <button onClick={() => setCount(count + 1)}>Likes: {count}</button>;
}
```

Four properties of state account for most of the behavior that surprises beginners.

1. **State is a snapshot.** During one render, the state variable has one fixed value. Calling `setCount(count + 1)` three times in one handler adds one, not three, because each call uses the same `count`. The **updater form**, `setCount((c) => c + 1)`, receives the latest pending value and gives the expected result.
2. **State is immutable.** Objects and arrays in state must be replaced, not modified. React detects a change by comparing the old and new value by identity, so `todos.push(x)` followed by `setTodos(todos)` does nothing visible. The correct forms create new values: `setTodos([...todos, x])`, `setUser({ ...user, name })`, or `todos.map(...)` and `todos.filter(...)`.
3. **State updates are batched.** React groups the updates made in one event and renders once afterward, so the DOM and any variable read after `setCount` still show the old value.
4. **State is local to a position in the tree.** Two instances of the same component have independent state. State is kept as long as the component stays at the same position with the same type, and it is discarded when the component is removed. Changing the `key` prop of a component deliberately resets its state.

**Derived data should not be stored in state.** If a value can be computed from props or other state (a filtered list, a total, a full name), it is computed during rendering. Storing it duplicates the source of truth and requires code to keep both in step, which is a frequent origin of defects.

```jsx
const visible = todos.filter((t) => !t.done); // computed on every render, no extra state
```

**Lifting state up** is the standard way to share state: when two components need the same data, the state moves to their nearest common parent, which passes the value down as props and passes callbacks for changes.

### Rendering, committing, and re-rendering

React updates the screen in three steps. **Triggering** occurs on the first render of the application and whenever a state update is requested. **Rendering** calls the components to compute the new JSX; this step must not have side effects. **Committing** applies the minimal set of changes to the document. A component renders again when its own state changes, when its parent renders, or when a context that it reads changes.

React compares the new JSX with the previous output by position, type, and key, and updates only what differs. This process is called **reconciliation**. Rendering a component is not the same as changing the document: a render that produces identical output causes no document change. Re-rendering is therefore usually inexpensive, and optimization is justified only after measurement (see "Performance").

### Events

Event handlers are functions passed to props such as `onClick`, `onChange`, and `onSubmit`. Handlers receive an event object that wraps the browser event. A handler is passed as a function, not called: `onClick={handleClick}` is correct, and `onClick={handleClick()}` runs the function during rendering.

```jsx
function SearchBox({ onSearch }) {
  const [query, setQuery] = useState('');
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault(); // prevent the browser from submitting the form
        onSearch(query);
      }}
    >
      <input value={query} onChange={(event) => setQuery(event.target.value)} />
      <button type="submit">Search</button>
    </form>
  );
}
```

An input whose value is held in state, as above, is a **controlled** component: React is the single source of truth for its value. An input that keeps its own value in the document and is read when needed (through a ref or a form submission) is **uncontrolled**. Controlled inputs suit validation on every keystroke and dependent fields. Uncontrolled inputs with form Actions (below) suit simple submissions and need less code.

### Lists and keys

Arrays are rendered with `map`. Each element returned from a list needs a **key**, a string or number that is unique among its siblings and identifies the item across renders. React uses keys to decide which item is which when the list changes, so that state and DOM elements remain attached to the correct data.

```jsx
<ul>
  {todos.map((todo) => (
    <TodoItem key={todo.id} todo={todo} />
  ))}
</ul>
```

The key must come from the data (a database identifier, for example). An array index is acceptable only for lists that never reorder, insert, or delete items; otherwise the state of an item can move to a different item. A random key generated during rendering, such as `Math.random()`, is wrong because it changes on every render and forces React to recreate every element.

### Effects

Rendering must be free of side effects, but applications need to interact with systems outside React: a server connection, a timer, the browser title, a third-party widget. An **Effect**, declared with `useEffect`, runs after the commit and **synchronizes** the component with such a system.

```jsx
import { useEffect } from 'react';

function ChatRoom({ roomId }) {
  useEffect(() => {
    const connection = createConnection(roomId);
    connection.connect();
    return () => connection.disconnect(); // cleanup
  }, [roomId]); // dependencies
  return <h1>Room {roomId}</h1>;
}
```

The Effect has three parts. The **setup** function connects. The **cleanup** function, returned from the setup, disconnects; React runs it before the next setup and when the component is removed. The **dependency array** lists every reactive value (props, state, and values computed from them) that the setup reads, and React runs the Effect again when one of them changes. An omitted dependency produces stale values, and the lint rule in `eslint-plugin-react-hooks` reports it. The array `[]` means that the Effect uses no reactive values and runs once per mount, and omitting the array runs the Effect after every render.

In development, Strict Mode runs each Effect twice on mount (setup, cleanup, setup) to expose missing cleanup. This is a diagnostic and does not occur in production.

> [!IMPORTANT]
> **Effects are not lifecycle callbacks.** Thinking "run this when the component mounts" leads to defects. The correct question is which external system the component must stay synchronized with, and which values describe that synchronization. Many uses of Effects are unnecessary: computing a value from state belongs in the render, responding to a click belongs in the event handler, and resetting state when a prop changes is done with a `key`. The documentation page "You Might Not Need an Effect" explains each case.

Fetching data in an Effect is a frequent pattern, and it has well-known weaknesses: a slow earlier response can overwrite a later one (a race condition), nothing caches the result, and requests start only after the component has rendered, which delays the page. A minimal safe version uses an `AbortController` and a cleanup:

```jsx
useEffect(() => {
  const controller = new AbortController();
  fetch(`/api/users/${id}`, { signal: controller.signal })
    .then((r) => r.json())
    .then(setUser)
    .catch((error) => {
      if (error.name !== 'AbortError') setError(error);
    });
  return () => controller.abort();
}, [id]);
```

For anything beyond a simple case, a data library (for example TanStack Query) or the data-loading features of a framework are preferable, because they provide caching, deduplication, retries, and loading states.

React 19.2 added `useEffectEvent`, which extracts non-reactive logic from an Effect (for example, reading the latest theme inside a connection callback) so that the value does not need to be listed as a dependency. It is meant for logic that is truly an event, not as a way to silence the dependency lint rule.

### Refs

A **ref**, created with `useRef`, is a mutable box whose `.current` property React preserves between renders and whose change does not trigger a render. Refs hold values that are not part of the display (a timer identifier) and references to DOM elements for operations that React does not express declaratively, such as focusing an input or measuring size.

```jsx
function SearchField() {
  const inputRef = useRef(null);
  return (
    <>
      <input ref={inputRef} />
      <button onClick={() => inputRef.current.focus()}>Focus</button>
    </>
  );
}
```

Refs must not be read or written during rendering, except for lazy initialization, because that makes the output depend on something React does not track. In React 19, a function component accepts `ref` as a normal prop, so `forwardRef` is no longer needed for new code. A ref callback may return a cleanup function, which React calls when the element is removed.

### Context

Passing data through many layers of components as props (prop drilling) becomes tedious for values such as the current user or theme. **Context** makes a value available to every component below a provider without passing it explicitly.

```jsx
const ThemeContext = createContext('light');

function App() {
  return (
    <ThemeContext value="dark">   {/* React 19: the context is the provider */}
      <Page />
    </ThemeContext>
  );
}

function Button() {
  const theme = useContext(ThemeContext); // or use(ThemeContext)
  return <button className={theme}>OK</button>;
}
```

Every component that reads a context re-renders when the provided value changes. A provider that passes a new object on every render (`value={{ user, logout }}`) therefore re-renders all consumers on each parent render. Context suits values that change rarely (theme, locale, the authenticated user). Frequently changing state shared by many components is usually better kept in a dedicated state library or split into several contexts.

### Reducers

When a state object has several fields that change together, or the next state depends on several kinds of events, `useReducer` centralizes the transitions in a **reducer**, a pure function `(state, action) => newState`.

```jsx
function todoReducer(todos, action) {
  switch (action.type) {
    case 'added':   return [...todos, { id: action.id, text: action.text, done: false }];
    case 'toggled': return todos.map((t) => (t.id === action.id ? { ...t, done: !t.done } : t));
    case 'removed': return todos.filter((t) => t.id !== action.id);
    default: throw new Error(`Unknown action: ${action.type}`);
  }
}

const [todos, dispatch] = useReducer(todoReducer, []);
dispatch({ type: 'toggled', id: 3 });
```

A reducer is a plain function, which makes it testable without rendering (the example project tests its reducer directly). The choice between `useState` and `useReducer` is one of convenience: `useState` for independent values, `useReducer` for related values with named transitions.

### Custom Hooks

A **Hook** is a function whose name begins with `use` and that may call other Hooks. A **custom Hook** extracts stateful logic from a component so that several components can share it, while each caller receives its own independent state. Custom Hooks share logic, not state.

```jsx
function useOnlineStatus() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);
  return online;
}
```

### Forms and Actions

React 19 introduced **Actions**: functions, often asynchronous, that are passed to a form or run inside a **transition** (a state update that React treats as non-urgent and can interrupt). React tracks the pending state, errors, and the form reset around an Action.

| API | Purpose |
| --- | --- |
| `<form action={fn}>` | The function receives the submitted `FormData`; an uncontrolled form is reset automatically after success. |
| `useActionState(fn, initialState)` | Returns the latest result of the Action, a function to pass as `action`, and a pending flag. |
| `useFormStatus()` | Lets a component inside a form (for example a submit button) read whether the form is pending. |
| `useOptimistic(value)` | Shows an expected result immediately while the request is in progress, and reverts if it fails. |
| `useTransition()` | Starts an Action manually and reports the pending state. |

```jsx
const [error, submitAction, isPending] = useActionState(async (previous, formData) => {
  const result = await saveName(formData.get('name'));
  return result.ok ? null : result.message;
}, null);

return (
  <form action={submitAction}>
    <input name="name" />
    <button disabled={isPending}>Save</button>
    {error && <p role="alert">{error}</p>}
  </form>
);
```

### Suspense, `use`, and error boundaries

**Suspense** lets a component declare that it is not ready, and lets a parent show a fallback in the meantime. The boundary is written with `<Suspense fallback={...}>`, and the fallback appears while any component inside is waiting for code, data, or a resource.

The function `use`, introduced in React 19, reads a promise or a context during rendering. When given a pending promise, it suspends the component until the promise settles. Unlike other Hooks, `use` may be called conditionally. The promise must be created outside the render or by a library or framework that caches it; a promise created inside a component is new on every render and suspends forever.

```jsx
const tipPromise = fetchTip();          // created once, outside rendering

function Tip() {
  return <p>{use(tipPromise)}</p>;
}

<Suspense fallback={<p>Loading...</p>}>
  <Tip />
</Suspense>
```

An **error boundary** catches errors thrown while rendering its children and shows an alternative interface instead of leaving the page blank. It is still written as a class component with `static getDerivedStateFromError`, or obtained from the `react-error-boundary` package. Error boundaries do not catch errors in event handlers, in asynchronous code outside rendering, or on the server; those use `try` and `catch`. React 19 adds the root options `onCaughtError` and `onUncaughtError` for reporting.

React 19.2 added `<Activity>`, which hides part of the interface while preserving its state and deferring its updates, an alternative to unmounting. React 19.3 made `<ViewTransition>` (animations driven by the browser's View Transition API) and refs on fragments stable.

### The Rules of React

The behavior of React, including Strict Mode, concurrent rendering, and the optional compiler, depends on a small set of rules.

| Rule | Meaning |
| --- | --- |
| Components and Hooks are pure | Rendering produces the same output for the same inputs, and does not modify variables, objects, or the document that existed before it began. |
| React calls components and Hooks | Components are used as JSX elements, never called as functions; Hooks are not passed around as values. |
| Rules of Hooks: top level only | Call Hooks at the top level of a component or custom Hook, never in conditions, loops, nested functions, or after an early `return`. The exception is `use`. |
| Rules of Hooks: from React functions only | Call Hooks only from components and custom Hooks. |
| Props, state, and values read from Hooks are immutable | Replace values; never modify them in place. |

The Hook order requirement exists because React associates state with Hooks by the order of calls in each render. A Hook inside a condition changes that order between renders and corrupts the association. Side effects belong in event handlers or Effects, never in the render body.

### Performance

React is fast enough for most interfaces without special effort, and most performance problems come from rendering too much work, not from React itself. The common tools are listed below, in the order in which they should be considered.

| Tool | Purpose | Note |
| --- | --- | --- |
| Moving state down | Keep state in the lowest component that needs it, so fewer components re-render. | Free and effective. |
| Passing `children` | A component that receives content as `children` does not re-render the content when its own state changes. | Free. |
| `memo(Component)` | Skips re-rendering when props are unchanged. | Ineffective if props are new objects or functions on every render. |
| `useMemo`, `useCallback` | Cache a computed value or function between renders. | Use after measuring, or to keep a stable identity for `memo` and Effects. |
| Virtualization | Render only the visible rows of a long list. | Libraries exist for this. |
| `useTransition`, `useDeferredValue` | Keep input responsive by treating a heavy update as interruptible. | Concurrency features. |
| React Compiler | Inserts memoization automatically at build time. | See below. |

The **React Compiler** reached version 1.0 in October 2025. It is a build-time plugin that analyzes components and inserts the equivalent of `memo`, `useMemo`, and `useCallback` automatically, which makes most manual memoization unnecessary for code that follows the Rules of React. It is installed as `babel-plugin-react-compiler`; with `@vitejs/plugin-react` 6 and later it is configured through `@rolldown/plugin-babel` and the `reactCompilerPreset` helper, as described in the installation guide. The ESLint rules in the `recommended-latest` preset of `eslint-plugin-react-hooks` report code that the compiler cannot optimize. Applications adopt it by enabling the plugin and fixing the reported violations incrementally; it is optional.

Measuring comes before optimizing. The React Developer Tools profiler shows which components render and why, and the browser's performance panel shows the cost. Since React 19.2, custom tracks in the Chrome performance panel show scheduler and component activity.

### Project setup

React does not include a build tool, so a new project begins with a choice. The official guide at react.dev recommends starting new applications with a **framework**, because routing, data loading, code splitting, and server rendering are needed by almost every real application. It names Next.js (App Router), React Router, and Expo (for native applications), and also lists TanStack Start and RedwoodSDK. These frameworks can be used for client-only single-page applications and static sites, so choosing one does not require a server. The same guide describes building from scratch with a build tool such as Vite, Parcel, or Rsbuild for developers who have unusual constraints, want to learn the fundamentals, or want to assemble their own tooling.

| Approach | Command or tool | Suited to |
| --- | --- | --- |
| Framework: Next.js | `npx create-next-app@latest` | Applications that need server rendering, Server Components, and an integrated back end. |
| Framework: React Router | `npx create-react-router@latest` | Applications built around routing and data loading, with a Vite-based toolchain. |
| Build tool: Vite | `npm create vite@latest` and the React template | Learning, client-only applications, widgets embedded in other pages, and custom setups. |
| Expo | `npx create-expo-app@latest` | Native mobile applications (see React Native). |

The example project of this document uses Vite, because it exposes the fundamentals of React without a framework's conventions. The basic files are `index.html` with a root element, `src/main.jsx` that calls `createRoot`, and `vite.config.js` with the React plugin. Vite 8 requires Node.js 20.19 or later, or 22.12 or later.

### TypeScript

React is used with TypeScript in most professional projects. Files that contain JSX use the extension `.tsx`, and the packages `@types/react` and `@types/react-dom` provide the types. Props are described with an interface or type alias, and state generics are usually inferred (`useState<User | null>(null)` is written when the initial value does not show the type). The TypeScript document of this handbook covers the language; the React-specific point is that typed props turn the component contract into something the compiler checks.

### Testing

The conventional approach tests components the way a user experiences them: render, find elements by role and accessible name, interact, and assert on what appears. **React Testing Library** implements this approach, and `@testing-library/user-event` simulates realistic interaction. Vitest (or Jest) runs the tests in a simulated browser environment such as jsdom.

```jsx
it('adds a task', async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.type(screen.getByLabelText('New task'), 'Learn React');
  await user.click(screen.getByRole('button', { name: 'Add' }));
  expect(await screen.findByText('Learn React')).toBeTruthy();
});
```

Queries by role and label double as a check of accessibility, since an element that cannot be found by role is often also unusable with assistive technology. Logic that does not need rendering, such as reducers and utility functions, is tested directly as plain functions. A browser-level test tool covers whole flows; it complements and does not replace component tests.

## What changed in React 19

React 19.0 removed several long-deprecated interfaces and added the features described above. The table lists the changes most likely to affect existing code.

| Area | Before | React 19 |
| --- | --- | --- |
| Forwarding a ref | `forwardRef` wrapper | `ref` is a regular prop of function components |
| Providing context | `<Context.Provider value>` | `<Context value>`; the `.Provider` form is planned for deprecation |
| Asynchronous form handling | Manual pending, error, and reset state | Actions with `useActionState`, `useFormStatus`, and `useOptimistic` |
| Reading a promise or context in render | Not possible in render | `use(resource)`, callable conditionally |
| Document metadata | A third-party head manager | `<title>`, `<meta>`, and `<link>` rendered in components are hoisted to the head |
| Ref callbacks | Called with `null` on removal | May return a cleanup function |
| Error reporting | Limited control over how caught errors are reported | Root options `onCaughtError`, `onUncaughtError`, `onRecoverableError` |
| `ReactDOM.useFormState` | Canary name | Replaced by `useActionState` |

The official React 19 upgrade guide lists the removed APIs (for example, legacy context and string refs), and code that avoided deprecated APIs in React 18.3 upgrades with few changes. React 19.2 and 19.3 add `<Activity>`, `useEffectEvent`, stable `<ViewTransition>`, fragment refs, and `browser()` for opting a component out of server rendering, and they do not require migration work.

## When to use and when not to use

| Use React when | Prefer another approach when |
| --- | --- |
| The interface is highly interactive and state changes often (dashboards, editors, forms, collaborative tools). | The site is mostly static content; plain HTML, or a static site generator with little JavaScript, loads faster and costs less to maintain. |
| Components will be reused and composed across a large application or several teams. | Only a few small interactions are needed; a short script or a small library such as Alpine.js or htmx is simpler. |
| A large ecosystem, many available developers, and long-term stability matter. | The team wants a complete, opinionated framework with routing, forms, and dependency injection in one package; Angular provides this. |
| The same skills should carry over to mobile through React Native. | Fine-grained reactivity without a re-rendering model is the priority; frameworks such as Solid or Svelte use a compile-time or signal-based approach. |
| Server rendering and streaming are needed through a framework built on React. | The page must be indexed reliably and fast with no JavaScript budget; a server-rendered template with little client code is sufficient. |

React imposes costs that should be accepted knowingly: a build step, a JavaScript payload that every visitor downloads (about 70 kilobytes compressed for the example application, mostly React itself), a mental model that includes rendering rules and Effects, and the need to choose and combine routing, data, and styling solutions.

## Hello World+

The Hello World+ is a small task board that touches each major concept once: components and props, state and a reducer, a controlled filter, a form Action with `useActionState`, lists and keys, Effects, a custom Hook that persists data, Context, `use` with Suspense, derived data, and tests at two levels. The code is in [`examples/react/`](../../examples/react/README.md).

**Prerequisites:** Node.js 20.19 or later, or 22.12 or later, and npm. The example was run on Node.js 22.23.5.

**Steps:**

1. Install the locked dependencies and start the development server:

   ```bash
   cd examples/react
   npm install
   npm run dev
   ```

2. Open the address printed by Vite (by default `http://localhost:5173`). Add several tasks, mark one as done, switch the filter between `all`, `open`, and `done`, toggle the theme, and reload the page to confirm that the tasks persist.
3. Submit the form with an empty field and observe the validation message, which is the state returned by the form Action.
4. Read `src/App.jsx` beside the sections of this document named in the table below, then run the tests and a production build:

   ```bash
   npm test
   npm run build
   ```

**Expected output** of `npm test` (durations differ):

```text
 Test Files  2 passed (2)
      Tests  11 passed (11)
```

The build reports one HTML file, one CSS file, and one JavaScript bundle of about 220 kilobytes (about 70 kilobytes compressed).

| Concept | Where in the code | Where to read more |
| --- | --- | --- |
| Components, props, JSX | `App.jsx`, `TodoItem.jsx` | "Components and JSX", "Props" |
| State, updater functions, derived data | `App.jsx` | "State" |
| Reducer | `todoReducer.js` | "Reducers" |
| Lists and keys | `App.jsx` | "Lists and keys" |
| Effects with dependencies | `App.jsx`, `useLocalStorage.js` | "Effects" |
| Custom Hook | `useLocalStorage.js` | "Custom Hooks" |
| Context | `ThemeContext.jsx` | "Context" |
| Form Action | `App.jsx` | "Forms and Actions" |
| `use` and Suspense | `Tip.jsx` | "Suspense, `use`, and error boundaries" |
| Tests | `test/` | "Testing" |

## Quick reference

### Hooks

| Hook | Use it to | Notes |
| --- | --- | --- |
| `useState` | Remember a value | Replace, never mutate; use the updater form for dependent updates. |
| `useReducer` | Manage related state with named transitions | The reducer is pure. |
| `useEffect` | Synchronize with an external system | List every reactive dependency; return a cleanup. |
| `useRef` | Hold a value or DOM node without rendering | Not for display values. |
| `useContext` / `use(Context)` | Read a context | `use` may be conditional. |
| `useMemo`, `useCallback` | Cache a value or function | Measure first, or rely on the compiler. |
| `useId` | Generate stable identifiers for accessibility attributes | Not for list keys. |
| `useTransition`, `useDeferredValue` | Mark updates as non-urgent | Keeps typing responsive. |
| `useActionState`, `useFormStatus`, `useOptimistic` | Forms and asynchronous Actions | React 19. |
| `useEffectEvent` | Read the latest values inside an Effect without depending on them | React 19.2. |
| `use` | Read a promise or context in render | React 19. |

### Patterns

| Task | Pattern |
| --- | --- |
| Conditional rendering | `{cond && <A />}`, `{cond ? <A /> : <B />}`, or an early return |
| Render a list | `items.map((i) => <Row key={i.id} {...i} />)` |
| Update an object in state | `setObj((o) => ({ ...o, field: value }))` |
| Update an array in state | `[...arr, x]`, `arr.filter(...)`, `arr.map(...)` |
| Reset a component's state | Change its `key` |
| Share state between siblings | Lift it to the common parent |
| Avoid prop drilling | Context, or composition with `children` |
| Run code after render | `useEffect` with dependencies and cleanup |
| Stop a form from reloading the page | `event.preventDefault()` in `onSubmit`, or use `action` |
| Fragment without a wrapper element | `<>...</>` |

### Commands

| Purpose | Command |
| --- | --- |
| New Vite project | `npm create vite@latest` |
| Install React | `npm install react react-dom` |
| Show installed versions | `npm ls react react-dom` |
| Development server | `npm run dev` |
| Production build | `npm run build` |
| Tests (example project) | `npm test` |
| Lint Hooks rules | `npm install -D eslint-plugin-react-hooks@latest` |

## Best practices and pitfalls

| Recommendation | Reason |
| --- | --- |
| Keep components small and focused, and extract a component when a section has its own state or is repeated. | Small components are easier to test, name, and reuse. |
| Keep state minimal and compute everything else during rendering. | A single source of truth cannot become inconsistent. |
| Place state in the lowest common parent that needs it. | Limits re-rendering and keeps data flow readable. |
| Never mutate props, state, or context values. | React relies on identity changes to detect updates. |
| Use stable identifiers from the data as keys. | Preserves the correct state and DOM per item. |
| Use Effects only to synchronize with external systems, with full dependencies and a cleanup. | Prevents stale values, leaks, and duplicated work. |
| Prefer event handlers over Effects for responses to user actions. | The cause of the work is known in a handler. |
| Install and obey `eslint-plugin-react-hooks`. | The rules cannot be verified by inspection in a large code base. |
| Use semantic HTML and label every control; test with role queries. | Accessibility defects are most economical to fix when the markup is written. |
| Measure before applying `memo` or `useMemo`, or adopt the compiler. | Premature memoization adds complexity and often has no effect. |
| Let a framework or data library own server data, caching, and routing. | Hand-written Effects reimplement them with defects. |
| Wrap large sections in error boundaries and Suspense boundaries. | A failure or a slow load affects a section, not the whole page. |

Common mistakes:

- **Mutating state.** `items.push(x); setItems(items)` does not re-render, because the array identity is unchanged.
- **Reading state right after setting it.** The variable still holds the value of the current render; use the next value that was computed, or an Effect that depends on the state.
- **Calling a Hook conditionally**, or after an early `return`, which changes the order of Hooks between renders and raises an error.
- **Missing or wrong dependencies in an Effect**, producing stale data or an endless loop. An endless loop commonly arises from an object or function created during rendering and listed as a dependency, or from an Effect that sets state which is also its dependency.
- **Using the index as a key** in a list that can reorder, so that input text or checkbox state appears on the wrong row.
- **Calling a component as a function** (`Greeting({ name })`) instead of rendering it (`<Greeting name={name} />`), which breaks the Hook association.
- **Creating a promise during rendering** and passing it to `use`, which suspends on every render.
- **Storing a copy of a prop in state** (`useState(props.value)`), which ignores later changes to the prop. Either use the prop directly or reset the state with a `key`.
- **Defining a component inside another component.** A new function identity on each render makes React treat it as a new component type and discard its state.
- **Forgetting the cleanup of a subscription or timer**, which becomes visible under Strict Mode as duplicated events.
- **Inserting raw HTML with `dangerouslySetInnerHTML`** from user data without sanitizing it, which permits cross-site scripting. React escapes ordinary text content automatically, and this property is lost with that prop.

## Decision guide

| Question | Guidance |
| --- | --- |
| Framework or plain Vite for a new application? | A framework when the application has several routes, needs server rendering, or loads data on navigation. Plain Vite for learning, a widget inside another site, or an application that is deliberately client-only and small. |
| `useState` or `useReducer`? | `useState` for independent values; `useReducer` when several values change together or transitions deserve names. |
| Props, Context, or a state library? | Props first; Context for rarely changing values needed deep in the tree; a state library when many distant components share frequently changing state. |
| Controlled or uncontrolled form? | Controlled when values are validated or used while typing; uncontrolled with a form Action when only the submitted result matters. |
| Effect or event handler? | Event handler when a user action causes the work; Effect when the component must stay synchronized with an outside system. |
| Fetch in an Effect or use a library? | A library or framework for production code; an Effect with `AbortController` only for a simple case. |
| Memoize manually or use the compiler? | Prefer the compiler when the project can adopt it, and keep manual memoization for measured cases and for stabilizing Effect dependencies. |
| Class or function components? | Function components; classes remain supported, and an error boundary is the main remaining reason to write one. |

## Glossary

| Term | Definition |
| --- | --- |
| Component | A function that accepts props and returns JSX describing part of the interface. |
| JSX | A syntax extension that writes markup inside JavaScript and is compiled to function calls. |
| Props | The read-only inputs that a parent passes to a component. |
| State | Memory that React preserves for a component between renders. |
| Hook | A function beginning with `use` that lets a component use React features. |
| Effect | Code that runs after commit to synchronize a component with an external system. |
| Reconciliation | The comparison of the new and previous output to determine the minimal document changes. |
| Key | A value that identifies a list item across renders. |
| Controlled component | A form element whose value is held in React state. |
| Context | A mechanism that supplies a value to all components below a provider. |
| Suspense | A boundary that shows a fallback while descendants are not ready. |
| Action | A function, possibly asynchronous, run in a transition or passed to a form. |
| Strict Mode | A development-only wrapper that re-runs rendering and Effects to expose impure code. |
| Server Component | A component that runs only on the server and sends its output to the client. |

## Related topics

- Depends on: JavaScript, advanced (planned; no document exists yet)
- Used with: TypeScript (planned; no document exists yet)

React Native extends React and is planned as a separate document.

## Resources

| Resource | Type | Best for | Level |
| --- | --- | --- | --- |
| [React documentation](https://react.dev/learn) | Official tutorial and reference | Learning the model in order, and looking up every API | All |
| [Rules of React](https://react.dev/reference/rules) | Official reference | The purity and Hook rules that all tooling assumes | Intermediate |
| [React v19](https://react.dev/blog/2024/12/05/react-19) | Official release post | Actions, `use`, `ref` as a prop, metadata, and other 19.0 features | Intermediate |
| [React 19.3](https://react.dev/blog/2026/09/09/react-19-3) | Official release post | `<ViewTransition>`, fragment refs, and `browser()` | Intermediate |
| [Creating a React App](https://react.dev/learn/creating-a-react-app) | Official guide | The recommended frameworks and the from-scratch path | Beginner |
| [React versions](https://react.dev/versions) | Official reference | The release history, changelogs, and archived documentation per major | All |

## Action items

- [ ] Write a `Greeting` component that takes `name` and `excited` props and renders conditionally. Expected outcome: it renders correctly for `excited` set to `true`, `false`, and omitted.
- [ ] Build a counter with two buttons, then add a third that calls `setCount(count + 1)` three times and another that uses the updater form. Expected outcome: a written explanation of why the first adds one and the second adds three.
- [ ] Run `examples/react`, then change the key of the list items to the array index and reorder or delete items while one checkbox is checked. Expected outcome: observation of the checked state attaching to the wrong item, and restoration of the correct key.
- [ ] Add a task counter to the page title using an Effect, then remove its dependency array and observe the behavior. Expected outcome: the ability to say how often the Effect runs in each case.
- [ ] Add a cleanup to an Effect that starts an interval, and verify under Strict Mode that only one interval is active. Expected outcome: a stable count that increases once per interval.
- [ ] In `Tip.jsx`, move the promise inside the component, observe the failure, and restore it outside. Expected outcome: an explanation of why the promise must outlive a single render.
- [ ] Extend the example with a "Due date" field using a form Action and a `useOptimistic` update, and add one reducer test and one component test. Expected outcome: all tests pass, and the new item appears immediately while the Action is pending.
- [ ] Enable `eslint-plugin-react-hooks` in the example and fix every report. Expected outcome: a clean lint run and a list of the dependency errors that the rule found.
