import React from 'react';

interface CarouselProps {
    lang: string; // 'pl', 'en', 'de', 'ru'
    // Legacy props compat to prevent crashes if App.tsx passes them
    data?: any;
    onCardClick: (action: string) => void;
    labels?: any;
}

export const MediaWidget: React.FC<CarouselProps> = ({ lang, onCardClick }) => {
    // 1. Normalizacja języka
    const currentLang = (lang || 'pl').toLowerCase().substring(0, 2);
    const fileSuffix = currentLang.toUpperCase(); // PL, EN, DE, RU

    // 2. SŁOWNIK TREŚCI (Zaktualizowany Marketingowo)
    const CONTENT: any = {
        pl: {
            cal_title: "Kalendarz",
            cal_btn: "Umów spotkanie",
            map_title: "Google Maps",
            map_btn: "Pokaż dojazd",
            sl_title: "Silent Logs",
            sl_btn: "Odkryj Tajną Broń", // <--- Marketingowe hasło
            price_title: "Cennik Usług",
            price_btn: "Sprawdź pakiety",
            action_cal: "Zarezerwuj termin konsultacji",
            action_map: "Pokaż Mapę Dojazdu",
            action_sl: "Jak działa Silent Logs?",
            action_price: "Pokaż cennik usług"
        },
        en: {
            cal_title: "Calendar",
            cal_btn: "Book a meeting",
            map_title: "Google Maps",
            map_btn: "Show directions",
            sl_title: "Silent Logs",
            sl_btn: "Secret Weapon", // <--- Marketingowe hasło
            price_title: "Pricing",
            price_btn: "Check packages",
            action_cal: "Book a consultation meeting",
            action_map: "Show Map Directions",
            action_sl: "How does Silent Logs work?",
            action_price: "Show price list"
        },
        de: {
            cal_title: "Kalender",
            cal_btn: "Termin buchen",
            map_title: "Google Maps",
            map_btn: "Anfahrt zeigen",
            sl_title: "Silent Logs",
            sl_btn: "Geheimwaffe", // <--- Marketingowe hasło
            price_title: "Preise",
            price_btn: "Pakete prüfen",
            action_cal: "Beratungstermin buchen",
            action_map: "Anfahrtskarte anzeigen",
            action_sl: "Wie funktioniert Silent Logs?",
            action_price: "Preisliste anzeigen"
        },
        ru: {
            cal_title: "Календарь",
            cal_btn: "Записаться",
            map_title: "Google Maps",
            map_btn: "Показать маршрут",
            sl_title: "Silent Logs",
            sl_btn: "Секретное Оружие", // <--- Marketingowe hasło
            price_title: "Цены",
            price_btn: "Проверить пакеты",
            action_cal: "Записаться на консультацию",
            action_map: "Показать карту проезда",
            action_sl: "Как работает Silent Logs?",
            action_price: "Покажи прайс-лист"
        }
    };

    const t = CONTENT[currentLang] || CONTENT.en;

    // 3. KONFIGURACJA KAFELKÓW (Musi być 4 elementy)
    const cards = [
        // --- KAFELEK 1: KALENDARZ ---
        {
            id: 'calendar',
            type: 'image',
            title: t.cal_title,
            src: `/pics/cal_${fileSuffix}.png`,
            buttonText: t.cal_btn,
            actionQuery: t.action_cal
        },
        // --- KAFELEK 2: MAPY ---
        {
            id: 'map',
            type: 'image',
            title: t.map_title,
            src: `/pics/map_${fileSuffix}.png`,
            buttonText: t.map_btn,
            actionQuery: t.action_map
        },
        // --- KAFELEK 3: SILENT LOGS (Wideo) ---
        {
            id: 'silent_logs',
            type: 'video',
            title: t.sl_title,
            src: `/videos/log_dashboard.mp4`,
            buttonText: t.sl_btn,
            actionQuery: t.action_sl
        },
        // --- KAFELEK 4: CENNIK (CSS Fallback) ---
        {
            id: 'pricing',
            type: 'css_fallback',
            title: t.price_title,
            src: '', // Brak pliku, używamy CSS
            buttonText: t.price_btn,
            actionQuery: t.action_price
        }
    ];

    return (
        <div className="flex overflow-x-auto space-x-4 p-4 pb-6 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent">
            {cards.map((card) => (
                <div
                    key={card.id}
                    className="min-w-[200px] w-[200px] bg-white rounded-xl shadow-md overflow-hidden hover:shadow-lg transition-shadow border border-gray-100 flex-shrink-0 cursor-pointer group flex flex-col"
                    onClick={() => onCardClick(card.actionQuery)}
                >
                    {/* SEKCJA MEDIÓW (Wideo / Obrazek / CSS) */}
                    <div className="relative h-28 w-full bg-gray-50 overflow-hidden">

                        {/* WIDEO (Silent Logs) */}
                        {card.type === 'video' && (
                            <video
                                src={card.src}
                                className="w-full h-full object-cover opacity-90 group-hover:opacity-100 transition-opacity"
                                autoPlay
                                muted
                                loop
                                playsInline
                            />
                        )}

                        {/* OBRAZEK (Kalendarz / Mapy) */}
                        {card.type === 'image' && (
                            <img
                                src={card.src}
                                alt={card.title}
                                className="w-full h-full object-contain p-2 group-hover:scale-105 transition-transform duration-300"
                                onError={(e) => { e.currentTarget.src = "https://placehold.co/400x300?text=IMG"; }}
                            />
                        )}

                        {/* CENNIK (CSS Gradient - Zamiast brakującego obrazka) */}
                        {card.type === 'css_fallback' && (
                            <div className="w-full h-full bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center group-hover:scale-105 transition-transform duration-300">
                                <div className="text-white text-center drop-shadow-md">
                                    <span className="text-3xl font-bold">$</span>
                                    <span className="text-2xl font-light mx-1">|</span>
                                    <span className="text-3xl font-bold">€</span>
                                </div>
                            </div>
                        )}

                    </div>

                    {/* TREŚĆ (Tytuł i Przycisk) */}
                    <div className="p-3 flex-grow flex flex-col justify-between">
                        <h3 className="font-bold text-gray-800 text-sm mb-2 text-center">{card.title}</h3>
                        <button className={`w-full text-white text-xs py-2 px-3 rounded-lg transition-colors ${card.id === 'silent_logs'
                            ? 'bg-indigo-600 hover:bg-indigo-700 font-bold tracking-wide' // Wyróżniony przycisk dla "Tajnej Broni"
                            : 'bg-blue-600 hover:bg-blue-700'
                            }`}>
                            {card.buttonText}
                        </button>
                    </div>
                </div>
            ))}
        </div>
    );
};
