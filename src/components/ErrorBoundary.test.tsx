// A screen that throws must show a friendly message with a way back, never a blank
// page; and moving to another page starts fresh.
import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { Link, MemoryRouter, useLocation } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ScreenBoundary } from './ErrorBoundary';
import { BOUNDARY_TEXT } from './errorText';

function Broken(): never {
  throw new Error('Not a whole number of cents: "1,000"');
}

describe('the app-wide safety net', () => {
  it('shows a friendly message and a way back when a screen throws', () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <MemoryRouter initialEntries={['/kid/graphs']}>
        <ScreenBoundary>
          <Broken />
        </ScreenBoundary>
      </MemoryRouter>,
    );
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByRole('heading', { name: BOUNDARY_TEXT.title })).toBeTruthy();
    expect(screen.getByText(BOUNDARY_TEXT.body)).toBeTruthy();
    expect(screen.getByRole('button', { name: BOUNDARY_TEXT.back })).toBeTruthy();
    expect(screen.getByRole('link', { name: BOUNDARY_TEXT.home })).toBeTruthy();
    quiet.mockRestore();
  });
  it('clears the failure on another page, and leaves a working frame alone', () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    function Frame() {
      const [count, setCount] = useState(0);
      if (useLocation().pathname === '/bad') throw new Error('broken');
      return <button onClick={() => setCount(count + 1)}>Pressed {count}</button>;
    }
    render(
      <MemoryRouter initialEntries={['/a']}>
        <Link to="/b">b</Link>
        <Link to="/bad">bad</Link>
        <ScreenBoundary>
          <Frame />
        </ScreenBoundary>
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole('button'));
    fireEvent.click(screen.getByRole('link', { name: 'b' }));
    expect(screen.getByRole('button', { name: 'Pressed 1' })).toBeTruthy();
    fireEvent.click(screen.getByRole('link', { name: 'bad' }));
    expect(screen.getByRole('alert')).toBeTruthy();
    fireEvent.click(screen.getByRole('link', { name: 'b' }));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('button', { name: /Pressed/ })).toBeTruthy();
    quiet.mockRestore();
  });
  it('tells a student to tell their teacher', () => {
    expect(BOUNDARY_TEXT.body).toContain('tell your teacher what you were doing');
  });
  it('shows the screen as normal when nothing goes wrong', () => {
    render(
      <MemoryRouter>
        <ScreenBoundary>
          <p>All good</p>
        </ScreenBoundary>
      </MemoryRouter>,
    );
    expect(screen.getByText('All good')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
