import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { rokuKeypress } from '@/api/ipc';
import { useKeyboardRemote } from '@/hooks/useKeyboardRemote';
import { useOverlay } from '@/hooks/useOverlay';

vi.mock('@/api/ipc', () => ({ rokuKeypress: vi.fn(() => Promise.resolve()) }));

interface HarnessProps {
  dpad?: boolean;
  escape?: boolean;
  overlays?: (() => void)[];
}

const Overlay = ({ onClose }: { onClose: () => void }) => {
  useOverlay(true, onClose);
  return null;
};

const Harness = ({ dpad = true, escape, overlays = [] }: HarnessProps) => {
  useKeyboardRemote({ ip: '10.0.0.2', dpad, escape });
  return (
    <>
      <input aria-label="field" />
      <button type="button">button</button>
      {overlays.map((close, i) => (
        <Overlay key={i} onClose={close} />
      ))}
    </>
  );
};

const press = (key: string, init = {}) => fireEvent.keyDown(document.activeElement ?? document.body, { key, ...init });
const sent = () => vi.mocked(rokuKeypress).mock.calls.map(([, key]) => key);

describe('useKeyboardRemote', () => {
  beforeEach(() => vi.mocked(rokuKeypress).mockClear());

  it('sends keys to the active device', () => {
    render(<Harness />);
    press('ArrowUp');
    press('Escape');
    expect(sent()).toEqual(['Up', 'Back']);
    expect(rokuKeypress).toHaveBeenCalledWith('10.0.0.2', 'Up');
  });

  it('leaves typing alone', () => {
    render(<Harness />);
    screen.getByLabelText('field').focus();
    ['m', ' ', 'ArrowLeft', 'Enter', '-'].forEach(k => press(k));
    expect(sent()).toEqual([]);
  });

  it('lets a focused button keep Return and Space', () => {
    render(<Harness />);
    screen.getByRole('button').focus();
    press('Enter');
    press(' ');
    press('ArrowDown');
    expect(sent()).toEqual(['Down']);
  });

  it('gives the arrows and Return to Cover Flow', () => {
    render(<Harness dpad={false} />);
    press('ArrowLeft');
    press('Enter');
    press(' ');
    expect(sent()).toEqual(['Play']);
  });

  it('closes only the top dialog on Escape, without sending Back', () => {
    const lower = vi.fn();
    const upper = vi.fn();
    render(<Harness overlays={[lower, upper]} />);
    press('Escape');
    press('ArrowUp');
    expect(upper).toHaveBeenCalledOnce();
    expect(lower).not.toHaveBeenCalled();
    expect(sent()).toEqual([]);
  });

  it('leaves Escape alone when the window uses it, with Delete still going Back', () => {
    render(<Harness escape={false} />);
    press('Escape');
    press('Backspace');
    expect(sent()).toEqual(['Back']);
  });

  it('ignores repeats for keys that should fire once', () => {
    render(<Harness />);
    press(' ');
    press(' ', { repeat: true });
    expect(sent()).toEqual(['Play']);
  });
});
