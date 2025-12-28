import React from 'react';
import { MapPin, Navigation, Clock } from 'lucide-react';

interface MapLabels {
    calculating: string;
    live_traffic?: string;
    start: string;
    dest: string;
    navigate: string;
}

interface MapData {
    origin: string;
    destination: string;
    distance: string;
    duration: string;
    mapLink: string;
    labels?: MapLabels;
}

export const MapWidget: React.FC<{ data: MapData }> = ({ data }) => {
    return (
        <div className="my-4 w-full max-w-md bg-white rounded-xl overflow-hidden border border-veritas-border shadow-brutal animate-in fade-in zoom-in duration-300">
            {/* Nagłówek Mapy */}
            <div className="bg-veritas-black p-4 text-white flex justify-between items-center">
                <div className="flex items-center gap-2">
                    <Navigation className="w-5 h-5 text-primary" />
                    <span className="font-display font-bold">{data.labels?.calculating || "Kalkulacja Trasy"}</span>
                </div>
                <span className="text-xs font-mono bg-white/10 px-2 py-1 rounded text-primary">{data.labels?.live_traffic || "LIVE TRAFFIC"}</span>
            </div>

            {/* Wizualizacja Trasy (Schematyczna) */}
            <div className="bg-veritas-bg p-6 relative">
                {/* Linia łącząca */}
                <div className="absolute left-[29px] top-10 bottom-10 w-0.5 bg-veritas-border border-l-2 border-dashed border-veritas-text/20"></div>

                {/* Punkt A: Klient */}
                <div className="flex items-center gap-4 mb-6 relative z-10">
                    <div className="w-8 h-8 rounded-full bg-white border-2 border-veritas-text flex items-center justify-center shrink-0">
                        <div className="w-3 h-3 bg-gray-400 rounded-full"></div>
                    </div>
                    <div>
                        <p className="text-xs text-veritas-text/50 uppercase font-bold">{data.labels?.start || "Start"}</p>
                        <p className="font-bold text-veritas-text">{data.origin}</p>
                    </div>
                </div>

                {/* Info o czasie (Środek) */}
                <div className="ml-12 mb-6">
                    <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-3 py-1 rounded-full text-sm font-bold border border-primary/20">
                        <Clock className="w-4 h-4" />
                        {data.duration} ({data.distance})
                    </div>
                </div>

                {/* Punkt B: Biuro */}
                <div className="flex items-center gap-4 relative z-10">
                    <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center shrink-0 shadow-lg animate-bounce">
                        <MapPin className="w-4 h-4 text-white" />
                    </div>
                    <div>
                        <p className="text-xs text-primary uppercase font-bold">{data.labels?.dest || "Cel"}</p>
                        <p className="font-bold text-veritas-text">Veritas AI HQ (Warszawa)</p>
                    </div>
                </div>
            </div>

            {/* Footer z Akcją */}
            <div className="p-4 bg-white border-t border-veritas-border">
                <a
                    href={data.mapLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 w-full bg-veritas-text text-white py-3 rounded-lg font-bold hover:bg-black transition-colors"
                >
                    <Navigation className="w-4 h-4" />
                    {data.labels?.navigate || "Nawiguj w Google Maps"}
                </a>
            </div>
        </div>
    );
};
