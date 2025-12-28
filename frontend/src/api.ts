import axios from 'axios';

const API_URL = 'http://localhost:8080/api/chat';

export interface ChatResponse {
    response: string;
    searchResults?: any[];
    suggestions?: string[];
    thoughtSignature?: string;
    widget?: any;
}

export const sendMessageToNex = async (query: string, language: string = 'pl'): Promise<ChatResponse> => {
    try {
        const res = await axios.post(API_URL, {
            query,
            language
        });
        return res.data;
    } catch (error) {
        console.error("Błąd połączenia z Nexem:", error);
        throw error;
    }
};
