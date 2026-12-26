import { getApiHeaders } from './apiAuthHeaders';

const CACHE_KEY = 'chennai_live_updates_cache';
const CACHE_DURATION = 60 * 60 * 1000; // 1 hour in milliseconds

export interface LiveUpdateResponse {
    text: string;
    source: 'cache' | 'gemini-searxng' | 'gemini-grounding' | 'error';
    timestamp: number;
}

export const GeminiService = {
    /**
     * Get live updates for a specific location in Chennai via /api/gemini
     */
    async getLiveUpdates(location: string = 'Chennai'): Promise<LiveUpdateResponse> {
        const cacheKey = `${CACHE_KEY}_${location}`;
        const cachedData = this.getFromCache(cacheKey);
        if (cachedData) {
            return cachedData;
        }

        try {
            const headers = await getApiHeaders();
            const response = await fetch('/api/gemini', {
                method: 'POST',
                headers,
                body: JSON.stringify({ action: 'liveUpdates', location }),
            });

            if (!response.ok) {
                throw new Error(`Gemini proxy error: ${response.status}`);
            }

            const data = await response.json();
            const liveUpdateResponse: LiveUpdateResponse = {
                text: data.text || 'Live updates unavailable.',
                source: 'gemini-grounding',
                timestamp: Date.now(),
            };

            this.saveToCache(cacheKey, liveUpdateResponse);
            return liveUpdateResponse;
        } catch (error) {
            console.error('GeminiService Error:', error);
            return {
                text: 'Unable to fetch live updates at the moment.',
                source: 'error',
                timestamp: Date.now(),
            };
        }
    },

    /**
     * General purpose real-time data fetch via /api/gemini
     */
    async getRealTimeData(prompt: string): Promise<{ text: string; sources: Array<{ title: string; url: string }> }> {
        try {
            const headers = await getApiHeaders();
            const response = await fetch('/api/gemini', {
                method: 'POST',
                headers,
                body: JSON.stringify({ action: 'realTimeData', prompt }),
            });

            if (!response.ok) return { text: '', sources: [] };
            const data = await response.json();
            return {
                text: data.text || '',
                sources: Array.isArray(data.sources) ? data.sources : [],
            };
        } catch (error) {
            console.error('Gemini Grounding Error:', error);
            return { text: '', sources: [] };
        }
    },

    getFromCache(key: string): LiveUpdateResponse | null {
        try {
            const cached = localStorage.getItem(key);
            if (!cached) return null;

            const data: LiveUpdateResponse = JSON.parse(cached);
            if (Date.now() - data.timestamp < CACHE_DURATION) {
                return data;
            }
            localStorage.removeItem(key);
            return null;
        } catch {
            return null;
        }
    },

    saveToCache(key: string, data: LiveUpdateResponse): void {
        try {
            localStorage.setItem(key, JSON.stringify(data));
        } catch (error) {
            console.warn('Failed to save to cache:', error);
        }
    },
};
