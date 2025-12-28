import { Helmet } from 'react-helmet';

export const SEO = () => {
    const schemaData = {
        "@context": "https://schema.org",
        "@type": "Organization",
        "name": "Veritas AI",
        "url": "https://nextstep-web.com",
        "logo": "https://nextstep-web.com/logo.png",
        "description": "Autonomiczne strony internetowe oparte na technologii RAG i Gemini 2.5 Flash.",
        "sameAs": [
            "https://www.linkedin.com/company/veritas-ai",
            "https://twitter.com/veritas_ai"
        ],
        "service": {
            "@type": "Service",
            "name": "Agentic Web Implementation",
            "description": "Transformacja tradycyjnych stron w API dla agentów AI. Wdrożenia RAG, integracje z Google SearchGPT i Gemini.",
            "provider": {
                "@type": "Organization",
                "name": "Veritas AI"
            }
        }
    };

    return (
        <Helmet>
            {/* Podstawowe Meta */}
            <title>Veritas AI | Agentic Web & RAG Solutions</title>
            <meta name="description" content="Autonomiczne strony internetowe (Agentic Web) dla biznesu. Wdróż technologię RAG i stań się widoczny dla SearchGPT, Gemini i Perplexity. Zwiększ konwersję dzięki AI." />
            <meta name="keywords" content="Agentic Web, RAG, Gemini 2.5, SearchGPT, AI Website, Chatbot B2B, Automatyzacja Sprzedaży" />
            <meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1" />

            {/* OpenGraph (Social Media & AI Agents) */}
            <meta property="og:title" content="Veritas AI | Twój biznes w erze Agentic Web" />
            <meta property="og:description" content="Nie pozwól, by Twoja strona zniknęła. Wdróż RAG i stań się API dla sztucznej inteligencji." />
            <meta property="og:type" content="website" />
            <meta property="og:url" content="https://nextstep-web.com" />
            <meta property="og:image" content="https://nextstep-web.com/og-image.jpg" />

            {/* JSON-LD Schema.org */}
            <script type="application/ld+json">
                {JSON.stringify(schemaData)}
            </script>
        </Helmet>
    );
};
