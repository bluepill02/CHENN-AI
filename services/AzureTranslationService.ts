import { getApiHeaders } from './apiAuthHeaders';

export async function translateOnDevice(
    text: string,
    targetLanguage: string = 'ta',
    sourceLanguage: string = 'en'
): Promise<string | null> {
    try {
        const Translator = (globalThis as any).Translator;
        if (!Translator) return null;

        const pair = { sourceLanguage, targetLanguage };
        const availability = await Translator.availability(pair);
        if (availability === 'unavailable') return null;

        const translator = await Translator.create(pair);
        return await translator.translate(text);
    } catch {
        return null;
    }
}

export const AzureTranslationService = {
    async translate(text: string, toLanguage: string): Promise<string> {
        // Prefer Chrome's on-device Translator API when available for Tamil
        if (toLanguage === 'ta') {
            const localResult = await translateOnDevice(text, 'ta', 'en');
            if (localResult) {
                return localResult;
            }
        }

        try {
            const headers = await getApiHeaders();
            const response = await fetch('/api/translate', {
                method: 'POST',
                headers,
                body: JSON.stringify({ text, toLanguage }),
            });

            if (!response.ok) {
                return text;
            }

            const data = await response.json();
            return data.text || text;
        } catch (error) {
            console.error('Translation failed:', error);
            return text;
        }
    },
};
