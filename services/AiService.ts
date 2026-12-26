import { GeminiService } from './GeminiService';
import { AzureTranslationService } from './AzureTranslationService';
import { getApiHeaders } from './apiAuthHeaders';

export interface AiResponse {
  content: string;
  error?: string;
  sources?: Array<{ title: string; url: string }>;
}

export const AiService = {
  /**
   * Internal helper to execute AI requests via the server-side /api/ai-chat proxy
   * (Groq -> Azure OpenAI -> Hugging Face fallback happens on the server).
   */
  async _executeRequest(messages: any[]): Promise<AiResponse> {
    try {
      const headers = await getApiHeaders();
      const response = await fetch('/api/ai-chat', {
        method: 'POST',
        headers,
        body: JSON.stringify({ messages, mode: 'chat' }),
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        return {
          content: '',
          error: err.error || 'Sorry, I am having trouble connecting to all my brain centers right now! Please try again later.',
        };
      }

      const data = await response.json();
      return { content: data.content || '' };
    } catch (error: any) {
      console.error('AI chat request failed:', error);
      return {
        content: '',
        error: 'Sorry, I am having trouble connecting to all my brain centers right now! Please try again later.',
      };
    }
  },

  /**
   * Chat with Chennai AI (includes multi-provider fallback)
   */
  async chat(message: string, context?: string): Promise<AiResponse> {
    const systemPrompt = `You are "Chennai AI", a helpful, witty, and knowledgeable local assistant for Chennai, India. 
    You speak English mixed with Tanglish (Tamil + English) naturally. 
    You know everything about Chennai: food, bus routes, temples, slang, and local events.
    Always be polite, helpful, and use local emojis like 🙏, 🥘, 🚌.
    
    CRITICAL:
    - Keep responses concise and relevant.
    - If asked about real-time data (weather, traffic), clarify that you are an AI and provide general advice or historical patterns.
    
    Context: ${context || 'User is asking a general question about Chennai.'}`;

    return this._executeRequest([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: message }
    ]);
  },

  /**
   * Summarize a post (Simple utility)
   */
  async summarizePost(postContent: string): Promise<AiResponse> {
    const systemPrompt = 'Summarize this Chennai community post in one short, catchy sentence (max 10 words). Use Tanglish if appropriate.';

    return this._executeRequest([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: postContent }
    ]);
  },

  /**
   * Get Live Updates using Gemini (Primary)
   */
  async getLiveUpdates(location: string = 'Chennai'): Promise<string> {
    try {
      const result = await GeminiService.getLiveUpdates(location);
      return result.text;
    } catch (error) {
      console.error('Failed to get live updates via Gemini:', error);
      return 'Live updates currently unavailable. Stay safe, Chennai! 🙏';
    }
  },

  /**
   * Get Real-Time Data using Gemini Grounding
   * Used by LiveDataService for Weather, Traffic, etc.
   */
  async getRealTimeData(prompt: string): Promise<AiResponse> {
    try {
      const { text, sources } = await GeminiService.getRealTimeData(prompt);
      return { content: text, sources };
    } catch (error) {
      console.error('Failed to get real-time data via Gemini:', error);
      return { content: '', error: 'Failed to fetch real-time data' };
    }
  },

  /**
   * Translate text using Azure AI Services
   */
  async translate(text: string, toLanguage: string): Promise<string> {
    return AzureTranslationService.translate(text, toLanguage);
  }
};
