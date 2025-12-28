import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { VertexSearchService } from './services/vertexSearch';
import { convertJsonToMarkdown, cleanResponseText } from './utils/formatters';
import { STATIC_RESPONSES } from './utils/staticResponses';
import { getPricingPrompt, getConversationPrompt } from './prompts/pricingPrompt';
import { GeminiEngine } from './services/geminiEngine.js';
import { calculateDistance } from './services/mapsService.js';
import { synthesizeSpeech } from './services/ttsService.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 8080;

console.log("==================================================");
console.log("=== V62 SERVER STARTED: LOGIC AUDIT FIXES ===");
console.log("==================================================");

app.use(cors());
app.use(express.json());

const vertexSearch = new VertexSearchService();
const geminiEngine = new GeminiEngine();

// === V14/V15 TEXT SANITIZER ===
function sanitizeTextResponse(text: string, lang: string): string {
    const isPL = lang === 'pl';
    const lines = text.split('\n');

    const cleanLines = lines.map(line => {
        // Jeśli linia nie ma cyfr (jest opisem), zostawiamy
        if (!/\d/.test(line)) return line;

        // FILTR POLSKI (Chcemy PLN)
        if (isPL) {
            // Jeśli linia ma EUR, a nie ma PLN -> usuń całą linię (to cena dla zagranicy)
            if (line.includes('EUR') && !line.includes('PLN')) return null;

            // Jeśli ma obie waluty, usuń część EUR i słowo Global
            return line.replace(/(\/)?\s*\d+[\s\d]*EUR.*?(Global|\)|$)/gi, '') // Usuń kwotę EUR
                .replace(/\(Global\)/gi, '') // Usuń słowo Global
                .replace(/\(Polska\)/gi, '') // Usuń słowo Polska (bo jest domyślne)
                .trim();
        }
        // FILTR GLOBALNY (Chcemy EUR)
        else {
            // Jeśli linia ma PLN, a nie ma EUR -> usuń całą linię
            if (line.includes('PLN') && !line.includes('EUR')) return null;

            // Jeśli ma obie waluty, usuń część PLN i słowo Polska
            return line.replace(/\/?\s*\d+[\s\d]*PLN.*?(Polska|\)|$)/gi, '') // Usuń kwotę PLN
                .replace(/\(Polska\)/gi, '') // Usuń słowo Polska
                .replace(/\(Global\)/gi, '') // Usuń słowo Global (bo jest domyślne)
                .trim();
        }
    }).filter(line => line !== null); // Usuń puste

    // V15 FIX: Zamiana brzydkich placeholderów na profesjonalny tekst
    const joined = cleanLines.join('\n').replace(/\n{3,}/g, '\n\n');
    let final = joined;

    // Dodaj to przed returnem
    if (isPL) {
        final = final.replace(/Brak danych.*/ig, "Opcja standardowa (w cenie)");
    } else {
        final = final.replace(/Information not available.*/ig, "Standard option (included)");
    }
    return final;
}

// --- TTS ---
app.post('/api/tts', async (req, res) => {
    try {
        const { text, languageCode = 'pl-PL' } = req.body;
        if (!text) return res.status(400).json({ error: 'Text required' });
        const langMap: any = { 'pl': 'pl-PL', 'en': 'en-US', 'de': 'de-DE', 'ru': 'ru-RU' };
        const targetLang = langMap[languageCode] || languageCode;

        const cleanText = text
            .replace(/[*#_`~\[\]()]/g, '')
            .replace(/-/g, ' ')
            .replace(/\n/g, '. ')
            .replace(/PLN/g, 'złotych')
            .replace(/EUR/g, 'euro');

        const audioBuffer = await synthesizeSpeech(cleanText, targetLang);
        const audioBase64 = Buffer.from(audioBuffer).toString('base64');
        res.json({ audioContent: audioBase64 });
    } catch (error) {
        console.error('TTS Error:', error);
        res.status(500).json({ error: 'TTS Failed' });
    }
});

// --- WIDGETY ---
const widgetTranslations: any = {
    pl: { availability: "Dostępność", choose: "Wybierz Termin", book: "Rezerwuj", calculating: "Kalkulacja Trasy...", tomorrow: "Jutro", start: "Start", dest: "Cel", navigate: "Nawiguj w Google Maps", live_traffic: "Ruch na żywo" },
    en: { availability: "Availability", choose: "Select Date", book: "Book Now", calculating: "Calculating Route...", tomorrow: "Tomorrow", start: "Start", dest: "Destination", navigate: "Navigate in Google Maps", live_traffic: "Live Traffic" },
    de: { availability: "Verfügbarkeit", choose: "Termin wählen", book: "Buchen", calculating: "Routenberechnung...", tomorrow: "Morgen", start: "Start", dest: "Ziel", navigate: "In Google Maps öffnen", live_traffic: "Aktueller Verkehr" },
    ru: { availability: "Доступность", choose: "Выберите дату", book: "Бронировать", calculating: "Расчет маршрута...", tomorrow: "Завтра", start: "Старт", dest: "Цель", navigate: "Открыть в Google Maps", live_traffic: "Пробки онлайн" }
};

// --- CHAT ---
app.post('/api/chat', async (req, res) => {
    try {
        const { query, language } = req.body;
        console.log(`\n[CHAT V62] Msg: "${query}" Lang: ${language}`);

        // 1. Detekcja języka
        let validLang = 'pl';
        if (language && typeof language === 'string') {
            if (language.includes('en')) validLang = 'en';
            else if (language.includes('de')) validLang = 'de';
            else if (language.includes('ru')) validLang = 'ru';
        }

        const wl = widgetTranslations[validLang];

        // --- HARDCODED INTENTS (V45 BUSINESS LOGIC) ---
        // Tutaj przechwytujemy kafelki "Test Your Agent", żeby dać idealną, "marketingową" odpowiedź
        // i wymusić pokazanie konkretnego widżetu.

        const lowerQuery = query.toLowerCase();
        let hardcodedAnswer = null;
        let hardcodedWidget = null;

        // 1. JEZYKI
        if (lowerQuery.includes('ilu językach') || lowerQuery.includes('many languages') || lowerQuery.includes('wie viele sprachen') || lowerQuery.includes('скольких языках')) {
            hardcodedAnswer = STATIC_RESPONSES.languages[validLang as keyof typeof STATIC_RESPONSES.languages];
        }

        // 2. PREZENTACJA PRODUKTÓW (Karuzela)
        else if (
            lowerQuery.includes('prezentujesz produkty') ||
            lowerQuery.includes('present products') ||
            lowerQuery.includes('demonstrate products') || // <--- ADDED
            lowerQuery.includes('show how you') || // <--- ADDED
            lowerQuery.includes('produkte präsentieren') ||
            lowerQuery.includes('produktpräsentationen') || // <--- ADDED
            lowerQuery.includes('zeigen sie') || // <--- ADDED
            lowerQuery.includes('презентацию продуктов')
        ) {
            const rawAnswer = STATIC_RESPONSES.product_demo[validLang as keyof typeof STATIC_RESPONSES.product_demo];
            hardcodedAnswer = typeof rawAnswer === 'string' ? rawAnswer : JSON.stringify(rawAnswer); // Safety check
            hardcodedWidget = 'carousel';
        }

        // 3. KALENDARZ (Rezerwacja)
        // Obsługuje kafelek "Zarezerwuj termin..." ORAZ kliknięcie w karuzeli
        else if (lowerQuery.includes('zarezerwuj') || lowerQuery.includes('book') || lowerQuery.includes('buchen') || lowerQuery.includes('записаться') || lowerQuery.includes('termin')) {
            // Dodatkowe sprawdzenie, żeby nie łapać przypadkowych zdań
            if (lowerQuery.includes('konsultacji') || lowerQuery.includes('meeting') || lowerQuery.includes('termin') || lowerQuery.includes('встречу') || lowerQuery.includes('консульт')) {
                hardcodedAnswer = STATIC_RESPONSES.calendar_intro[validLang as keyof typeof STATIC_RESPONSES.calendar_intro];
                hardcodedWidget = 'calendar';
            }
        }

        // 4. MAPY (Dojazd)
        // Obsługuje kafelek "Pokaż Mapę Dojazdu" ORAZ kliknięcie w karuzeli
        else if (lowerQuery.includes('mapę') || lowerQuery.includes('mapa') || lowerQuery.includes('map') || lowerQuery.includes('karte') || lowerQuery.includes('карту')) {
            if (lowerQuery.includes('dojazdu') || lowerQuery.includes('show') || lowerQuery.includes('anzeigen') || lowerQuery.includes('показать')) {
                hardcodedAnswer = STATIC_RESPONSES.maps_intro[validLang as keyof typeof STATIC_RESPONSES.maps_intro];
                hardcodedWidget = 'map';
            }
        }

        // === EXECUTION ===
        // Jeśli znaleźliśmy gotowca, zwracamy go NATYCHMIAST (pomijamy RAG i Gemini)
        if (hardcodedAnswer) {
            console.log(`🚀 [FAST TRACK] Serving hardcoded response for: "${query}"`);

            // Sugestie też możemy dać statyczne, żeby pasowały do kontekstu
            let suggestions = [];
            if (hardcodedWidget === 'carousel') {
                // Po karuzeli nie dajemy sugestii, bo user ma klikać w karuzelę, 
                // ALE możemy dać opcje powrotu
                suggestions = validLang === 'pl' ? ["Pokaż cennik usług", "Umów spotkanie"] : ["Show price list", "Book a meeting"];
            } else {
                suggestions = validLang === 'pl' ? ["Jak działa Silent Logs?", "Pokaż cennik usług"] : ["How does Silent Logs work?", "Show price list"];
            }

            return res.json({
                response: hardcodedAnswer,
                suggestions: suggestions,
                widget: hardcodedWidget, // 'carousel', 'calendar', 'map'
                sources: [] // Brak źródeł RAG przy gotowcach
            });
        }

        // Detekcja intencji
        // V37 INTENT DETECTION (Precyzyjny filtr)
        // Szukamy słów związanych ściśle z pieniędzmi, a nie ogólnie z ofertą.
        const priceKeywords = [
            'cena', 'ceny', 'koszt', 'koszty', 'cennik', 'ile kosztuje', 'pakiety', 'abonament', 'wdrożenie', // PL
            'price', 'pricing', 'cost', 'costs', 'how much', 'rates', 'plan', 'subscription', 'setup fee',   // EN
            'preis', 'kosten', 'wieviel', 'gebühr', 'paket', // DE
            'цена', 'цены', 'стоимость', 'сколько', 'тариф', 'пакет', 'прайс' // RU
        ];

        // Wykluczenia - słowa, które mogą sugerować "o ofercie", ale nie o cenie
        const exclusionKeywords = [
            'jak działa', 'how works', 'how to', 'funkcje', 'features', 'dlaczego', 'why',
            'widoczność', 'visibility', 'traffic', 'ruch', 'prezentacja', 'demo', 'misja', 'kłamie', 'lie'
        ];



        // Logika: Ma słowo cenowe ORAZ nie ma słowa wykluczającego
        const hasPriceKeyword = priceKeywords.some(k => lowerQuery.includes(k));
        const hasExclusion = exclusionKeywords.some(k => lowerQuery.includes(k));

        // Specjalny wyjątek: Jeśli user pyta "Co zawiera pakiet X", to jest to hybryda (Pricing + Features),
        // ale nasz nowy Prompt V34 to obsługuje (pole 'features'), więc traktujemy to jako PriceIntent.
        const isPackageContentQuestion = lowerQuery.includes('pakiet') || lowerQuery.includes('package');

        const isPriceIntent = (hasPriceKeyword && !hasExclusion) || isPackageContentQuestion;

        // --- WIDGET LOGIC ---
        let forcedAnswer = null;
        let skipRAG = false;
        let activeWidget = null;

        const isMapIntent = ['mapa', 'dojazd', 'trafić', 'route', 'office', 'biura', 'adres', 'karte', 'map', 'показать карту', 'anzeigen'].some(w => query.toLowerCase().includes(w));
        // V59 Fix: Add RU Booking Keywords
        const isCalendarIntent = ['zarezerwuj', 'termin', 'spotkanie', 'book', 'meeting', 'konsultacj', 'buchen', 'бронь', 'calendar', 'забронировать', 'консультацию', 'назначить', 'встречу'].some(w => query.toLowerCase().includes(w));
        const isVideoIntent = !isPriceIntent && !isMapIntent && !isCalendarIntent && ['pokaż', 'prezentujesz', 'produkty', 'wideo', 'show', 'video', 'demo', 'visual', 'покажи'].some(w => query.toLowerCase().includes(w));

        // --- V60 NARRATIVE DICTIONARY ---
        const narrativeRules = {
            pl: {
                carousel: "Prezentuję produkty nie tylko w formie tekstu, ale i w formie interaktywnej karuzeli obrazków, wideo i widżetów.",
                booking: "Oto interaktywny kalendarz, za pomocą którego mogę automatycznie umawiać klientów na dogodny termin spotkania z Twoim handlowcem lub konsultantem.",
                map: "Oto mapa, za pomocą której mogę precyzyjnie nawigować Twojego klienta w drodze do biura, magazynu lub na teren inwestycji deweloperskiej."
            },
            en: {
                carousel: "I present products not only as text but also as an interactive carousel of images, videos, and widgets.",
                booking: "Here is an interactive calendar that I can use to automatically schedule clients for a convenient meeting time with your salesperson or consultant.",
                map: "Here is a map that I can use to precisely navigate your client to the office, warehouse, or development site."
            },
            de: {
                carousel: "Ich präsentiere Produkte nicht nur als Text, sondern auch als interaktives Karussell aus Bildern, Videos und Widgets.",
                booking: "Hier ist ein interaktiver Kalender, mit dem ich Kunden automatisch für einen günstigen Termin mit Ihrem Vertriebsmitarbeiter oder Berater einplanen kann.",
                map: "Hier ist eine Karte, mit der ich Ihren Kunden präzise zum Büro, Lager oder zur Baustelle navigieren kann."
            },
            ru: {
                carousel: "Я представляю продукты не только в виде текста, но и в виде интерактивной карусели изображений, видео и виджетов.",
                booking: "Вот интерактивный календарь, с помощью которого я могу автоматически записывать клиентов на удобное время встречи с вашим продавцом или консультантом.",
                map: "Вот карта, с помощью которой я могу точно направить вашего клиента к офису, складу или строительной площадке."
            }
        };

        const currentNarrative = narrativeRules[validLang as keyof typeof narrativeRules] || narrativeRules['en'];

        if (isMapIntent && !isPriceIntent) {
            const mapData = await calculateDistance("Warszawa");
            activeWidget = { type: 'MAP_ROUTE', data: { ...mapData, labels: wl } };
            forcedAnswer = currentNarrative.map; // V60 Narrative
            skipRAG = true;
        }
        else if (isCalendarIntent && !isPriceIntent) {
            activeWidget = { type: 'CALENDAR_BOOKING', data: { date: wl.tomorrow, slots: [{ time: "10:00", available: true }], labels: wl } };
            forcedAnswer = currentNarrative.booking; // V60 Narrative
            skipRAG = true;
        }
        else if (isVideoIntent) {
            // V59: Reconstructed Carousel Data
            const langSuffix = validLang.toUpperCase();
            // Fallback for RU images to EN if needed, or specific RU
            const imgSuffix = validLang === 'ru' ? 'EN' : langSuffix;

            const carouselItems = [
                {
                    id: 'calendar',
                    type: 'image',
                    src: `/pics/cal_${imgSuffix}.png`,
                    title: validLang === 'ru' ? 'Календарь' : (validLang === 'pl' ? 'Kalendarz' : 'Calendar'),
                    query: validLang === 'ru' ? 'Забронировать консультацию' : (validLang === 'pl' ? 'Zarezerwuj termin konsultacji' : (validLang === 'de' ? 'Beratungstermin buchen' : 'Book a consultation meeting'))
                },
                {
                    id: 'maps',
                    type: 'image',
                    src: `/pics/map_${imgSuffix}.png`,
                    title: 'Google Maps',
                    query: validLang === 'ru' ? 'Показать карту' : (validLang === 'pl' ? 'Pokaż Mapa Dojazdu' : 'Show Map')
                },
                {
                    id: 'silent_logs',
                    type: 'video',
                    src: '/videos/log_dashboard.mp4',
                    title: 'Silent Logs',
                    query: validLang === 'ru' ? 'Как работает Silent Logs?' : (validLang === 'pl' ? 'Jak działa Silent Logs?' : 'How Silent Logs works?')
                }
            ];

            activeWidget = { type: 'MEDIA_CAROUSEL', data: { items: carouselItems } };
            forcedAnswer = currentNarrative.carousel; // V60 Narrative
            skipRAG = true;
        }

        // --- RAG SEARCH (V31 MULTIPLEXING - TARGETED SHOTS) ---
        let contextString = "";
        let sourcesForFrontend: any[] = [];

        if (!skipRAG) {
            try {
                let allResults: any[] = [];

                if (isPriceIntent) {
                    // STRATEGIA MULTIPLEX: 3 Równoległe zapytania.
                    // To obchodzi limit znaków Vertexa. Pobieramy osobny snippet dla każdego pakietu.
                    const queries = validLang === 'pl'
                        ? [
                            "cena pakiet Start wdrożenie abonament",
                            "cena pakiet Pro-Growth wdrożenie abonament",
                            "cena pakiet Enterprise wdrożenie abonament"
                        ]
                        : [
                            // V34: Tuning zapytań EN (Dodanie "Lead Machine" i "Digital Foundation")
                            "price Start package Digital Foundation setup subscription EUR Global",
                            "price Pro-Growth Lead Machine setup subscription EUR Global",
                            "price Enterprise package custom setup subscription EUR Global"
                        ];

                    console.log(`[RAG Multiplex]: Sending ${queries.length} targeted queries...`);

                    // Wykonaj 3 zapytania równolegle
                    const resultsArray = await Promise.all(queries.map(q => vertexSearch.search(q)));

                    // Spłaszcz wyniki do jednej listy
                    allResults = resultsArray.flat();

                } else {
                    // STRATEGIA STANDARD: Pojedyncze zapytanie dla innych tematów
                    // Ale wzbogacone o słowa kluczowe
                    let databaseQuery = query;

                    // V43: CROSS-LINGUAL ANCHORING
                    // Dokumenty są po polsku. Jeśli user pyta po EN/DE/RU, 
                    // doklejamy polskie słowa kluczowe, żeby Vertex trafił w treść PDF-a.
                    if (validLang === 'en') databaseQuery += " (szukaj w: szczegóły, opis, funkcje, zasady)";
                    else if (validLang === 'de') databaseQuery += " (szukaj w: szczegóły, opis, funkcje, zasady)";
                    else if (validLang === 'ru') databaseQuery += " (szukaj w: szczegóły, opis, funkcje, zasady)";
                    else databaseQuery += " szczegóły informacje strategia opis";

                    console.log(`[RAG Single]: "${databaseQuery}"`);
                    allResults = await vertexSearch.search(databaseQuery);
                }

                // DEDUPLIKACJA WYNIKÓW (Bo Start mógł się pojawić w kilku zapytaniach)
                const uniqueContent = new Set();
                const cleanResults = allResults.filter((r: any) => {
                    if (!r.content) return false;
                    // Używamy pierwszych 100 znaków jako "odcisku palca" duplikatu
                    const snippet = r.content.substring(0, 100);
                    if (uniqueContent.has(snippet)) return false;
                    uniqueContent.add(snippet);
                    return true;
                });

                // Budowanie kontekstu dla modelu (Zwiększamy limit do 15 snippetów, żeby zmieścić wszystkie ceny)
                contextString = cleanResults.slice(0, 15).map((r: any) => `\nSOURCE CONTENT [${r.title}]:\n${r.content}\n`).join('\n');

                // Budowanie źródeł dla frontendu
                const uniqueTitles = new Set();
                sourcesForFrontend = cleanResults
                    .filter((r: any) => {
                        let title = r.title || "Document";
                        if (title.toUpperCase().includes("SUMMARY")) {
                            if (validLang === 'pl') title = "✨ Podsumowanie AI";
                            else if (validLang === 'en') title = "✨ AI Summary";
                            else if (validLang === 'de') title = "✨ KI-Zusammenfassung";
                            else if (validLang === 'ru') title = "✨ AI РЕЗЮМЕ";
                        }
                        r.displayTitle = title;

                        if (uniqueTitles.has(title)) return false;
                        uniqueTitles.add(title);
                        return true;
                    })
                    .slice(0, 3)
                    .map((r: any, index: number) => ({ id: index + 1, title: r.displayTitle }));

                // [DEBUG] V31: Logowanie aby potwierdzić, że mamy dane
                console.log("\n--- [RAG V31 MULTIPLEX RESULT] ---");
                // Szukamy kluczowych cen w pobranym tekście, żebyś wiedział od razu w terminalu
                // [DEBUG V31] SILENCED
                // console.log("Start (1500):", checkPrice("1 500"));
                // console.log("Pro (5000):", checkPrice("5 000"));
                // console.log("Enterprise (20000):", checkPrice("20 000"));
                console.log("----------------------------------\n");

            } catch (err) {
                console.error("[RAG ERROR]", err);
            }
        }


        // === V14 MARKET TARGETING (MOVED TO PROMPT MODULE) === 
        // Logic imported via getPricingPrompt

        // --- SYSTEM CONTEXT CONSTRUCTION (V44 MODULAR) ---
        let intentInstructions = "";

        if (isPriceIntent) {
            console.log("💰 [INTENT]: PRICING MODE");
            intentInstructions = getPricingPrompt(validLang);
        } else {
            console.log("🗣️ [INTENT]: CONVERSATION MODE");
            intentInstructions = getConversationPrompt(validLang);
        }

        // 2. Sklejenie głównego promptu
        const systemContext = `
        You are Veritas AI Voice Assistant, a specialized AI for business automation (NextStep-Web).
        Your name is NEX.
        CURRENT OPERATING LANGUAGE: ${validLang.toUpperCase()}
        
        CONTEXT FROM DATABASE:
        ${contextString}
        
        USER REQUEST: "${query}"
        
        INSTRUCTIONS:
        1. **LANGUAGE PRIORITY:** Answer strictly in ${validLang}.
        ${intentInstructions}
        3. **FORMAT:** Use Bold for key terms.
        `;

        // --- GEMINI RESPONSE PROCESSING (V44 MODULAR) ---
        let parsed = { answer: "", suggestions: [] as string[] };

        try {
            const answerData = await geminiEngine.generateResponse(query, systemContext);
            let rawResponse = answerData.response || "";

            if (isPriceIntent) {
                // === ŚCIEŻKA CENNIKA ===
                try {
                    const cleanJson = rawResponse.replace(/```json/g, '').replace(/```/g, '').trim();
                    const jsonObj = JSON.parse(cleanJson);
                    parsed.answer = convertJsonToMarkdown(jsonObj, validLang);
                } catch (e) {
                    // Fallback jeśli model nie zwrócił JSON
                    parsed.answer = cleanResponseText(rawResponse);
                }

                // Sugestie statyczne... (zostawiasz jak było)
                const packageSuggestions = {
                    pl: ["Co zawiera pakiet Start?", "Co zawiera pakiet PRO-Growth?", "Co zawiera pakiet Enterprise?"],
                    en: ["What is in Start Package?", "What is in PRO-Growth?", "What is in Enterprise?"],
                    de: ["Was beinhaltet Start?", "Was beinhaltet PRO-Growth?", "Was beinhaltet Enterprise?"],
                    ru: ["Что входит w pakiet Start?", "Что w pakiecie PRO-Growth?", "Что w pakiecie Enterprise?"]
                };
                parsed.suggestions = packageSuggestions[validLang as keyof typeof packageSuggestions] || packageSuggestions['en'];

            } else {
                // === ŚCIEŻKA ROZMOWY ===
                // Tutaj używamy naszego super-sanitizera
                parsed.answer = cleanResponseText(rawResponse);

                // Dynamiczne sugestie
                if (answerData.suggestions && answerData.suggestions.length > 0) {
                    parsed.suggestions = answerData.suggestions;
                } else {
                    const defaultSuggestions = {
                        pl: ["Jak działa Silent Logs?", "Umów spotkanie", "Pokaż mapę"],
                        en: ["How does Silent Logs work?", "Book a meeting", "Show map"],
                        de: ["Wie funktioniert Silent Logs?", "Termin buchen", "Karte anzeigen"],
                        ru: ["Как работает Silent Logs?", "Записаться на встречу", "Показать карту"]
                    };
                    parsed.suggestions = defaultSuggestions[validLang as keyof typeof defaultSuggestions] || defaultSuggestions['en'];
                }
            }

        } catch (e) {
            console.error("Gemini Critical Error", e);
            parsed.answer = "System unavailable.";
        }

        // --- GLOBALNY FILTR (FINAL POLISH) ---
        // Upewniamy się, że żaden JSON nie wyciekł, chyba że to tabelka Markdown
        if (!parsed.answer.startsWith('###')) {
            parsed.answer = cleanResponseText(parsed.answer);
        }

        // 4. Wysłanie odpowiedzi
        res.json({
            response: parsed.answer,
            suggestions: parsed.suggestions,
            widget: activeWidget, // Widgety (mapa, kalendarz) działają niezależnie
            sources: sourcesForFrontend
        });

    } catch (e) {
        console.error("CRITICAL:", e);
        res.status(500).json({ error: "Server Error" });
    }
});

app.listen(PORT, () => console.log(`Backend running on ${PORT}`));