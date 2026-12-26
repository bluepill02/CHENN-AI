import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { HelmetProvider } from 'react-helmet-async';
import { CommunityFeed } from './CommunityFeed';
import { PostService } from '../services/PostService';
import { LiveDataService } from '../services/LiveDataService';

vi.mock('../services/PostService', () => ({
  PostService: {
    getPosts: vi.fn(),
    createPost: vi.fn(),
    likePost: vi.fn(),
    getComments: vi.fn(),
    addComment: vi.fn(),
  },
}));

vi.mock('../services/LiveDataService', () => ({
  LiveDataService: {
    getWeather: vi.fn(),
  },
}));

const mockCurrentLocation = { area: 'Adyar', pincode: '600020' };

vi.mock('../services/LocationService', () => ({
  useLocation: () => ({
    currentLocation: mockCurrentLocation,
  }),
}));

vi.mock('../services/ExternalDataService', () => ({
  useExternalData: () => ({}),
}));

vi.mock('../services/LanguageService', () => ({
  useLanguage: () => ({
    t: (key: string) => key,
    language: 'en',
  }),
}));

vi.mock('./auth/SupabaseAuthProvider', () => ({
  useAuth: () => ({ user: { id: 'user-1' } }),
}));

vi.mock('./BackgroundAnimations', () => ({
  FeedScreenBackground: () => <div />,
  StaggerContainer: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  StaggerItem: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

vi.mock('./AutoShareCard', () => ({
  default: ({ pincode }: { pincode: string }) => <div data-testid="auto-share-card">{pincode}</div>,
  AutoShareCard: ({ pincode }: { pincode: string }) => <div data-testid="auto-share-card">{pincode}</div>,
}));

vi.mock('./FoodHuntCard', () => ({
  FoodHuntCard: ({ pincode }: { pincode: string }) => <div data-testid="food-hunt-card">{pincode}</div>,
}));

vi.mock('./TransportCard', () => ({
  TransportCard: ({ pincode }: { pincode: string }) => <div data-testid="transport-card">{pincode}</div>,
}));

function renderFeed() {
  return render(
    <HelmetProvider>
      <CommunityFeed />
    </HelmetProvider>
  );
}

describe('CommunityFeed flow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    (LiveDataService.getWeather as any).mockResolvedValue({
      temp: 28,
      humidity: 65,
      condition: 'Clear Sky',
    });
  });

  it('shows error banner with Retry when getPosts fails, then recovers on retry', async () => {
    (PostService.getPosts as any)
      .mockRejectedValueOnce(new Error('Network down'))
      .mockResolvedValueOnce([
        {
          id: 'p1',
          created_at: new Date().toISOString(),
          content: 'Filter coffee at Mylapore!',
          user_id: 'u2',
          category: 'General',
          area: 'Mylapore',
          likes: 2,
          comments_count: 0,
          is_liked_by_user: false,
          profiles: { full_name: 'Ananya', avatar_url: '' },
        },
      ]);

    renderFeed();

    const retryBtn = await screen.findByRole('button', { name: 'Retry' });
    fireEvent.click(retryBtn);

    await waitFor(() => {
      expect(screen.getByText('Filter coffee at Mylapore!')).toBeInTheDocument();
    });
  }, 15000);

  it('switches to Auto Share view when story highlight is clicked', async () => {
    (PostService.getPosts as any).mockResolvedValue([]);
    renderFeed();

    await waitFor(() => {
      expect(screen.getByText(/No posts in this area yet/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'story.auto' }));
    expect(screen.getByTestId('auto-share-card')).toHaveTextContent('600020');
  });
});
