import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { HelmetProvider } from 'react-helmet-async';
import { ProfileScreen } from './ProfileScreen';
import { ProfileService } from '../services/ProfileService';

const mockSetLanguage = vi.fn();

vi.mock('../services/ProfileService', () => ({
  ProfileService: {
    getProfile: vi.fn(),
    getProfileStats: vi.fn(),
    updateProfile: vi.fn(),
  },
}));

vi.mock('../services/LocationService', () => ({
  useLocation: () => ({
    currentLocation: { area: 'Mylapore', pincode: '600004' },
    setLocationModalOpen: vi.fn(),
    previousLocations: [],
  }),
}));

vi.mock('../services/LanguageService', () => ({
  useLanguage: () => ({
    language: 'en',
    setLanguage: mockSetLanguage,
    t: (_k: string, fallback?: string) => fallback || _k,
  }),
}));

const mockProfileUser = { id: 'user-1', email: 'karthik@chennai.in' };
const mockSignOut = vi.fn();

vi.mock('./auth/SupabaseAuthProvider', () => ({
  useAuth: () => ({
    user: mockProfileUser,
    signOut: mockSignOut,
  }),
}));

vi.mock('./BackgroundAnimations', () => ({
  ProfileScreenBackground: () => <div />,
}));

vi.mock('./AchievementBadges', () => ({
  AchievementBadges: () => <div />,
}));

function renderProfile() {
  return render(
    <HelmetProvider>
      <ProfileScreen />
    </HelmetProvider>
  );
}

describe('ProfileScreen flow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    (ProfileService.getProfile as any).mockResolvedValue({
      id: 'user-1',
      full_name: 'Karthik',
      area: 'Mylapore',
      bio: 'Filter coffee fan',
      language: 'en',
      share_location: true,
    });
    (ProfileService.getProfileStats as any).mockResolvedValue({
      postsCount: 2,
      ridesShared: 1,
      eventsJoined: 3,
      trustScore: 4.2,
    });
  });

  it('sends null when clearing bio in Edit Profile', async () => {
    (ProfileService.updateProfile as any).mockResolvedValue({
      id: 'user-1',
      full_name: 'Karthik',
      area: 'Mylapore',
      bio: null,
      language: 'en',
      share_location: true,
    });

    renderProfile();

    await waitFor(() => {
      expect(screen.getByText('Karthik')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Edit profile', hidden: true }));

    const bioInput = screen.getByDisplayValue('Filter coffee fan');
    fireEvent.change(bioInput, { target: { value: '   ' } });
    fireEvent.click(screen.getByRole('button', { name: /Save Changes/i }));

    await waitFor(() => {
      expect(ProfileService.updateProfile).toHaveBeenCalledWith(
        'user-1',
        expect.objectContaining({ bio: null })
      );
    });
  });
});
