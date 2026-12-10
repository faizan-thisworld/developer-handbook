import { describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../src/App.jsx';

async function add(user, text) {
  const input = screen.getByLabelText('New task');
  // user-event tracks the typed value itself and does not observe the reset that React performs
  // after a form Action, so the field is cleared explicitly before typing.
  await user.clear(input);
  await user.type(input, text);
  await user.click(screen.getByRole('button', { name: 'Add' }));
  // React resets an uncontrolled form after the Action completes; wait for that before typing again.
  await screen.findByText(text);
  await waitFor(() => expect(screen.getByLabelText('New task').value).toBe(''));
}

describe('App', () => {
  it('adds a task through the form Action and resets the form', async () => {
    const user = userEvent.setup();
    render(<App />);
    await add(user, 'Learn React');
    expect(await screen.findByText('Learn React')).toBeTruthy();
    expect(screen.getByLabelText('New task').value).toBe('');
    expect(screen.getByText('1 open')).toBeTruthy();
  });

  it('shows a validation message for empty input', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Add' }));
    expect((await screen.findByRole('alert')).textContent).toBe('Enter some text.');
  });

  it('toggles a task, filters, and updates the document title', async () => {
    const user = userEvent.setup();
    render(<App />);
    await add(user, 'One');
    await add(user, 'Two');
    await user.click(screen.getByRole('checkbox', { name: 'One' }));
    expect(screen.getByText('1 open')).toBeTruthy();
    expect(document.title).toBe('Hello React (1 open)');

    await user.click(screen.getByRole('button', { name: 'open' }));
    expect(screen.queryByText('One')).toBeNull();
    expect(screen.getByText('Two')).toBeTruthy();
  });

  it('removes a task and clears completed tasks', async () => {
    const user = userEvent.setup();
    render(<App />);
    await add(user, 'Alpha');
    await add(user, 'Beta');
    await user.click(screen.getByRole('button', { name: 'Remove Alpha' }));
    expect(screen.queryByText('Alpha')).toBeNull();
    await user.click(screen.getByRole('checkbox', { name: 'Beta' }));
    await user.click(screen.getByRole('button', { name: 'Clear completed' }));
    expect(screen.queryByText('Beta')).toBeNull();
  });

  it('persists tasks in localStorage', async () => {
    const user = userEvent.setup();
    const first = render(<App />);
    await add(user, 'Remember me');
    first.unmount();
    render(<App />);
    expect(await screen.findByText('Remember me')).toBeTruthy();
  });

  it('toggles the theme through context', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Theme: light' }));
    expect(screen.getByRole('button', { name: 'Theme: dark' })).toBeTruthy();
  });

  it('resolves the Suspense boundary using use()', async () => {
    render(<App />);
    expect(await screen.findByText(/Keep components small/)).toBeTruthy();
  });
});
