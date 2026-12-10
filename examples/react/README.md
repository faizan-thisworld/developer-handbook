# Hello World+: React

## Goal

Run a small task board that touches each major concept of React once, and read its code beside the document [React](../../docs/03-runtimes-frameworks/react.md). The project is deliberately broad and shallow: the document explains each concept in depth.

## Prerequisites

- Node.js 20.19 or later, or 22.12 or later (the requirement of Vite 8), and npm. The project was run and tested on Node.js 22.23.5 with npm 10.9.9.
- Locked dependencies, installed by `npm install`: React and React DOM 19.3.1, Vite 8.4.2, `@vitejs/plugin-react` 6.3.1, Vitest 5.1.2, jsdom 31.0.1, and React Testing Library 16.3.3 with `user-event` 14.6.14.

## Steps

```bash
npm install     # install the locked dependencies
npm run dev     # development server, by default at http://localhost:5173
npm test        # unit and component tests with Vitest
npm run build   # production build into dist/
npm run preview # serve the production build locally
```

In the browser: add tasks, mark one as done, switch the filter (`all`, `open`, `done`), toggle the theme, submit the form empty to see the validation message, and reload to confirm that the tasks persist.

| File | Content |
| --- | --- |
| `src/main.jsx` | Creates the root and renders `<App />` in Strict Mode. |
| `src/App.jsx` | State, reducer, derived data, Effects, form Action, list rendering, Suspense. |
| `src/TodoItem.jsx` | A presentational component with callback props. |
| `src/todoReducer.js` | A pure reducer and a filter function. |
| `src/useLocalStorage.js` | A custom Hook that persists state. |
| `src/ThemeContext.jsx` | A context with a provider and a consumer Hook. |
| `src/Tip.jsx` | `use` reading a promise inside a Suspense boundary. |
| `test/` | Reducer tests and component tests with Testing Library. |

## Expected output

```text
 Test Files  2 passed (2)
      Tests  11 passed (11)
```

`npm run build` reports one HTML file, one CSS file, and one JavaScript bundle of about 220 kilobytes (about 70 kilobytes compressed).

## Concepts touched

| Concept | Where to read more |
| --- | --- |
| Components, props, JSX | Sections "Components and JSX" and "Props" |
| State, updater functions, derived data | Section "State" |
| Reducers | Section "Reducers" |
| Lists and keys | Section "Lists and keys" |
| Effects | Section "Effects" |
| Custom Hooks | Section "Custom Hooks" |
| Context | Section "Context" |
| Form Actions | Section "Forms and Actions" |
| `use` and Suspense | Section "Suspense, `use`, and error boundaries" |
| Testing | Section "Testing" |

## Notes

The form is uncontrolled and is reset by React after the Action completes. The test helper clears the field before typing, because `user-event` tracks the typed value itself and does not observe that reset; browsers are not affected.

## Next steps

Work through the Action items at the end of the document. The example does not use the React Compiler; the document explains how to add it.
