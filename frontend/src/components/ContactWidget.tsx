import { useState } from 'react';
import { Send, CheckCircle } from 'lucide-react';

export const ContactWidget = () => {
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [isSubmitted, setIsSubmitted] = useState(false);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        // Symulacja wysyłki
        setTimeout(() => {
            setIsSubmitted(true);
        }, 800);
    };

    if (isSubmitted) {
        return (
            <div className="bg-green-50 border border-green-200 rounded-xl p-6 flex flex-col items-center justify-center text-center animate-in fade-in zoom-in duration-500">
                <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mb-3">
                    <CheckCircle className="w-6 h-6 text-green-600" />
                </div>
                <h3 className="font-bold text-green-800">Dziękujemy!</h3>
                <p className="text-sm text-green-700 mt-1">
                    Dane zostały wysłane. Ekspert odezwie się wkrótce.
                </p>
            </div>
        );
    }

    return (
        <div className="bg-white border-2 border-veritas-border rounded-xl p-5 shadow-brutal max-w-sm">
            <h3 className="font-bold text-veritas-text mb-3 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
                Zostaw kontakt
            </h3>
            <p className="text-sm text-gray-500 mb-4 leading-relaxed">
                Nasz zespół przygotuje precyzyjną odpowiedź i wróci do Ciebie.
            </p>

            <form onSubmit={handleSubmit} className="flex flex-col gap-3">
                <input
                    type="email"
                    placeholder="Twój e-mail"
                    className="w-full bg-veritas-bg border border-veritas-border rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                />
                <input
                    type="tel"
                    placeholder="Numer telefonu (opcjonalnie)"
                    className="w-full bg-veritas-bg border border-veritas-border rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                />
                <button
                    type="submit"
                    className="w-full bg-veritas-black text-white py-2.5 rounded-lg font-bold text-sm hover:bg-gray-800 transition-colors flex items-center justify-center gap-2"
                >
                    <Send className="w-4 h-4" />
                    Wyślij zgłoszenie
                </button>
            </form>
        </div>
    );
};
