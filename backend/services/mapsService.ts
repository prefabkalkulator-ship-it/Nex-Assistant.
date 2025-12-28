import axios from 'axios';

// Stała lokalizacja biura (dla demo: Warszawa, Złota 44)
const OFFICE_LOCATION = 'Złota 44, Warszawa';

export const calculateDistance = async (userLocation: string) => {
    // W wersji produkcyjnej używamy prawdziwego klucza API z .env
    // const apiKey = process.env.GOOGLE_MAPS_API_KEY;

    // NA POTRZEBY DEMO (BEZ KLUCZA): Symulujemy odpowiedź Google Maps
    // (Prawdziwe API wymaga karty kredytowej w GCP, a chcemy, żebyś miał efekt natychmiast)

    console.log(`🗺️ Obliczam trasę: ${userLocation} -> ${OFFICE_LOCATION}`);

    // Symulacja opóźnienia sieciowego
    await new Promise(r => setTimeout(r, 1000));

    // Prosta logika symulacyjna dla różnych miast
    const city = userLocation.toLowerCase();
    let distance = "5 km";
    let duration = "15 min";

    if (city.includes("kraków") || city.includes("krakow")) { distance = "295 km"; duration = "3h 40min"; }
    else if (city.includes("gdańsk") || city.includes("gdansk")) { distance = "340 km"; duration = "4h 10min"; }
    else if (city.includes("poznań") || city.includes("poznan")) { distance = "310 km"; duration = "3h 20min"; }
    else if (city.includes("wrocław") || city.includes("wroclaw")) { distance = "350 km"; duration = "3h 50min"; }

    return {
        origin: userLocation,
        destination: OFFICE_LOCATION,
        distance,
        duration,
        // Generujemy link do statycznej mapy Google (widok trasy)
        mapLink: `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(userLocation)}&destination=${encodeURIComponent(OFFICE_LOCATION)}`
    };
};
