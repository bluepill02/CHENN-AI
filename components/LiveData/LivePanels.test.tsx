import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { WeatherPanel } from './WeatherPanel';
import { TrafficStatusPanel } from './TrafficStatusPanel';
import { LiveAlertsPanel } from './LiveAlertsPanel';
import { LiveDataService } from '../../services/LiveDataService';
import { LiveReportsService } from '../../services/LiveReportsService';

vi.mock('../../services/LiveDataService', () => ({
  LiveDataService: {
    getWeather: vi.fn(),
  },
}));

vi.mock('../../services/LiveReportsService', () => ({
  LiveReportsService: {
    getReports: vi.fn(),
    createReport: vi.fn(),
    subscribeToReports: vi.fn(() => ({})),
    unsubscribe: vi.fn(),
  },
}));

vi.mock('../auth/SupabaseAuthProvider', () => ({
  useAuth: () => ({ user: { id: 'user-1' } }),
}));

describe('LiveData panels', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('WeatherPanel renders Open-Meteo data and attribution', async () => {
    (LiveDataService.getWeather as any).mockResolvedValue({
      temp: 29,
      condition: 'Clear Sky',
      humidity: 64,
      aqi: 62,
    });

    render(<WeatherPanel userLocation={{ area: 'Adyar' }} />);

    await waitFor(() => {
      expect(screen.getByText('29°C')).toBeInTheDocument();
      expect(screen.getByText('Open-Meteo.com')).toBeInTheDocument();
    });
  });

  it('TrafficStatusPanel submits a community traffic report', async () => {
    (LiveReportsService.getReports as any).mockResolvedValue([]);
    (LiveReportsService.createReport as any).mockResolvedValue({ id: 'r1' });

    render(<TrafficStatusPanel userLocation={{ area: 'T. Nagar' }} />);

    await waitFor(() => {
      expect(screen.getByText(/No recent traffic reports/i)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /Report/i }));
    fireEvent.change(screen.getByPlaceholderText(/Road or junction/i), { target: { value: 'Usman Road' } });
    fireEvent.click(screen.getByRole('button', { name: 'Post' }));

    await waitFor(() => {
      expect(LiveReportsService.createReport).toHaveBeenCalledWith(
        expect.objectContaining({
          area: 'T. Nagar',
          category: 'traffic',
          location: 'Usman Road',
        }),
        'user-1'
      );
    });
  });

  it('LiveAlertsPanel renders neighbor alerts and server news links', async () => {
    (LiveReportsService.getReports as any).mockResolvedValue([
      {
        id: 'a1',
        created_at: new Date().toISOString(),
        expires_at: new Date(Date.now() + 60000).toISOString(),
        user_id: 'u2',
        area: 'Mylapore',
        category: 'alert',
        severity: 'warning',
        title: 'Tree branch cleared near Luz',
        profiles: { full_name: 'Suresh' },
      },
    ]);
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        items: [{ title: 'Chennai Metro Update', link: 'https://news.example/metro', pubDate: '', source: 'The Hindu' }],
      }),
    } as Response);

    render(<LiveAlertsPanel userLocation={{ area: 'Mylapore' }} />);

    await waitFor(() => {
      expect(screen.getByText('Tree branch cleared near Luz')).toBeInTheDocument();
      expect(screen.getByText(/Reported by Suresh/i)).toBeInTheDocument();
      expect(screen.getByText('Chennai Metro Update')).toBeInTheDocument();
    });
  });
});
