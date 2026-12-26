import { getApiHeaders } from './apiAuthHeaders';

const HF_TOOL_USE_MODELS = {
    'llama3-groq-8b': 'Groq/Llama-3-Groq-8B-Tool-Use',
    'llama3-groq-70b': 'Groq/Llama-3-Groq-70B-Tool-Use',
    'command-r-plus': 'CohereForAI/c4ai-command-r-plus-08-2024',
    'mistral-7b': 'mistralai/Mistral-7B-Instruct-v0.3',
    'mistral-large': 'mistralai/Mistral-Large-Instruct-2411',
};

const HF_FALLBACK_MODEL = 'mistralai/Mixtral-8x7B-Instruct-v0.1';

async function callHuggingFaceProxy(model: string, payload: Record<string, any>) {
    const headers = await getApiHeaders();
    const response = await fetch('/api/huggingface-proxy', {
        method: 'POST',
        headers,
        body: JSON.stringify({ model, payload }),
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Hugging Face Proxy Error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    if (Array.isArray(data) && data.length > 0) {
        return data[0].generated_text.trim();
    }
    if (data.generated_text) {
        return data.generated_text.trim();
    }
    throw new Error('Unexpected response format from Hugging Face');
}

export const HuggingFaceService = {
    async chatWithToolUse(message: string, systemPrompt: string, useWebSearch = true): Promise<string> {
        const model = HF_TOOL_USE_MODELS['llama3-groq-8b'];

        try {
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
- Extract relevant information accurately
- If search results are insufficient, clearly state that`;
                } catch (error) {
                    console.warn('Web search failed:', error);
                }
            }

            const fullPrompt = `<|begin_of_text|><|start_header_id|>system<|end_header_id|>

${enhancedSystemPrompt}<|eot_id|><|start_header_id|>user<|end_header_id|>

${message}<|eot_id|><|start_header_id|>assistant<|end_header_id|>`;

            return await callHuggingFaceProxy(model, {
                inputs: fullPrompt,
                parameters: {
                    max_new_tokens: 1000,
                    temperature: 0.7,
                    return_full_text: false,
                    do_sample: true,
                },
            });
        } catch (error) {
            console.error('Hugging Face Tool-Use Model Error:', error);
            return this.chat(message, systemPrompt, useWebSearch);
        }
    },

    async chat(message: string, systemPrompt: string, useWebSearch = false): Promise<string> {
        let enhancedSystemPrompt = systemPrompt;

        if (useWebSearch) {
            try {
                const { WebSearchService } = await import('./WebSearchService');
                const searchResults = await WebSearchService.searchChennaiData(message);

                enhancedSystemPrompt = `${systemPrompt}

WEB SEARCH RESULTS:
${searchResults}

Use ONLY the information from the web search results above.`;
            } catch (error) {
                console.warn('Web search failed:', error);
            }
        }

        const prompt = `<s>[INST] ${enhancedSystemPrompt}\n\n${message} [/INST]`;

        return callHuggingFaceProxy(HF_FALLBACK_MODEL, {
            inputs: prompt,
            parameters: {
                max_new_tokens: 800,
                temperature: 0.7,
                return_full_text: false,
            },
        });
    },
};
