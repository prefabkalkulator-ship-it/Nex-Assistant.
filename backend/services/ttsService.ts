import textToSpeech from '@google-cloud/text-to-speech';
import fs from 'fs';

const client = new textToSpeech.TextToSpeechClient();

export const synthesizeSpeech = async (text: string, languageCode: string = 'pl-PL') => {
    // Walidacja klucza (Security Check)
    const keyPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
    if (keyPath && !fs.existsSync(keyPath)) {
        console.warn(`⚠️ Warning: Google Key file Check failed at ${keyPath}, but proceeding (ADC might handle it).`);
    }

    // Logika doboru głosu (Voice Selection Logic)
    let voiceName = 'pl-PL-Wavenet-B'; // Domyślny PL
    let ssmlGender = 'MALE';

    if (languageCode.startsWith('en')) {
        voiceName = 'en-US-Neural2-D';
        languageCode = 'en-US';
    } else if (languageCode.startsWith('de')) {
        voiceName = 'de-DE-Neural2-B';
        languageCode = 'de-DE';
    } else if (languageCode.startsWith('ru')) {
        // Fallback for Russian if needed, default standard male
        voiceName = 'ru-RU-Wavenet-D';
        languageCode = 'ru-RU';
    }

    const request = {
        input: { text },
        voice: {
            languageCode,
            name: voiceName,
            ssmlGender: ssmlGender as "MALE" | "FEMALE"
        },
        audioConfig: {
            audioEncoding: 'MP3' as const,
            effectsProfileId: ['headphone-class-device']
        },
    };

    try {
        const [response] = await client.synthesizeSpeech(request);
        if (!response.audioContent) throw new Error('No audio content received from Google');

        // Zwracamy Buffer, kontroler zamieni to na Base64
        return response.audioContent;
    } catch (error) {
        console.error("TTS Service Error:", error);
        throw error;
    }
};
