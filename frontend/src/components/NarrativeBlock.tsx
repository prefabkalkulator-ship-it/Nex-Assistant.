import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { MessageSquare, Play, Volume2, PauseCircle, ArrowRight } from 'lucide-react';

interface NarrativeBlockProps {
    title: string;
    description: string;
    chipQuestion: string;
    predefinedAnswer?: string;
    onNexChipClick: (question: string, answer?: string) => void;
    onPlayAudio?: () => void;
    isPlaying?: boolean;
    isPaused?: boolean;
    videoSrc?: string;
}

export const NarrativeBlock: React.FC<NarrativeBlockProps> = ({
    title,
    description,
    chipQuestion,
    predefinedAnswer,
    onNexChipClick,
    onPlayAudio,
    isPlaying,
    isPaused,
    videoSrc
}) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [isVideoPlaying, setIsVideoPlaying] = useState(false);

    const toggleVideo = () => {
        if (!videoRef.current) return;

        if (videoRef.current.paused) {
            videoRef.current.play();
            setIsVideoPlaying(true);
        } else {
            videoRef.current.pause();
            setIsVideoPlaying(false);
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="group flex flex-col md:grid md:grid-cols-12 bg-white border-2 border-veritas-text rounded-xl shadow-brutal overflow-hidden hover:-translate-y-1 transition-transform duration-300 min-h-[350px]"
        >
            {/* 1. SEKCJA VIDEO (Lewa/Góra - 5 kolumn na desktopie) - FIXED 4:3 RATIO */}
            <div className="md:col-span-5 bg-black flex items-center justify-center relative aspect-[4/3] md:h-auto overflow-hidden border-b-2 md:border-b-0 md:border-r-2 border-veritas-text">
                {videoSrc ? (
                    <div className="relative w-full h-full cursor-pointer" onClick={toggleVideo}>
                        <video
                            ref={videoRef}
                            src={videoSrc}
                            className="w-full h-full object-cover" // FIX
                            playsInline
                            onError={(e) => console.error("Video load error:", videoSrc, e)}
                            onEnded={() => setIsVideoPlaying(false)}
                        // Nie dajemy muted, żeby był dźwięk po kliknięciu
                        />
                        {/* Nakładka Play Button (tylko gdy pauza) */}
                        {!isVideoPlaying && (
                            <div className="absolute inset-0 m-auto w-16 h-16 text-white opacity-80 bg-black/40 rounded-full p-4 pointer-events-none flex items-center justify-center backdrop-blur-sm border border-white/20">
                                <Play className="fill-white w-8 h-8 ml-1" />
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center p-6 text-center w-full h-full relative">
                        <div className="absolute inset-0 bg-gradient-to-t from-veritas-black via-transparent to-white/5 opacity-50"></div>

                        <div className="z-10 bg-primary/20 p-4 rounded-full backdrop-blur-md border border-primary/30 mb-4 animate-pulse">
                            <Play className="text-white fill-white w-8 h-8" />
                        </div>

                        <h3 className="z-10 font-display text-2xl font-bold leading-tight drop-shadow-lg">
                            Zobacz demo
                        </h3>
                        <p className="z-10 text-white/70 text-sm mt-1">AI w akcji</p>

                        <div className="absolute top-4 right-4 bg-white/10 px-3 py-1 rounded-full border border-white/20 text-[10px] font-bold tracking-widest uppercase">
                            Auto-Play
                        </div>
                    </div>
                )}
            </div>

            {/* 2. SEKCJA TREŚCI (Prawa/Dół - 7 kolumn na desktopie) */}
            <div className="md:col-span-7 p-6 md:p-8 flex flex-col bg-white relative">

                {/* Header Sekcji */}
                <div className="flex justify-between items-start mb-4">
                    <h2 className="text-2xl md:text-3xl font-display font-bold text-veritas-text leading-tight">
                        {title}
                    </h2>
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            if (onPlayAudio) onPlayAudio();
                        }}
                        className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center text-primary shrink-0 ml-4 hover:bg-primary hover:text-white transition-colors"
                    >
                        {isPlaying && !isPaused ? (
                            <PauseCircle className="w-5 h-5 animate-pulse" />
                        ) : (
                            <Volume2 className="w-5 h-5" />
                        )}
                    </button>
                </div>

                {/* PRZEWIJANA TREŚĆ (Scrollable Content) - REMOVED FIXED HEIGHT */}
                <div className="mb-6 flex-1 h-auto">
                    <p className="text-veritas-text/80 font-body leading-relaxed text-sm md:text-base border-l-2 border-primary/30 pl-4 whitespace-pre-wrap h-auto">
                        {description}
                    </p>
                </div>

                {/* Sekcja Inputu/Chipa - RESPONSYWNA */}
                <div className="mt-auto">
                    <button
                        onClick={() => onNexChipClick(chipQuestion, predefinedAnswer)}
                        className="w-full flex items-center justify-between p-2 pl-4 bg-veritas-bg border border-veritas-border rounded-2xl hover:border-primary transition-all group/btn h-auto min-h-[56px]"
                    >
                        {/* Tekst pytania: flex-1, text-left, whitespace-normal (zawijanie!) */}
                        <div className="flex items-center gap-3 text-veritas-text/60 text-sm flex-1 text-left mr-2">
                            <MessageSquare className="w-4 h-4 shrink-0" />
                            <span className="font-medium whitespace-normal break-words leading-tight py-1">
                                "{chipQuestion}"
                            </span>
                        </div>

                        {/* Przycisk WYŚLIJ: shrink-0 (niezgniatalny) */}
                        <div className="shrink-0 w-10 h-10 bg-primary text-white rounded-xl shadow-sm flex items-center justify-center group-hover/btn:bg-primary-dark transition-colors">
                            < ArrowRight className="w-5 h-5" />
                        </div>
                    </button>
                </div>
            </div>
        </motion.div>
    );
};
