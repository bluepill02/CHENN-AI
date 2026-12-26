import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { LocationSetupScreen } from './LocationSetupScreen';
import { supabase } from '../../services/supabaseClient';

vi.mock('./SupabaseAuthProvider', () => ({
  useAuth: () => ({ user: { id: 'user-1' } }),
}));

vi.mock('../../services/supabaseClient', () => ({
  supabase: {
    from: vi.fn(),
  },
}));

vi.mock('../BackgroundAnimations', () => ({
  AuthScreenBackground: () => <div />,
}));

vi.mock('react-confetti', () => ({
  default: () => null,
}));

describe('LocationSetupScreen flow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('rejects non-Chennai pincodes', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => [
        {
          Status: 'Success',
          PostOffice: [{ Name: 'Connaught Place', District: 'New Delhi', State: 'Delhi', Block: 'ND', Country: 'India' }],
        },
      ],
    } as Response);

    const onComplete = vi.fn();
    render(<LocationSetupScreen onComplete={onComplete} />);

    const inputs = screen.getAllByRole('textbox');
    fireEvent.paste(inputs[0], {
      clipboardData: { getData: () => '110001' },
    });

    await waitFor(() => {
      expect(screen.getByText(/available only for Chennai/i)).toBeInTheDocument();
    });
    expect(onComplete).not.toHaveBeenCalled();
  });

  it('verifies Chennai pincode, saves to profiles and localStorage, and calls onComplete', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => [
        {
          Status: 'Success',
          PostOffice: [{ Name: 'Mylapore', District: 'Chennai', State: 'Tamil Nadu', Block: 'Mylapore', Country: 'India' }],
        },
      ],
    } as Response);

    const upsertMock = vi.fn().mockResolvedValue({ error: null });
    (supabase.from as any).mockReturnValue({ upsert: upsertMock });

    const onComplete = vi.fn();
    render(<LocationSetupScreen onComplete={onComplete} />);

    const inputs = screen.getAllByRole('textbox');
    fireEvent.paste(inputs[0], {
      clipboardData: { getData: () => '600004' },
    });

    await waitFor(() => {
      expect(screen.getByText(/Mylapore/i)).toBeInTheDocument();
    });

    const form = inputs[0].closest('form')!;
    fireEvent.submit(form);

    await waitFor(
      () => {
        expect(localStorage.getItem('user_pincode')).toBe('600004');
        expect(onComplete).toHaveBeenCalled();
      },
      { timeout: 3000 }
    );
  });
});
