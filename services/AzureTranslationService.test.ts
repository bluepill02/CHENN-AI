import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AzureTranslationService } from './AzureTranslationService';

vi.mock('./apiAuthHeaders', () => ({
  getApiHeaders: vi.fn().mockResolvedValue({ 'Content-Type': 'application/json' }),
}));

describe('AzureTranslationService on-device + server fallback', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    delete (globalThis as any).Translator;
  });

  it('uses Chrome on-device Translator when available for Tamil', async () => {
    const translateMock = vi.fn().mockResolvedValue('வணக்கம்');
    (globalThis as any).Translator = {
      availability: vi.fn().mockResolvedValue('available'),
      create: vi.fn().mockResolvedValue({ translate: translateMock }),
    };
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    const result = await AzureTranslationService.translate('Hello', 'ta');

    expect(result).toBe('வணக்கம்');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('falls back to /api/translate when on-device Translator is unavailable', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ text: 'வணக்கம் (server)' }),
    } as Response);

    const result = await AzureTranslationService.translate('Hello', 'ta');

    expect(result).toBe('வணக்கம் (server)');
    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/translate',
      expect.objectContaining({ method: 'POST' })
    );
  });
});
