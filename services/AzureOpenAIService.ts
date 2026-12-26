import { getApiHeaders } from './apiAuthHeaders';

export const AzureOpenAIService = {
    async chat(message: string, systemPrompt: string, useWebSearch = false): Promise<string> {
        let enhancedSystemPrompt = systemPrompt;

        if (useWebSearch) {
            try {
                const { WebSearchService } = await import('./WebSearchService');
                const searchResults = await WebSearchService.searchChennaiData(message);

                enhancedSystemPrompt = `${systemPrompt}

WEB SEARCH RESULTS (Use this real-time data):
${searchResults}

INSTRUCTIONS:
- Base your response ONLY on the web search results provided above
- Do not make up or generate information
- If search results are insufficient, clearly state that
- Be accurate with facts, numbers, and dates from the search results`;
            } catch (error) {
                console.warn('Web search failed for Azure OpenAI:', error);
            }
        }

        const headers = await getApiHeaders();
        const response = await fetch('/api/ai-chat', {
            method: 'POST',
            headers,
            body: JSON.stringify({
                mode: 'chat',
                messages: [
                    { role: 'system', content: enhancedSystemPrompt },
                    { role: 'user', content: message },
                ],
            }),
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`AI Chat Error: ${response.status} - ${errorText}`);
        }

        const data = await response.json();
        return data.content;
    },

    async chatJSON<T>(message: string, systemPrompt: string, useWebSearch = true): Promise<T> {
        let enhancedSystemPrompt = systemPrompt;

        if (useWebSearch) {
            try {
                const { WebSearchService } = await import('./WebSearchService');
                const searchResults = await WebSearchService.searchChennaiData(message);

                enhancedSystemPrompt = `${systemPrompt}

WEB SEARCH RESULTS:
${searchResults}

CRITICAL: Extract and structure data from search results into valid JSON format.
Do not generate or make up information.`;
            } catch (error) {
                console.warn('Web search failed:', error);
            }
        }

        const headers = await getApiHeaders();
        const response = await fetch('/api/ai-chat', {
            method: 'POST',
            headers,
            body: JSON.stringify({
                mode: 'json',
                messages: [
                    { role: 'system', content: enhancedSystemPrompt },
                    { role: 'user', content: message },
                ],
            }),
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`AI Chat JSON Error: ${response.status} - ${errorText}`);
        }

        const data = await response.json();
        return JSON.parse(data.content) as T;
    },
};
