import React from 'react';
import { Check } from 'lucide-react';

interface PricingPackage {
    name: string;
    price: string;
    features: string[];
}

interface PricingWidgetProps {
    data: PricingPackage[];
    lang: 'pl' | 'en' | 'de' | 'ru';
}

const DISCLAIMERS = {
    pl: "* Nota prawna: Przedstawione ceny nie stanowią oferty handlowej w rozumieniu Art. 66 Par. 1 Kodeksu Cywilnego. Wymagają finalnej weryfikacji podczas audytu.",
    en: "* Legal Disclaimer: Prices presented are estimates and do not constitute a binding commercial offer. Final valuation requires an audit.",
    de: "* Rechtlicher Hinweis: Die angegebenen Preise sind Schätzungen und stellen kein verbindliches Angebot dar. Endgültige Bewertung erfordert ein Audit.",
    ru: "* Юридическое примечание: Представленные цены являются ориентировочными и не являются оferтой. Требуется аудит."
};

const NO_FEATURES_TEXT = {
    pl: "Brak wyszczególnionych funkcji.",
    en: "No features listed.",
    de: "Keine Funktionen aufgelistet.",
    ru: "Функции не указаны."
};

export const PricingWidget: React.FC<PricingWidgetProps> = ({ data, lang }) => {
    if (!data || data.length === 0) return null;

    return (
        <div className="w-full my-4 grid grid-cols-1 md:grid-cols-3 gap-4">
            {data.map((pkg: any, idx) => {
                // V59.1 Emergency Fix: Defensive Coding
                const safeFeatures = Array.isArray(pkg.features) ? pkg.features : [];
                const safeName = pkg.name || "Package";
                // V11 Fix: Handle Object Price Leakage
                const rawPrice = pkg.displayPrice || pkg.price || "Contact for details";
                const safePrice = (typeof rawPrice === 'string') ? rawPrice : JSON.stringify(rawPrice).replace(/["{}]/g, '');

                // Robust Bestseller ID Check (V61 Strict)
                const isPro = pkg.id === 'pro';

                return (
                    <div
                        key={idx}
                        className={`
              relative p-4 rounded-xl border-2 flex flex-col gap-3 shadow-brutal transition-transform hover:scale-[1.02]
              ${isPro ? 'bg-primary/5 border-primary' : 'bg-white border-veritas-border'}
            `}
                    >
                        {isPro && (
                            <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-white text-[10px] uppercase font-bold px-2 py-1 rounded-full shadow-sm">
                                Bestseller
                            </div>
                        )}

                        <h4 className="font-display font-bold text-lg text-center mt-1">
                            {safeName}
                        </h4>

                        <div className="text-center">
                            <span className="text-sm font-mono font-bold text-veritas-text/80 block">
                                {safePrice}
                            </span>
                        </div>

                        <div className="h-px w-full bg-veritas-border/20 my-1"></div>

                        {safeFeatures.length > 0 ? (
                            <ul className="flex flex-col gap-2 text-xs text-veritas-text/70">
                                {safeFeatures.map((feat: string, fIdx: number) => (
                                    <li key={fIdx} className="flex items-start gap-2">
                                        <Check className="w-3 h-3 text-primary shrink-0 mt-[2px]" />
                                        <span>{feat}</span>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="mt-4 text-xs text-gray-400 italic text-center">
                                {NO_FEATURES_TEXT[lang] || NO_FEATURES_TEXT['en']}
                            </p>
                        )}
                    </div>
                );
            })}
            <div className="md:col-span-3 mt-4 text-[10px] text-gray-400 border-t border-veritas-border/30 pt-2 italic text-center">
                {DISCLAIMERS[lang] || DISCLAIMERS['en']}
            </div>
        </div>
    );
};
