import { getApiHeaders } from './apiAuthHeaders';

interface GroqDataRequest {
    query: string;
    location?: {
        area: string;
        pincode: string;
    };
}

export interface WeatherData {
    temp: number;
    condition: string;
    humidity: number;
    aqi: number;
    forecast?: string;
}

export interface BusRoute {
    number: string;
    frequency: string;
    duration: string;
    stops?: string[];
}

export interface TrafficData {
    level: 'low' | 'medium' | 'high';
    roads: Array<{ name: string; status: string }>;
}

export interface TempleInfo {
    name: string;
    timings: string;
    festivals: Array<{ name: string; date: string }>;
    address: string;
}

export interface NewsItem {
    title: string;
    summary: string;
    source: string;
    time: string;
}

export interface DashboardData {
    weather: WeatherData;
    traffic: TrafficData;
    busRoutes: { routes: BusRoute[] };
    temples: { temples: TempleInfo[] };
    news: { news: NewsItem[] };
}

export const GroqDataService = {
    /**
     * Get user's location from localStorage
     */
    getUserLocation(): { area: string; pincode: string } | undefined {
        const area = localStorage.getItem('user_area');
        const pincode = localStorage.getItem('user_pincode');

        if (!area || !pincode) return undefined;

        return { area, pincode };
    },

    /**
     * Get weather for user's location using Groq's native web search
     */
    async getWeather(): Promise<WeatherData> {
        const location = this.getUserLocation();
        const area = location?.area || 'Chennai';

        return this.fetchStructuredDataWithWebSearch<WeatherData>({
            query: `Get CURRENT weather in ${area}, Chennai, India RIGHT NOW. 
              Include: temperature in celsius, condition, humidity percentage, 
              AQI (Air Quality Index), and brief forecast for next 6 hours.
              Return as JSON with keys: temp, condition, humidity, aqi, forecast`,
            location
        });
    },

    /**
     * Get bus routes from user's area
     */
    async getBusRoutes(destination: string): Promise<{ routes: BusRoute[] }> {
        const location = this.getUserLocation();
        const from = location?.area || 'Chennai';

        return this.fetchStructuredDataWithWebSearch<{ routes: BusRoute[] }>({
            query: `Search for CURRENT MTC bus routes from ${from} to ${destination} in Chennai.
              Include route numbers, frequency (how often buses run), 
              and approximate travel time.
              Return as JSON: { routes: [{ number, frequency, duration }] }`,
            location
        });
    },

    /**
     * Get nearby bus routes for user's area
     */
    async getNearbyBusRoutes(): Promise<{ routes: BusRoute[] }> {
        const location = this.getUserLocation();
        const area = location?.area || 'Chennai';

        return this.fetchStructuredDataWithWebSearch<{ routes: BusRoute[] }>({
            query: `Search for major MTC bus routes that pass through or near ${area}, Chennai.
              Include route numbers, main destinations, and frequency.
              Return as JSON: { routes: [{ number, frequency, duration }] }`,
            location
        });
    },

    /**
     * Get traffic conditions for user's area
     */
    async getTraffic(): Promise<TrafficData> {
        const location = this.getUserLocation();
        const area = location?.area || 'Chennai';

        return this.fetchStructuredDataWithWebSearch<TrafficData>({
            query: `Search for CURRENT traffic conditions in and around ${area}, Chennai RIGHT NOW.
              Include overall congestion level (low/medium/high) and 
              status of major nearby roads.
              Return as JSON: { level, roads: [{ name, status }] }`,
            location
        });
    },

    /**
     * Get nearby temples for user's area
     */
    async getNearbyTemples(): Promise<{ temples: TempleInfo[] }> {
        const location = this.getUserLocation();
        const area = location?.area || 'Chennai';

        return this.fetchStructuredDataWithWebSearch<{ temples: TempleInfo[] }>({
            query: `Search for famous temples near ${area}, Chennai.
              Include temple names, timings, upcoming festivals, and addresses.
              Return as JSON: { temples: [{ name, timings, festivals: [{ name, date }], address }] }`,
            location
        });
    },

    /**
     * Get specific temple info
     */
    async getTempleInfo(templeName: string): Promise<TempleInfo> {
        const location = this.getUserLocation();

        return this.fetchStructuredDataWithWebSearch<TempleInfo>({
            query: `Search for information about ${templeName} temple in Chennai.
              Include timings, upcoming festivals, and address.
              Return as JSON: { name, timings, festivals: [{ name, date }], address }`,
            location
        });
    },

    /**
     * Get local news for user's area
     */
    async getLocalNews(category = 'general'): Promise<{ news: NewsItem[] }> {
        const location = this.getUserLocation();
        const area = location?.area || 'Chennai';

        return this.fetchStructuredDataWithWebSearch<{ news: NewsItem[] }>({
            query: `Search for latest ${category} news from ${area} and Chennai TODAY.
              Focus on local news relevant to ${area} area.
              Return top 5 as JSON: { news: [{ title, summary, source, time }] }`,
            location
        });
    },

    /**
     * Get local events for user's area
     */
    async getLocalEvents(): Promise<{ events: Array<{ name: string; date: string; location: string; description: string }> }> {
        const location = this.getUserLocation();
        const area = location?.area || 'Chennai';

        return this.fetchStructuredDataWithWebSearch({
            query: `Search for upcoming events, festivals, and community activities in ${area}, Chennai.
              Include cultural events, temple festivals, and local gatherings.
              Return as JSON: { events: [{ name, date, location, description }] }`,
            location
        });
    },

    /**
     * Get nearby services (hospitals, police, etc.)
     */
    async getNearbyServices(serviceType: string): Promise<{ services: Array<{ name: string; address: string; phone: string; distance: string }> }> {
        const location = this.getUserLocation();
        const area = location?.area || 'Chennai';

        return this.fetchStructuredDataWithWebSearch({
            query: `Search for ${serviceType} near ${area}, Chennai.
              Include name, address, contact number, and approximate distance.
              Return as JSON: { services: [{ name, address, phone, distance }] }`,
            location
        });
    },

    /**
     * Fetch all dashboard data in a single batch request
     */
    async getDashboardData(): Promise<DashboardData> {
        const location = this.getUserLocation();
        const area = location?.area || 'Chennai';

        const query = `
            Search the web for current live data in ${area}, Chennai RIGHT NOW.
            Return a single JSON object with the following structure:
            {
                "weather": {
                    "temp": number (celsius),
                    "condition": string,
                    "humidity": number,
                    "aqi": number,
                    "forecast": string
                },
                "traffic": {
                    "level": "low" | "medium" | "high",
                    "roads": [{ "name": string, "status": string }] (top 3 major roads nearby)
                },
                "busRoutes": {
                    "routes": [{ "number": string, "frequency": string, "duration": string }] (top 3 routes passing through ${area})
                },
                "temples": {
                    "temples": [{ "name": string, "timings": string, "festivals": [{ "name": string, "date": string }], "address": string }] (top 2 famous temples nearby)
                },
                "news": {
                    "news": [{ "title": string, "summary": string, "source": string, "time": string }] (top 3 latest local news items)
                }
            }
            CRITICAL: Use real-time web search data. Do not make up information.
        `;

        return this.fetchStructuredDataWithWebSearch<DashboardData>({
            query,
            location
        });
    },

    /**
     * Fetch structured data via /api/ai-chat (server-side Groq/Azure)
     */
    async fetchStructuredDataWithWebSearch<T>(request: GroqDataRequest): Promise<T> {
        const location = request.location || this.getUserLocation();
        const locationContext = location
            ? `User is in ${location.area}, Chennai (Pincode: ${location.pincode}). `
            : 'User is in Chennai. ';

        if (!response.ok) {
            throw new Error(`AI proxy error: ${response.status}`);
        }

        const data = await response.json();
        const result = JSON.parse(data.content);
        if (result.error) {
            throw new Error(result.error);
        }
        return result;
    },

    /**
     * Fallback: Structured data request via /api/ai-chat without browser-side SearXNG calls
     */
    async fetchStructuredDataWithCustomSearch<T>(request: GroqDataRequest): Promise<T> {
        const location = request.location || this.getUserLocation();
        const locationContext = location
            ? `User is in ${location.area}, Chennai (Pincode: ${location.pincode}). `
            : 'User is in Chennai. ';

        const headers = await getApiHeaders();
        const response = await fetch('/api/ai-chat', {
            method: 'POST',
            headers,
            body: JSON.stringify({
                mode: 'json',
                temperature: 0.1,
                maxTokens: 2000,
                messages: [
                    {
                        role: 'system',
                        content: `You are a Chennai data assistant. ${locationContext}Extract and structure the data into the requested JSON format.`,
                    },
                    {
                        role: 'user',
                        content: request.query,
                    },
                ],
            }),
        });

        if (!response.ok) {
            throw new Error(`AI fallback error: ${response.status}`);
        }

        const data = await response.json();
        return JSON.parse(data.content);
    }
};
