import { describe, it, expect, vi, beforeEach } from 'vitest';
import { LiveDataService } from './LiveDataService';

describe('LiveDataService', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    LiveDataService.clearCache();
  });

  it('geocodes area and fetches real Open-Meteo weather and AQI', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url: any) => {
      const s = String(url);
      if (s.includes('geocoding-api.open-meteo.com')) {
        return {
          ok: true,
          json: async () => ({ results: [{ latitude: 13.0012, longitude: 80.2565 }] }),
        } as Response;
      }
      if (s.includes('air-quality-api.open-meteo.com')) {
        return {
          ok: true,
          json: async () => ({ current: { us_aqi: 72.4 } }),
        } as Response;
      }
      if (s.includes('api.open-meteo.com')) {
        return {
          ok: true,
          json: async () => ({ current: { temperature_2m: 28.6, relative_humidity_2m: 68, weather_code: 0 } }),
        } as Response;
      }
      throw new Error('Unexpected fetch URL');
    });

    const weather = await LiveDataService.getWeather('Adyar');

    expect(weather.temp).toBe(29);
    expect(weather.condition).toBe('Clear Sky');
    expect(weather.humidity).toBe(68);
    expect(weather.aqi).toBe(72);
  });

  it('throws when Open-Meteo weather fails instead of returning fake 30°C', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: false, status: 500 } as Response);

    await expect(LiveDataService.getWeather('Chennai')).rejects.toThrow('OpenMeteo API failed');
  });
});
