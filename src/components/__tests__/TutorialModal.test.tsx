import { beforeAll, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { DriveAuthBar } from '../DriveAuthBar';

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function close() {
    this.open = false;
  };
  Element.prototype.scrollIntoView = vi.fn();
});

describe('Tutorial popup', () => {
  it('opens from the TUTORIAL button, toggles consent screen UI tabs, and closes', () => {
    render(
      <DriveAuthBar
        isConnected={false}
        isConnecting={false}
        authError={null}
        credentials={{ clientId: '', apiKey: '', appId: '' }}
        onConnect={vi.fn()}
        onDisconnect={vi.fn()}
        onCredentialsChange={vi.fn()}
      />,
    );

    const tutorialBtn = screen.getByRole('button', { name: /TUTORIAL/i });
    fireEvent.click(tutorialBtn);

    const heading = screen.getByRole('heading', {
      name: /Tonverter Setup & Usage Tutorial/i,
    });
    expect(heading).toBeVisible();

    expect(screen.getByText(/What You Will Get at the End/i)).toBeInTheDocument();
    expect(screen.getByText(/Troubleshooting Common Errors/i)).toBeInTheDocument();

    // Switch Part 4 tab from New UI to Classic UI
    fireEvent.click(screen.getByRole('button', { name: /Classic UI/i }));
    expect(screen.getByText(/Page 4 \(Summary\):/i)).toBeInTheDocument();

    // Close tutorial
    fireEvent.click(screen.getByRole('button', { name: 'Close tutorial' }));
    const dialog = heading.closest('dialog');
    expect(dialog).not.toBeNull();
    expect(dialog?.open).toBe(false);
  });
});
