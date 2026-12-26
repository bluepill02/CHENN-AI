import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { HelmetProvider } from 'react-helmet-async';
import { AuthScreen } from './AuthScreen';
import { supabase } from '../../services/supabaseClient';

vi.mock('../../services/supabaseClient', () => ({
  supabase: {
    auth: {
      signInWithPassword: vi.fn(),
      signUp: vi.fn(),
      signInWithOAuth: vi.fn(),
      signInWithOtp: vi.fn(),
    },
  },
}));

vi.mock('../BackgroundAnimations', () => ({
  AuthScreenBackground: () => <div data-testid="auth-bg" />,
}));

vi.mock('react-confetti', () => ({
  default: () => null,
}));

function renderAuthScreen() {
  return render(
    <HelmetProvider>
      <AuthScreen />
    </HelmetProvider>
  );
}

describe('AuthScreen flow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('toggles password visibility with accessible aria-label', () => {
    renderAuthScreen();
    const passwordInput = screen.getByLabelText('Password') as HTMLInputElement;
    const toggleBtn = screen.getByRole('button', { name: 'Show password' });

    expect(passwordInput.type).toBe('password');
    fireEvent.click(toggleBtn);
    expect(passwordInput.type).toBe('text');
    expect(screen.getByRole('button', { name: 'Hide password' })).toBeInTheDocument();
  });

  it('shows friendly network error and clears it when switching tabs', async () => {
    (supabase.auth.signInWithPassword as any).mockRejectedValue(new Error('Failed to fetch'));
    renderAuthScreen();

    fireEvent.change(screen.getByLabelText('Email Address'), { target: { value: 'a@b.com' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: '123456' } });
    const submitBtn = screen
      .getAllByRole('button', { name: /Sign In/i })
      .find((b) => b.getAttribute('type') === 'submit')!;
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/Unable to reach the authentication server/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Sign Up' }));
    await waitFor(() => {
      expect(screen.queryByText(/Unable to reach the authentication server/i)).not.toBeInTheDocument();
    });
  });

  it('switches to Magic Link mode and sends OTP', async () => {
    (supabase.auth.signInWithOtp as any).mockResolvedValue({ error: null });
    renderAuthScreen();

    fireEvent.click(screen.getByRole('button', { name: /Use Magic Link Instead/i }));
    const magicEmail = await screen.findByLabelText('Email Address');
    fireEvent.change(magicEmail, { target: { value: 'magic@chennai.in' } });
    const sendBtn = await screen.findByRole('button', { name: /Send Magic Link/i });
    fireEvent.click(sendBtn);

    await waitFor(() => {
      expect(supabase.auth.signInWithOtp).toHaveBeenCalledWith(
        expect.objectContaining({ email: 'magic@chennai.in' })
      );
      expect(screen.getByText(/Check your email for the magic link/i)).toBeInTheDocument();
    });
  });
});
