import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { HelmetProvider } from 'react-helmet-async';
import { LocalServices } from './LocalServices';
import { BusinessService } from '../services/BusinessService';

vi.mock('../services/BusinessService', () => ({
  BusinessService: {
    getBusinesses: vi.fn(),
    getCategories: vi.fn(),
    createBusiness: vi.fn(),
    addReview: vi.fn(),
  },
}));

vi.mock('../services/LocationService', () => ({
  useLocation: () => ({
    currentLocation: { area: 'Mylapore', pincode: '600004' },
    setLocationModalOpen: vi.fn(),
  }),
}));

vi.mock('./auth/SupabaseAuthProvider', () => ({
  useAuth: () => ({ user: { id: 'user-1' } }),
}));

vi.mock('./BackgroundAnimations', () => ({
  ServicesScreenBackground: () => <div />,
}));

function renderLocalServices() {
  return render(
    <HelmetProvider>
      <LocalServices />
    </HelmetProvider>
  );
}

describe('LocalServices flow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (BusinessService.getCategories as any).mockResolvedValue([
      { id: 'plumber', name: 'Plumber', count: '2 services' },
    ]);
    (BusinessService.getBusinesses as any).mockResolvedValue([
      {
        id: 'b1',
        business_name: 'Karpagam Plumbing',
        category: 'Plumber',
        location: 'Mylapore',
        description: 'Fast pipe repairs',
        contact_number: '',
        is_verified: true,
        rating: 0,
        review_count: 0,
        user_id: 'u1',
        created_at: new Date().toISOString(),
      },
    ]);
  });

  it('renders fetched categories and shows "New" instead of 0.0 for unrated businesses, hiding Call when phone is empty', async () => {
    renderLocalServices();

    await waitFor(() => {
      expect(screen.getAllByText('Plumber').length).toBeGreaterThan(0);
      expect(screen.getByText('Karpagam Plumbing')).toBeInTheDocument();
    });

    expect(screen.getByText('New')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Call/i })).not.toBeInTheDocument();
  });

  it('opens Suggest modal and submits without 0000000000 placeholder', async () => {
    (BusinessService.createBusiness as any).mockResolvedValue({ id: 'b2' });
    renderLocalServices();

    await waitFor(() => {
      expect(screen.getByText('Karpagam Plumbing')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Suggest/i }));

    expect(screen.getByText('Suggest a Local Business')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Business Name'), { target: { value: 'Balaji Electricals' } });
    fireEvent.change(screen.getByLabelText('Category'), { target: { value: 'Electrician' } });
    fireEvent.change(screen.getByLabelText('Area / Street'), { target: { value: 'Adyar' } });

    fireEvent.click(screen.getByRole('button', { name: 'Send Suggestion' }));

    await waitFor(() => {
      expect(BusinessService.createBusiness).toHaveBeenCalledWith(
        expect.objectContaining({
          business_name: 'Balaji Electricals',
          contact_number: '',
        })
      );
    });
  });
});
