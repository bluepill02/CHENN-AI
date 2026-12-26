import { AiService } from './AiService';

// Cache duration: 15 minutes
const CACHE_DURATION = 15 * 60 * 1000;

interface CacheEntry<T> {
    data: T;
    timestamp: number;
}

interface WeatherData {
    temp: number;
    condition: string;
    humidity: number;
    aqi: number | null;
    forecast?: string;
}

interface DataSource {
    title: string;
    url: string;
}

interface TrafficData {
    location: string;
    status: 'heavy' | 'moderate' | 'light';
    estimatedDelay: string;
    lastUpdated: Date;
    sources?: DataSource[];
}

interface AlertData {
    id: string;
    type: 'warning' | 'info' | 'success';
    title: string;
    message: string;
    timestamp: Date;
    location?: string;
    sources?: DataSource[];
}

class LiveDataCache {
    private cache: Map<string, CacheEntry<any>> = new Map();

    get<T>(key: string): T | null {
        const entry = this.cache.get(key);
        if (!entry) return null;

        const now = Date.now();
        if (now - entry.timestamp > CACHE_DURATION) {
            this.cache.delete(key);
            return null;
        }

        return entry.data;
    }

    set<T>(key: string, data: T): void {
        this.cache.set(key, {
            data,
            timestamp: Date.now(),
        });
    }

    clear(): void {
        this.cache.clear();
    }
}

const cache = new LiveDataCache();

export const LiveDataService = {
    /**
     * Get real-time weather data for a location using AI web search
     */
    /**
     * Get real-time weather data for a location using OpenMeteo (Free, No API Key)
     * This avoids using Gemini limits for constant weather updates.
     */
    async getWeather(area: string): Promise<WeatherData> {
        const cacheKey = `weather_${area}`;
        const cached = cache.get<WeatherData>(cacheKey);
        if (cached) return cached;

        // Resolve area-specific coordinates via Open-Meteo Geocoding, fallback to Chennai center
        let lat = 13.0827;
        let lon = 80.2707;
        if (area && area.toLowerCase() !== 'chennai') {
            try {
                const geoRes = await fetch(
                    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(`${area}, Chennai`)}&count=1`
                );
                if (geoRes.ok) {
                    const geoData = await geoRes.json();
                    if (geoData?.results?.[0]) {
                        lat = geoData.results[0].latitude;
                        lon = geoData.results[0].longitude;
                    }
                }
            } catch {
                // Fall back to Chennai coordinates if geocoding fails
            }
        }

        const [weatherRes, aqiRes] = await Promise.all([
            fetch(
                `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,weather_code&timezone=auto`
            ),
            fetch(
                `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=us_aqi`
            ).catch(() => null),
        ]);

        if (!weatherRes.ok) {
            throw new Error('OpenMeteo API failed');
        }

        const data = await weatherRes.json();
        const current = data.current;

        let realAqi: number | null = null;
        if (aqiRes && aqiRes.ok) {
            const aqiJson = await aqiRes.json().catch(() => null);
            if (typeof aqiJson?.current?.us_aqi === 'number') {
                realAqi = Math.round(aqiJson.current.us_aqi);
            }
        }

        // Map WMO code to condition string
        const getCondition = (c: number) => {
            if (c === 0) return 'Clear Sky';
            if (c <= 3) return 'Partly Cloudy';
            if (c <= 48) return 'Foggy';
            if (c <= 67) return 'Rainy';
            if (c <= 77) return 'Snowy';
            if (c <= 82) return 'Showers';
            if (c <= 99) return 'Thunderstorm';
            return 'Unknown';
        };

        const weatherData: WeatherData = {
            temp: Math.round(current.temperature_2m),
            condition: getCondition(current.weather_code),
            humidity: current.relative_humidity_2m,
            aqi: realAqi,
            forecast: `${getCondition(current.weather_code)} today`
        };

        cache.set(cacheKey, weatherData);
        return weatherData;
    },

    /**
     * Get real-time traffic data for a location using AI web search
     */
    async getTraffic(area: string): Promise<TrafficData[]> {
        const cacheKey = `traffic_${area}`;
        const cached = cache.get<TrafficData[]>(cacheKey);
        if (cached) return cached;

        try {
            const prompt = `Search the web for CURRENT traffic conditions in and around ${area}, Chennai RIGHT NOW.
        Return ONLY real-time traffic data you find from traffic websites or Google Maps.
        Include major roads near ${area} with their current status.
        
        You MUST respond with ONLY a valid JSON array in this exact format (no markdown, no code blocks):
        [{"location": "Anna Salai", "status": "moderate", "estimatedDelay": "10-15 mins"}]
        
        Limit to top 3 roads. Status must be one of: heavy, moderate, light`;

            const response = await AiService.getRealTimeData(prompt);

            if (response.error || !response.content) {
                throw new Error('Failed to fetch traffic data');
            }

            // Clean the response
            let cleanContent = response.content.trim();
            cleanContent = cleanContent.replace(/```json\s*/g, '').replace(/```\s*/g, '');

            // Try to parse JSON from the response
            const jsonMatch = cleanContent.match(/\[[\s\S]*\]/);
            if (!jsonMatch) {
                console.error('No JSON array found in response:', cleanContent);
                throw new Error('No JSON data in response');
            }

            const trafficArray = JSON.parse(jsonMatch[0]);

            // Transform to match TrafficData interface
            const trafficData: TrafficData[] = trafficArray.slice(0, 3).map((item: any) => ({
                location: item.location || 'Unknown Road',
                status: ['heavy', 'moderate', 'light'].includes(item.status) ? item.status : 'moderate',
                estimatedDelay: item.estimatedDelay || 'Unknown',
                lastUpdated: new Date(),
                sources: response.sources || [],
            }));

            cache.set(cacheKey, trafficData);
            return trafficData;
        } catch (error) {
            console.error('Traffic fetch error:', error);
            throw error;
        }
    },

    /**
     * Get real-time local alerts/news for a location using AI web search
     */
    async getAlerts(area: string): Promise<AlertData[]> {
        const cacheKey = `alerts_${area}`;
        const cached = cache.get<AlertData[]>(cacheKey);
        if (cached) return cached;

        try {
            const prompt = `Search the web for latest local news and alerts for ${area}, Chennai from TODAY.
        Return ONLY real news/alerts you find from news websites.
        Include: traffic alerts, water supply updates, power cuts, local events, or important community updates.
        
        You MUST respond with ONLY a valid JSON array in this exact format (no markdown, no code blocks):
        [{"type": "info", "title": "Local Update", "message": "Description here", "location": "${area}"}]
        
        Type must be one of: warning, info, success
        Limit to top 3 most relevant alerts.`;

            const response = await AiService.getRealTimeData(prompt);

            if (response.error || !response.content) {
                throw new Error('Failed to fetch alerts data');
            }

            // Clean the response
            let cleanContent = response.content.trim();
            cleanContent = cleanContent.replace(/```json\s*/g, '').replace(/```\s*/g, '');

            // Try to parse JSON from the response
            const jsonMatch = cleanContent.match(/\[[\s\S]*\]/);
            if (!jsonMatch) {
                console.error('No JSON array found in response:', cleanContent);
                throw new Error('No JSON data in response');
            }

            const alertsArray = JSON.parse(jsonMatch[0]);

            // Transform to match AlertData interface
            const alertsData: AlertData[] = alertsArray.slice(0, 3).map((item: any, index: number) => ({
                id: `alert_${Date.now()}_${index}`,
                type: ['warning', 'info', 'success'].includes(item.type) ? item.type : 'info',
                title: item.title || 'Local Update',
                message: item.message || 'No details available',
                timestamp: new Date(),
                location: item.location || area,
                sources: response.sources || [],
            }));

            cache.set(cacheKey, alertsData);
            return alertsData;
        } catch (error) {
            console.error('Alerts fetch error:', error);
            throw error;
        }
    },

    /**
     * Clear all cached data
     */
    clearCache(): void {
        cache.clear();
    },
};
