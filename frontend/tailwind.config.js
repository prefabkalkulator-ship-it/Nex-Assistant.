/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                // Nowy kolor główny ze screena
                "primary": "#eb6347",
                "primary-dark": "#d45035", // Lekko ciemniejszy dla hovera

                // Tła i teksty
                "veritas-bg": "#f8f6f6",
                "veritas-text": "#1b100e",
                "veritas-border": "#e7d4d0",
                "veritas-black": "#211411", // Ciemne tło dla sekcji video
            },
            fontFamily: {
                "display": ["Space Grotesk", "sans-serif"],
                "body": ["Noto Sans", "sans-serif"],
            },
            borderRadius: {
                "pill": "9999px",
                "xl": "12px",
            },
            boxShadow: {
                'brutal': '6px 6px 0px 0px rgba(27, 16, 14, 1)', // Mocniejszy cień jak na screenie
                'soft': '0 4px 20px rgba(0,0,0,0.05)',
            }
        },
    },
    plugins: [],
}
