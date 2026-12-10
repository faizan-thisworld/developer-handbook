export function TodoItem({ todo, onToggle, onRemove }) {
  return (
    <li className={todo.done ? 'done' : undefined}>
      <label>
        <input type="checkbox" checked={todo.done} onChange={() => onToggle(todo.id)} />
        {todo.text}
      </label>
      <button type="button" aria-label={`Remove ${todo.text}`} onClick={() => onRemove(todo.id)}>
        Remove
      </button>
    </li>
  );
}
