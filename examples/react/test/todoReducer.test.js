import { describe, expect, it } from 'vitest';
import { filterTodos, todoReducer } from '../src/todoReducer.js';

describe('todoReducer', () => {
  it('adds a todo without modifying the previous state', () => {
    const before = [];
    const after = todoReducer(before, { type: 'added', id: 1, text: 'Write' });
    expect(after).toEqual([{ id: 1, text: 'Write', done: false }]);
    expect(before).toEqual([]);
  });

  it('toggles, removes, and clears completed items', () => {
    let todos = [
      { id: 1, text: 'a', done: false },
      { id: 2, text: 'b', done: true },
    ];
    todos = todoReducer(todos, { type: 'toggled', id: 1 });
    expect(todos.map((t) => t.done)).toEqual([true, true]);
    todos = todoReducer(todos, { type: 'removed', id: 2 });
    expect(todos).toHaveLength(1);
    expect(todoReducer(todos, { type: 'cleared' })).toEqual([]);
  });

  it('rejects unknown actions', () => {
    expect(() => todoReducer([], { type: 'nope' })).toThrow('Unknown action');
  });

  it('filters', () => {
    const todos = [
      { id: 1, done: false },
      { id: 2, done: true },
    ];
    expect(filterTodos(todos, 'open')).toHaveLength(1);
    expect(filterTodos(todos, 'done')).toHaveLength(1);
    expect(filterTodos(todos, 'all')).toHaveLength(2);
  });
});
