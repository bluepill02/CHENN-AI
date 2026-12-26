import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import App from './App';

let mockAuthState: { user: any; loading: boolean } = { user: null, loading: false };

vi.mock('./components/auth/SupabaseAuthProvider', () => ({
  SupabaseAuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useAuth: () => mockAuthState,
}));

vi.mock('./services/LocationService', () => ({
  LocationProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useLocation: () => ({ currentLocation: { area: 'Mylapore', pincode: '600004' } }),
}));

vi.mock('./services/LanguageService', () => ({
  LanguageProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock('./services/AnalyticsService.ts', () => ({
  AnalyticsService: { initialize: vi.fn() },
}));

vi.mock('./components/AnalyticsTracker.tsx', () => ({
  AnalyticsTracker: () => null,
}));

vi.mock('./components/auth/AuthScreen', () => ({
  AuthScreen: () => <div data-testid="auth-screen">Auth Screen</div>,
}));

vi.mock('./components/auth/LocationSetupScreen', () => ({
  LocationSetupScreen: () => <div data-testid="location-setup-screen">Location Setup</div>,
}));

vi.mock('./components/MainApp', () => ({
  MainApp: () => <div data-testid="main-app">Main App</div>,
}));

describe('App routing and auth gate', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders AuthScreen when user is signed out', () => {
    mockAuthState = { user: null, loading: false };
    render(<App />);
    expect(screen.getByTestId('auth-screen')).toBeInTheDocument();
  });

  it('renders LocationSetupScreen when signed in without user_pincode', () => {
    mockAuthState = { user: { id: 'u1' }, loading: false };
    render(<App />);
    expect(screen.getByTestId('location-setup-screen')).toBeInTheDocument();
  });

  it('renders MainApp immediately without LocationSetupScreen flash when user_pincode exists', () => {
    localStorage.setItem('user_pincode', '600004');
    mockAuthState = { user: { id: 'u1' }, loading: false };
    render(<App />);
    expect(screen.queryByTestId('location-setup-screen')).not.toBeInTheDocument();
    expect(screen.getByTestId('main-app')).toBeInTheDocument();
  });
});
