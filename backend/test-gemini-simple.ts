import { VertexAI } from '@google-cloud/vertexai';
import dotenv from 'dotenv';

dotenv.config();

// Rygorystyczne ustawienia zgodne z Twoim żądaniem
const PROJECT_ID = process.env.PROJECT_ID;
const LOCATION = process.env.LOCATION_AI || 'us-central1';
const MODEL_REQ = 'gemini-2.5-flash'; // Twarde ustawienie na 2.5

async function runDiagnosis() {
    console.log("🛠️ DIAGNOSTYKA GEMINI 2.5 FLASH");
    console.log("------------------------------------------------");
    console.log(`🆔 Projekt: ${PROJECT_ID}`);
    console.log(`🌍 Region: ${LOCATION}`);
    console.log(`🧠 Model docelowy: ${MODEL_REQ}`);
    console.log("------------------------------------------------");

    if (!PROJECT_ID) {
        console.error("❌ BŁĄD: Brak PROJECT_ID w pliku .env");
        return;
    }

    const vertexAI = new VertexAI({
        project: PROJECT_ID,
        location: LOCATION
    });

    const model = vertexAI.getGenerativeModel({
        model: MODEL_REQ
    });

    try {
        console.log(`🚀 Wysyłam testowy prompt do ${MODEL_REQ}...`);

        // Proste zapytanie, żeby nie obciążać tokenów
        const result = await model.generateContent("Potwierdź gotowość operacyjną jednym słowem.");

        const response = result.response;
        const text = response.candidates?.[0]?.content?.parts?.[0]?.text;

        console.log("\n✅ SUKCES! Model odpowiedział:");
        console.log("Opowiedź:", text);

    } catch (error: any) {
        console.log("\n❌ BŁĄD POŁĄCZENIA Z MODELEM 2.5:");

        // To jest kluczowe - wypisujemy pełną strukturę błędu
        // Często błąd 404/400 kryje się głęboko w obiekcie
        console.dir(error, { depth: null, colors: true });

        if (error.message && error.message.includes('404')) {
            console.log("\n💡 WSKAZÓWKA: Błąd 404 przy modelu zazwyczaj oznacza, że nazwa 'gemini-2.5-flash' jest niepoprawna w API Vertex (np. wymaga dopisku -preview) lub model nie jest dostępny w regionie " + LOCATION);
        }
    }
}

runDiagnosis();