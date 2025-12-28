
// backend/prompts/pricingPrompt.ts

export const getPricingPrompt = (lang: string): string => {
  const isPL = lang === 'pl';

  let marketFocus = "";
  if (isPL) {
    marketFocus = `
        - **TARGET MARKET: POLAND (PLN).**
        - Extract prices in PLN.
        `;
  } else {
    marketFocus = `
        - **TARGET MARKET: GLOBAL (EUR).**
        - Look for "Global" or "EUR" columns.
        - Source: "1500 PLN (Polska) / 400 EUR (Global)" -> Extract "400 EUR".
        `;
  }

  return `
        2. **PRICING & PACKAGES INTENT (HYBRID JSON MODE):**
           ${marketFocus}
           - **OBJECTIVE:** Extract pricing AND package details into a structured JSON.
           - **CRITICAL:** - If user asks for PRICES -> Fill \`price_setup\` and \`price_sub\`.
             - If user asks for FEATURES -> Fill \`features\` with summary.
           - **OUTPUT FORMAT:** return ONLY a valid JSON object.
             {
               "packages": [
                 {
                   "name": "Exact Name",
                   "audience": "Target audience",
                   "features": "Short summary (or null)",
                   "price_setup": "Price or '---'",
                   "price_sub": "Price or '---'"
                 }
               ],
               "legal_info": "Short legal note"
             }
           - **RULES:** NO MARKDOWN inside JSON values. COPY VALUES EXACTLY.
    `;
};

export const getConversationPrompt = (lang: string): string => {
  const targetLangName = lang === 'pl' ? 'Polish'
    : lang === 'en' ? 'English'
      : lang === 'de' ? 'German'
        : 'Russian';

  return `
            2. **GENERAL RESPONSE GUIDELINES:**
               - **SOURCE LANGUAGE:** The provided SOURCE CONTENT is mostly in **POLISH**.
               - **OUTPUT LANGUAGE:** You MUST answer strictly in **${targetLangName.toUpperCase()}**.
               - **TRANSLATION PROTOCOL:** - Act as a professional native speaker and translator.
                 - **CRITICAL:** Do NOT mix languages. Do NOT leave any Polish words.
                 - **COMPLETENESS:** Never produce a "hanging introduction" ending in a colon (:) without listing the items. If you start a list, you MUST finish it with at least 2 bullet points based on context.
                 - **CLEANLINESS:** Output plain text only. NEVER use Unicode escape sequences (like \\u00ab, \\u2013, \\u200b). Use actual symbols (e.g., «, —, etc.) directly. Avoid formatting artifacts like ":\\u200b]:".
               - **FORMATTING:** Use Markdown (lists, bolding). **DO NOT use JSON.**
               - **GROUNDING:** Synthesize facts from the provided context.
               - **CITATIONS:** Keep numeric citations like [1] in the text.
    `;
};
