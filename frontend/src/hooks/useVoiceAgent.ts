import { useState, useEffect, useRef, useCallback } from 'react';

// Definicje typów dla Web Speech API
interface IWindow extends Window {
    webkitSpeechRecognition: any;
    SpeechRecognition: any;
}

export const useVoiceAgent = (initialLang: string = 'pl-PL') => {
    const [isListening, setIsListening] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [transcript, setTranscript] = useState('');
    const [error, setError] = useState<string | null>(null);

    const recognitionRef = useRef<any>(null);
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const langRef = useRef(initialLang);

    // Update lang ref when prop changes
    useEffect(() => {
        langRef.current = initialLang;
        if (recognitionRef.current) {
            recognitionRef.current.lang = initialLang;
        }
    }, [initialLang]);

    // Inicjalizacja STT (Speech-to-Text)
    useEffect(() => {
        const { webkitSpeechRecognition, SpeechRecognition } = window as unknown as IWindow;
        const Recognition = SpeechRecognition || webkitSpeechRecognition;

        if (Recognition) {
            const recognition = new Recognition();
            recognition.lang = langRef.current;
            recognition.continuous = false; // Nagraj jedno zdanie i przestań
            recognition.interimResults = true; // Pokazuj tekst w trakcie mówienia

            recognition.onstart = () => setIsListening(true);

            recognition.onresult = (event: any) => {
                const current = event.resultIndex;
                const resultTranscript = event.results[current][0].transcript;
                setTranscript(resultTranscript);
            };

            recognition.onend = () => setIsListening(false);

            recognition.onerror = (event: any) => {
                // Ignoruj błąd 'no-speech' (częsty, gdy użytkownik milczy)
                if (event.error !== 'no-speech') {
                    console.warn('Voice recognition error:', event.error);
                    setError('Nie udało się rozpoznać mowy.');
                }
                setIsListening(false);
            };

            recognitionRef.current = recognition;
        } else {
            setError('Twoja przeglądarka nie obsługuje wybierania głosowego.');
        }
    }, []);

    const startListening = useCallback(() => {
        setError(null);
        setTranscript('');
        if (recognitionRef.current) {
            try {
                recognitionRef.current.lang = langRef.current;
                recognitionRef.current.start();
            } catch (e) {
                console.log('Recognition already started');
            }
        } else {
            setError('Twoja przeglądarka nie obsługuje wybierania głosowego.');
        }
    }, []);

    const stopListening = useCallback(() => {
        if (recognitionRef.current) {
            recognitionRef.current.stop();
        }
    }, []);

    // Funkcja TTS (Text-to-Speech) - Base64 Handler
    const speak = useCallback(async (text: string) => {
        if (!text) return;

        try {
            setIsSpeaking(true);

            // Wywołanie bezpiecznego endpointu backendowego
            // Przekazujemy dynamicznie język z langRef.current
            const response = await fetch('http://localhost:8080/api/tts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text, languageCode: langRef.current }),
            });

            if (!response.ok) throw new Error('TTS Backend Error');

            const data = await response.json();

            if (!data.audioContent) throw new Error('No audio in response');

            // Odtwarzanie Base64 bezpośrednio (Data URI)
            const audioSrc = `data:audio/mp3;base64,${data.audioContent}`;

            if (audioRef.current) {
                audioRef.current.pause();
                audioRef.current = null;
            }

            const audio = new Audio(audioSrc);
            audioRef.current = audio;

            audio.onended = () => {
                setIsSpeaking(false);
            };

            await audio.play();

        } catch (err) {
            console.error('Playback error:', err);
            setIsSpeaking(false);
            setError('Błąd lektora.');
        }
    }, []);

    const cancelSpeech = useCallback(() => {
        if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current = null;
            setIsSpeaking(false);
        }
    }, []);

    return {
        isListening,
        isSpeaking,
        transcript,
        error,
        startListening,
        stopListening,
        speak,
        cancelSpeech
    };
};
