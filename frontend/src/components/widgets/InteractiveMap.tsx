// components/widgets/InteractiveMap.tsx
import React, { useState, useEffect } from 'react';
import { MapPin, Navigation, CarFront, Loader2, AlertTriangle } from 'lucide-react';

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_KEY || "";

const OFFICE_LOCATION = {
    lat: 52.2318,
    lng: 21.0060,
    address: "Pałac Kultury i Nauki, Warszawa"
};

const TEXTS = {
    pl: {
        status_init: "Kliknij 'Moja lokalizacja', aby obliczyć trasę",
        status_locating: "Pobieranie Twojej lokalizacji...",
        status_calculating: "Lokalizacja pobrana. Obliczam trasę...",
        status_success: "Trasa wyznaczona!",
        status_error_geo: "Brak dostępu do lokalizacji.",
        status_error_route: "Nie udało się obliczyć trasy.",
        btn_location: "Moja lokalizacja",
        btn_calculating: "Obliczam...",
        btn_navigate: "Nawiguj",
        label_goal: "Cel",
        label_traffic: "Czas rzeczywisty (Google Traffic)",
        error_api: "Błąd konfiguracji API",
        error_preview: "Podgląd mapy niedostępny"
    },
    en: {
        status_init: "Click 'My Location' to calculate route",
        status_locating: "Getting your location...",
        status_calculating: "Location found. Calculating route...",
        status_success: "Route calculated!",
        status_error_geo: "Location access denied.",
        status_error_route: "Could not calculate route.",
        btn_location: "My Location",
        btn_calculating: "Calculating...",
        btn_navigate: "Navigate",
        label_goal: "Destination",
        label_traffic: "Real-time traffic",
        error_api: "API Configuration Error",
        error_preview: "Map preview unavailable"
    },
    de: {
        status_init: "Klicken Sie auf 'Mein Standort' für Route",
        status_locating: "Standort wird abgerufen...",
        status_calculating: "Standort gefunden. Berechne Route...",
        status_success: "Route berechnet!",
        status_error_geo: "Kein Standortzugriff.",
        status_error_route: "Route konnte nicht berechnet werden.",
        btn_location: "Mein Standort",
        btn_calculating: "Berechne...",
        btn_navigate: "Navigieren",
        label_goal: "Ziel",
        label_traffic: "Echtzeit-Verkehr",
        error_api: "API-Konfigurationsfehler",
        error_preview: "Kartenvorschau nicht verfügbar"
    },
    ru: {
        status_init: "Нажмите 'Мое местоположение' для маршрута",
        status_locating: "Получение геолокации...",
        status_calculating: "Геолокация получена. Расчет...",
        status_success: "Маршрут построен!",
        status_error_geo: "Нет доступа к геолокации.",
        status_error_route: "Не удалось проложить маршрут.",
        btn_location: "Мое местоположение",
        btn_calculating: "Вычисление...",
        btn_navigate: "Навигация",
        label_goal: "Цель",
        label_traffic: "Реальное время (пробки)",
        error_api: "Ошибка конфигурации API",
        error_preview: "Предпросмотр недоступен"
    }
};

declare global {
    interface Window {
        google: any;
    }
}

interface MapProps {
    lang?: string;
}

export const InteractiveMap: React.FC<MapProps> = ({ lang = 'pl' }) => {
    const currentLang = (lang.toLowerCase().substring(0, 2) as keyof typeof TEXTS) || 'en';
    const t = TEXTS[currentLang] || TEXTS.en;

    const [userLocation, setUserLocation] = useState<{ lat: number, lng: number } | null>(null);
    const [status, setStatus] = useState<string>(t.status_init);
    const [travelTime, setTravelTime] = useState<string | null>(null);
    const [isLocating, setIsLocating] = useState(false);
    const [isApiLoaded, setIsApiLoaded] = useState(false);
    const [iframeError, setIframeError] = useState(false);

    useEffect(() => {
        if (!isLocating && !travelTime) {
            setStatus(t.status_init);
        }
    }, [currentLang]);

    useEffect(() => {
        if (!GOOGLE_MAPS_API_KEY) {
            setStatus(t.error_api);
            return;
        }
        if (window.google && window.google.maps) {
            setIsApiLoaded(true);
            return;
        }
        const script = document.createElement('script');
        script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}&libraries=places&loading=async`;
        script.async = true;
        script.defer = true;
        script.onload = () => setIsApiLoaded(true);
        document.head.appendChild(script);
    }, []);

    const handleGetLocation = () => {
        if (!isApiLoaded) return;
        setIsLocating(true);
        setStatus(t.status_locating);

        if (!navigator.geolocation) {
            setStatus(t.status_error_geo);
            setIsLocating(false);
            return;
        }
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const { latitude, longitude } = position.coords;
                setUserLocation({ lat: latitude, lng: longitude });
                setStatus(t.status_calculating);
                calculateRealRoute(latitude, longitude);
            },
            () => {
                setStatus(t.status_error_geo);
                setIsLocating(false);
            }
        );
    };

    const calculateRealRoute = (lat: number, lng: number) => {
        if (!window.google || !window.google.maps) return;
        const directionsService = new window.google.maps.DirectionsService();
        const request = {
            origin: { lat, lng },
            destination: OFFICE_LOCATION,
            travelMode: window.google.maps.TravelMode.DRIVING,
            drivingOptions: { departureTime: new Date(), trafficModel: 'bestguess' }
        };
        directionsService.route(request, (result: any, status: any) => {
            setIsLocating(false);
            if (status === window.google.maps.DirectionsStatus.OK) {
                const leg = result.routes[0].legs[0];
                const duration = leg.duration_in_traffic?.text || leg.duration?.text;
                setTravelTime(duration);
                setStatus(t.status_success);
            } else {
                setStatus(t.status_error_route);
            }
        });
    };

    const handleNavigate = () => {
        const dest = encodeURIComponent(OFFICE_LOCATION.address);
        let url = `https://www.google.com/maps/dir/?api=1&destination=${dest}&travelmode=driving`;
        if (userLocation) {
            url += `&origin=${userLocation.lat},${userLocation.lng}`;
        }
        window.open(url, '_blank');
    };

    return (
        <div className="w-full max-w-md bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden my-4 flex flex-col font-sans">
            {/* ZMIANA 1: Wysokość mapy h-36 -> h-48 (Większa o ok. 30%)
            */}
            <div className="relative h-48 bg-gray-100">

                {/* ZMIANA 2: Pozycjonowanie badge'a (Cel: PKiN)
                   Jest: top-12 right-2 (Przesunięty w dół, by nie zasłaniać przycisków)
                */}
                <div className="absolute top-12 right-2 z-10 w-max max-w-[70%]">
                    <div className="bg-white/95 backdrop-blur-sm px-2.5 py-1 rounded-md shadow-sm border border-gray-200 flex items-center gap-1.5">
                        <MapPin className="w-3 h-3 text-blue-600 shrink-0" />
                        <span className="text-[10px] font-semibold text-gray-700 truncate">
                            {t.label_goal}: {OFFICE_LOCATION.address}
                        </span>
                    </div>
                </div>

                {!GOOGLE_MAPS_API_KEY ? (
                    <div className="flex items-center justify-center h-full text-xs text-red-500 font-bold bg-red-50">{t.error_api}</div>
                ) : iframeError ? (
                    <div className="flex flex-col items-center justify-center h-full text-xs text-gray-500 bg-gray-50">
                        <AlertTriangle className="w-6 h-6 text-gray-300 mb-2" />
                        <p>{t.error_preview}</p>
                    </div>
                ) : (
                    <iframe
                        width="100%" height="100%" frameBorder="0" style={{ border: 0 }} loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                        src={`https://www.google.com/maps/embed/v1/place?key=${GOOGLE_MAPS_API_KEY}&q=${encodeURIComponent(OFFICE_LOCATION.address)}`}
                        allowFullScreen onError={() => setIframeError(true)}
                    ></iframe>
                )}
            </div>

            <div className="p-4">
                <div className="mb-4 text-center min-h-[50px] flex flex-col justify-center items-center">
                    <p className="text-xs text-gray-500 font-medium flex items-center gap-1.5">
                        {isLocating && <Loader2 className="w-3 h-3 animate-spin" />}
                        {status}
                    </p>

                    {travelTime && (
                        <div className="mt-2 animate-fade-in-up bg-blue-50 text-blue-800 px-4 py-1.5 rounded-full text-sm font-bold border border-blue-100 shadow-sm flex items-center gap-2">
                            <CarFront className="w-4 h-4" />
                            <span>{travelTime}</span>
                        </div>
                    )}
                </div>

                <div className="flex gap-3">
                    <button
                        onClick={handleGetLocation} disabled={isLocating || !isApiLoaded}
                        className={`flex-1 py-2.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 border group ${isLocating ? 'bg-gray-50 text-gray-400 border-gray-100 cursor-wait' : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50 hover:border-blue-300 hover:text-blue-600'
                            }`}
                    >
                        {isLocating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <MapPin className="w-3.5 h-3.5 text-gray-500 group-hover:text-blue-600" />}
                        {isLocating ? t.btn_calculating : t.btn_location}
                    </button>

                    <button
                        onClick={handleNavigate}
                        className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-2.5 px-3 rounded-lg text-xs font-bold hover:from-blue-700 hover:to-indigo-700 transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2"
                    >
                        <Navigation className="w-3.5 h-3.5 text-white" />
                        {t.btn_navigate}
                    </button>
                </div>

                <div className="pt-3 mt-3 border-t border-gray-100 text-center">
                    <p className="text-[10px] text-gray-400 italic flex items-center justify-center gap-1">
                        <CarFront className="w-3 h-3 opacity-50" />
                        {t.label_traffic}
                    </p>
                </div>
            </div>
        </div>
    );
};
