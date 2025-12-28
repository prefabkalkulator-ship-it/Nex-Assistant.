// DODANO .ts DO ŚCIEŻKI IMPORTU
import { searchKnowledgeBase } from './services/vertexSearch.ts';
import dotenv from 'dotenv';

// Ładowanie zmiennych z folderu nadrzędnego
dotenv.config({ path: '../.env' });

async function runTest() {
    console.log("🚀 Rozpoczynam Test Łączności Veritas Multi-Language...");
    console.log("---");

    try {
        const query = "Czym jest architektura NextStep-Web?";
        const language = "pl";

        console.log(`🔍 Zapytanie do RAG: "${query}" (Język: ${language})`);

        const result = await searchKnowledgeBase(query, language);

        console.log("---");
        console.log("✅ WYNIK TESTU:");
        if (result) {
            console.log("Dane otrzymane z Vertex AI Search:");
            // Wyświetlamy cały obiekt w czytelnym formacie JSON
            console.log(JSON.stringify(result, null, 2));
        } else {
            console.log("⚠️ Serwer połączył się, ale nie znalazł wyników.");
        }

    } catch (error: any) {
        console.error("❌ TEST ZAKOŃCZONY BŁĘDEM:");
        console.error(error.message || error);
    }
}

runTest();