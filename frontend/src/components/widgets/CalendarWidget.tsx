// components/widgets/CalendarWidget.tsx
import React from 'react';

const CALENDAR_URL = "https://calendar.app.google/w1EePMidYypMP2PU8";

const TEXTS = {
    pl: {
        title: "Rezerwacja terminu",
        badge: "Online",
        loading: "Ładowanie harmonogramu...",
        footer: "* Potwierdzenie otrzymasz na e-mail."
    },
    en: {
        title: "Book an appointment",
        badge: "Online",
        loading: "Loading schedule...",
        footer: "* Confirmation will be sent via email."
    },
    de: {
        title: "Terminbuchung",
        badge: "Online",
        loading: "Zeitplan wird geladen...",
        footer: "* Bestätigung per E-Mail."
    },
    ru: {
        title: "Бронирование встречи",
        badge: "Онлайн",
        loading: "Загрузка расписания...",
        footer: "* Подтверждение придет на email."
    }
};

interface CalendarProps {
    lang?: string;
}

export const CalendarWidget: React.FC<CalendarProps> = ({ lang = 'pl' }) => {
    const currentLang = (lang.toLowerCase().substring(0, 2) as keyof typeof TEXTS) || 'en';
    const t = TEXTS[currentLang] || TEXTS.en;

    return (
        <div className="w-full max-w-md bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden my-4 flex flex-col font-sans animate-fade-in-up">
            {/* Nagłówek */}
            <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-3 flex items-center justify-between">
                <span className="text-white font-bold text-sm flex items-center gap-2">
                    📅 {t.title}
                </span>
                <span className="bg-white/20 text-white text-[10px] px-2 py-0.5 rounded-full">
                    {t.badge}
                </span>
            </div>

            {/* Iframe - ZMNIEJSZONA WYSOKOŚĆ (h-[340px]) - Dopasowana do Mapy */}
            <div className="w-full h-[340px] bg-white relative">
                <iframe
                    src={CALENDAR_URL}
                    width="100%" height="100%" frameBorder="0" title={t.title}
                    className="w-full h-full"
                    sandbox="allow-forms allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
                    allow="camera; microphone; autoplay; clipboard-write; encrypted-in-picture; web-share"
                    scrolling="yes"
                ></iframe>

                <div className="absolute inset-0 bg-gray-50 flex items-center justify-center -z-10 text-gray-400 text-xs">
                    <svg className="animate-spin h-5 w-5 mr-3 text-blue-500" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    {t.loading}
                </div>
            </div>

            {/* Stopka */}
            <div className="bg-gray-50 px-4 py-2 border-t border-gray-100 text-center">
                <p className="text-[10px] text-gray-400">
                    {t.footer}
                </p>
            </div>
        </div>
    );
};
