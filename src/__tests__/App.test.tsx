import { describe, expect, it, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { App } from '../App';

describe('Clue Detective Card UI Integration', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('completes setup, toggles Modern edition, marks starting hand, activates Peek Guard, and persists state', () => {
    render(<App />);

    // Verify setup screen renders with Classic default (Mrs. White in starting hand list)
    expect(screen.getByText('Clue Detective Card')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Mrs. White' })).toBeInTheDocument();

    // Switch to Modern (Dr. Orchid replaces Mrs. White in starting hand list)
    fireEvent.click(screen.getByRole('button', { name: /Modern/i }));
    expect(screen.getByRole('button', { name: 'Dr. Orchid' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Mrs. White' })).not.toBeInTheDocument();

    // Select Miss Scarlett and Candlestick into My Starting Hand
    fireEvent.click(screen.getByRole('button', { name: /Miss Scarlett/i }));
    fireEvent.click(screen.getByRole('button', { name: /Candlestick/i }));
    expect(screen.getByText('2 SELECTED')).toBeInTheDocument();

    // Verify Share QR Code / Install App modal opens from setup screen
    fireEvent.click(screen.getByRole('button', { name: /Share QR Code \/ Install App/i }));
    expect(screen.getByText(/Invite Players & Install App/i)).toBeInTheDocument();
    expect(screen.getByAltText(/QR code for Clue Detective Card/i)).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText(/Close share and install modal/i));

    // Start the game
    fireEvent.click(screen.getByRole('button', { name: /Open Detective Card/i }));

    // Confidential Envelope Bar shows 5/6 Suspects, 5/6 Weapons, 9/9 Rooms remaining
    expect(screen.getAllByText('5/6')).toHaveLength(2);
    expect(screen.getByText('9/9')).toBeInTheDocument();

    // Test Peek Guard Privacy Screen
    fireEvent.click(screen.getByLabelText(/Activate Peek Guard/i));
    expect(screen.getByText('Confidential Case File')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Tap to Reveal Notebook/i }));
    expect(screen.queryByText('Confidential Case File')).not.toBeInTheDocument();

    // Open Log Suggestion modal and log Turn #1
    fireEvent.click(screen.getByRole('button', { name: /Log Suggestion/i }));
    expect(screen.getByText('Turn #1')).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole('button', { name: /No One Could Show/i }),
    );
    fireEvent.click(screen.getByRole('button', { name: /Save Turn #1/i }));

    // Since Me didn't have Colonel Mustard ( wait: default selected cards in modal were Miss Scarlett, Candlestick, Kitchen, and Kitchen was NOT in Me's hand, AND everyone else passed on Kitchen! )
    // Kitchen is now ❌ for Me AND ❌ for P2, P3, P4 -> Kitchen is SOLVED in the Confidential Envelope -> READY TO ACCUSE!
    expect(screen.getByText('READY TO ACCUSE')).toBeInTheDocument();
  });
});
