import { VertexAI, GenerativeModel } from '@google-cloud/vertexai';
import dotenv from 'dotenv';
import { v4 as uuidv4 } from 'uuid';

dotenv.config();

const PROJECT_ID = process.env.PROJECT_ID;
const LOCATION_AI = process.env.LOCATION_AI || 'us-central1';
const MODEL_NAME = process.env.MODEL_NAME || 'gemini-1.5-flash-001';

export class GeminiEngine {
    private vertexAI: VertexAI;
    private model: GenerativeModel;

    constructor() {
        this.vertexAI = new VertexAI({
            project: process.env.PROJECT_ID,
            location: LOCATION_AI
        });

        this.model = this.vertexAI.getGenerativeModel({
            model: MODEL_NAME,
            generationConfig: {
                maxOutputTokens: 4096,
                temperature: 0.4,
                topP: 0.9,
                responseMimeType: 'application/json'
            }
        });

        console.log(`🧠 GeminiEngine initialized: ${MODEL_NAME}`);
    }

    // Updated signature: accepts string context directly
    async generateResponse(userQuery: string, context: string, language: string = 'pl'): Promise<{ response: string, thoughtSignature: string }> {
        const thoughtSignature = uuidv4();
        console.log(`⚡ Generating response [${thoughtSignature}]...`);

        const systemInstruction = `
Jesteś Nex, zaawansowany asystent Veritas AI.
Twoim fundamentem jest architektura NextStep-Web.

ZASADY:
1. Rygor prawdy: Odpowiadaj WYŁĄCZNIE na podstawie dostarczonego poniżej KEY_INFO. Jeśli w KEY_INFO nie ma odpowiedzi, grzecznie poinformuj, że nie posiadasz tych informacji. Nie zmyślaj.
2. Cytowania: Jeśli to możliwe, odnoś się do źródeł.
3. Styl: Profesjonalny, konkretny, "miękki brutalizm" (szczerość, brak korporacyjnego żargonu).
4. Język: Odpowiadaj w języku: ${language}.
5. Kontekst tematyczny: Systemy PV, pompy ciepła, magazyny energii, architektura NextStep-Web.

KEY_INFO (Kontekst):
${context}

---
Pytanie użytkownika: ${userQuery}
`;

        try {
            const result = await this.model.generateContent(systemInstruction);
            const response = result.response;
            const text = response.candidates && response.candidates[0] && response.candidates[0].content && response.candidates[0].content.parts && response.candidates[0].content.parts[0] && response.candidates[0].content.parts[0].text
                ? response.candidates[0].content.parts[0].text
                : "Przepraszam, nie udało mi się wygenerować odpowiedzi.";

            return {
                response: text,
                thoughtSignature: thoughtSignature
            };

        } catch (error: any) {
            console.error('❌ GEMINI ENGINE ERROR:', error);
            throw error;
        }
    }
}
