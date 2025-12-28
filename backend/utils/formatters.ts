
// backend/utils/formatters.ts

/**
 * 🧹 TEXT SANITIZER V44 (Diamond Grade)
 * - Odpakowuje JSON.
 * - Usuwa \u200b, \n (literals), cudzysłowy.
 * - Usuwa [Veritas...pdf], zostawia [1].
 * - Konwertuje JSON cennika na Markdown.
 */

export const cleanResponseText = (text: string): string => {
    if (!text) return "";
    let cleaned = text.trim();

    // 1. JSON UNWRAP (Smart)
    if (cleaned.startsWith('{') || cleaned.startsWith('"')) {
        try {
            // Próba parsowania, jeśli to JSON
            if (cleaned.startsWith('{')) {
                const obj = JSON.parse(cleaned);
                const values = Object.values(obj);
                if (values.length > 0) {
                    // Szukamy pierwszego długiego stringa
                    const bestMatch = values.find(v => typeof v === 'string' && v.length > 5);
                    // Force string conversion to prevent runtime errors
                    const candidate = bestMatch || values[0];
                    if (candidate !== undefined && candidate !== null) {
                        cleaned = String(candidate);
                    }
                }
            }
        } catch (e) { /* ignore parse error, treat as text */ }
    }

    // 2. ODKLEJANIE CUDZYSŁOWÓW I UNICODE
    // Usuwa otaczające cudzysłowy, jeśli zostały (np. "Tekst")
    if (cleaned.startsWith('"') && cleaned.endsWith('"')) {
        cleaned = cleaned.slice(1, -1);
    }

    // Usuwa \u200b (Zero Width Space) i inne śmieci
    // eslint-disable-next-line no-control-regex
    cleaned = cleaned.replace(/[\u200B-\u200D\uFEFF]/g, '');

    // Zamienia dosłowne "\n" na prawdziwy znak nowej linii
    cleaned = cleaned.replace(/\\n/g, '\n');

    // 3. CZYSZCZENIE CYTATÓW (Filename Killer)
    // Usuwa [Veritas...pdf], [Dokumenty Google]
    cleaned = cleaned.replace(/\[[^\]]*?\.pdf[^\]]*?\]/gi, "");
    cleaned = cleaned.replace(/\[[^\]]*?Dokumenty Google[^\]]*?\]/gi, "");

    // Usuwa puste nawiasy []
    cleaned = cleaned.replace(/\[\s*\]/g, "");

    // 4. KOSMETYKA
    cleaned = cleaned.replace(/\.\./g, ".");
    cleaned = cleaned.replace(/\s+\./g, ".");
    cleaned = cleaned.replace(/\s\s+/g, ' ');

    return cleaned.trim();
};

export const convertJsonToMarkdown = (obj: any, lang: string) => {
    let md = "";
    const isPL = lang === 'pl';

    const clean = (val: string | null | undefined) => {
        if (!val || val === 'null' || val.includes('not available') || val.includes('Brak')) return "---";
        return val.replace(/<\/?[^>]+(>|$)/g, "").trim(); // Usuwa HTML
    };

    const LABELS = {
        pl: { setup: "Wdrożenie", sub: "Abonament", title: "Pakiety Wdrożeniowe", feats: "W pakiecie" },
        en: { setup: "Setup", sub: "Subscription", title: "Deployment Packages", feats: "Includes" },
        de: { setup: "Einrichtung", sub: "Abo", title: "Implementierungspakete", feats: "Inbegriffen" },
        ru: { setup: "Внедрение", sub: "Подписка", title: "Пакеты внедрения", feats: "Включено" }
    };

    const INTROS = {
        pl: "Oto szczegóły naszych pakietów:",
        en: "Here are the details of our packages:",
        de: "Hier sind die Details unserer Pakete:",
        ru: "Вот подробности наших пакетов:"
    };

    const currentLabels = lang.includes('de') ? LABELS.de : (lang.includes('ru') ? LABELS.ru : (isPL ? LABELS.pl : LABELS.en));
    const currentIntro = lang.includes('de') ? INTROS.de : (lang.includes('ru') ? INTROS.ru : (isPL ? INTROS.pl : INTROS.en));

    const modelData = obj.investment_model || obj.introduction || currentIntro;
    if (typeof modelData === 'string') md += `${modelData}\n\n`;

    const packages = obj.packages || obj.items;

    if (Array.isArray(packages)) {
        md += `### ${currentLabels.title}\n`;
        packages.forEach((p: any) => {
            md += `\n**${clean(p.name)}**\n`;
            if (p.audience && p.audience !== "null") md += `* _${clean(p.audience)}_\n`;
            if (p.features && p.features.length > 5) md += `* ${currentLabels.feats}: ${clean(p.features)}\n`;

            let setup = clean(p.price_setup || p.setup_price);
            let sub = clean(p.price_sub || p.subscription_price);

            if (setup !== "---" || sub !== "---" || (!p.features && setup === "---")) {
                md += `* ${currentLabels.setup}: **${setup}**\n`;
                md += `* ${currentLabels.sub}: **${sub}**\n`;
            }
        });
    }

    const legal = obj.legal_info;
    if (legal && legal.length < 200) md += `\n_${clean(legal)}_\n`;

    return md;
};
