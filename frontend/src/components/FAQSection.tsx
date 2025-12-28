import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface FAQItem {
    question: string;
    answer: string;
}

interface FAQSectionProps {
    data: {
        faq_header: string;
        faq_1_q: string;
        faq_1_a: string;
        faq_2_q: string;
        faq_2_a: string;
        faq_3_q: string;
        faq_3_a: string;
        // opcjonalne kolejne
        faq_4_q?: string;
        faq_4_a?: string;
        faq_5_q?: string;
        faq_5_a?: string;
    };
}

export const FAQSection = ({ data }: FAQSectionProps) => {
    const [openIndex, setOpenIndex] = useState<number | null>(null);

    // Dynamic FAQ Data from Translations
    const faqData: FAQItem[] = [
        { question: data.faq_1_q, answer: data.faq_1_a },
        { question: data.faq_2_q, answer: data.faq_2_a },
        { question: data.faq_3_q, answer: data.faq_3_a },
    ];

    // Optional items (if defined in translations)
    if (data.faq_4_q && data.faq_4_a) {
        faqData.push({ question: data.faq_4_q, answer: data.faq_4_a });
    }
    if (data.faq_5_q && data.faq_5_a) {
        faqData.push({ question: data.faq_5_q, answer: data.faq_5_a });
    }
    if ((data as any).faq_6_q && (data as any).faq_6_a) {
        faqData.push({ question: (data as any).faq_6_q, answer: (data as any).faq_6_a });
    }

    const toggleFAQ = (index: number) => {
        setOpenIndex(openIndex === index ? null : index);
    };

    // Schema.org FAQPage data generator
    const faqSchema = {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": faqData.map(item => ({
            "@type": "Question",
            "name": item.question,
            "acceptedAnswer": {
                "@type": "Answer",
                "text": item.answer
            }
        }))
    };

    return (
        <section className="max-w-4xl mx-auto my-16 px-4">
            {/* Inject Schema for Bots */}
            <script type="application/ld+json">
                {JSON.stringify(faqSchema)}
            </script>

            <h2 className="text-3xl md:text-4xl font-display font-black text-center mb-10 text-veritas-text">
                {data.faq_header}
            </h2>

            <div className="flex flex-col gap-4">
                {faqData.map((item, index) => (
                    <div
                        key={index}
                        className="bg-white border-2 border-veritas-text rounded-xl shadow-brutal overflow-hidden transition-all duration-300"
                    >
                        <button
                            onClick={() => toggleFAQ(index)}
                            className="w-full flex justify-between items-center p-5 text-left bg-white hover:bg-veritas-bg transition-colors"
                        >
                            <span className="font-bold text-lg md:text-xl text-veritas-text pr-4">
                                {item.question}
                            </span>
                            {openIndex === index ? (
                                <ChevronUp className="w-6 h-6 text-primary shrink-0" />
                            ) : (
                                <ChevronDown className="w-6 h-6 text-veritas-text/50 shrink-0" />
                            )}
                        </button>

                        <div
                            className={`px-5 overflow-hidden transition-all duration-300 ease-in-out ${openIndex === index ? 'max-h-96 pb-5 opacity-100' : 'max-h-0 opacity-0'
                                }`}
                        >
                            <p className="text-veritas-text/80 leading-relaxed border-t border-dashed border-veritas-border pt-4">
                                {item.answer}
                            </p>
                        </div>
                    </div>
                ))}
            </div>
        </section>
    );
};
