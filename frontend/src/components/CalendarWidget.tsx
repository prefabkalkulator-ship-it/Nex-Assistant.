import React, { useState } from 'react';
import { Calendar, CheckCircle, Clock } from 'lucide-react';

interface Slot {
    time: string;
    available: boolean;
}

interface CalendarLabels {
    availability?: string;
    choose?: string;
    book?: string;
}

interface CalendarData {
    date: string;
    slots: Slot[];
    labels?: CalendarLabels;
}

export const CalendarWidget: React.FC<{ data: CalendarData }> = ({ data }) => {
    const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
    const [isBooked, setIsBooked] = useState(false);

    const handleBooking = () => {
        if (!selectedSlot) return;
        // Tutaj w przyszłości wyślemy POST do backendu
        setIsBooked(true);
    };

    if (isBooked) {
        return (
            <div className="my-4 w-full max-w-sm bg-green-50 border border-green-200 rounded-xl p-6 flex flex-col items-center text-center animate-in zoom-in">
                <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center text-white mb-3 shadow-lg">
                    <CheckCircle className="w-6 h-6" />
                </div>
                <h3 className="font-display font-bold text-lg text-green-800">Spotkanie Potwierdzone!</h3>
                <p className="text-green-700 text-sm mt-1">
                    Termin: {data.date}, godz. {selectedSlot}.<br />
                    Wysłaliśmy zaproszenie na Twój e-mail.
                </p>
            </div>
        );
    }

    return (
        <div className="my-4 w-full max-w-sm bg-white rounded-xl overflow-hidden border border-veritas-border shadow-brutal animate-in fade-in zoom-in duration-300">
            {/* Header */}
            <div className="bg-primary p-4 text-white flex justify-between items-center">
                <div className="flex items-center gap-2">
                    <Calendar className="w-5 h-5" />
                    <span className="font-display font-bold">{data.labels?.choose || 'Wybierz Termin'}</span>
                </div>
                <span className="text-xs font-mono bg-white/20 px-2 py-1 rounded">
                    30 MIN
                </span>
            </div>

            {/* Body */}
            <div className="p-6 bg-veritas-bg">
                <p className="text-sm text-veritas-text/60 font-bold uppercase mb-4 tracking-wider">
                    {data.labels?.availability || 'Dostępność'}: {data.date}
                </p>

                <div className="grid grid-cols-2 gap-3">
                    {data.slots.map((slot) => (
                        <button
                            key={slot.time}
                            disabled={!slot.available}
                            onClick={() => setSelectedSlot(slot.time)}
                            className={`
                        flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-bold border-2 transition-all
                        ${!slot.available
                                    ? 'bg-gray-100 border-transparent text-gray-400 cursor-not-allowed decoration-slice'
                                    : selectedSlot === slot.time
                                        ? 'bg-veritas-text text-white border-veritas-text shadow-md scale-105'
                                        : 'bg-white border-veritas-border text-veritas-text hover:border-primary hover:text-primary'}
                    `}
                        >
                            <Clock className="w-3 h-3" />
                            {slot.time}
                        </button>
                    ))}
                </div>
            </div>

            {/* Footer */}
            <div className="p-4 bg-white border-t border-veritas-border">
                <button
                    onClick={handleBooking}
                    disabled={!selectedSlot}
                    className="w-full bg-primary disabled:bg-gray-300 text-white py-3 rounded-lg font-bold uppercase tracking-widest transition-colors shadow-sm"
                >
                    {data.labels?.book || 'Rezerwuj'}
                </button>
            </div>
        </div>
    );
};
