import { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import axios from 'axios';
import { NarrativeBlock } from './components/NarrativeBlock';
import { MediaWidget } from './components/MediaWidget';
// import { ContactWidget } from './components/ContactWidget'; // Uncomment if used
import { InteractiveMap } from './components/widgets/InteractiveMap';
import { CalendarWidget } from './components/widgets/CalendarWidget';
import { PricingWidget } from './components/PricingWidget';
import { SEO } from './components/SEO';
import { FAQSection } from './components/FAQSection';
import { MessageSquare, X, Send, Loader2, Mic, PauseCircle, ChevronRight, Play, Volume2, VolumeX } from 'lucide-react';
import { translations } from './translations';
import { content } from './content';

// --- UI DICTIONARY (V58) ---
const UI_TEXTS: any = {
  pl: { rag_header: "Źródła (RAG)", ai_summary: "✨ Podsumowanie AI" },
  en: { rag_header: "Sources (RAG)", ai_summary: "✨ AI Summary" },
  de: { rag_header: "Quellen (RAG)", ai_summary: "✨ KI-Zusammenfassung" },
  ru: { rag_header: "Источники (RAG)", ai_summary: "✨ AI РЕЗЮМЕ" }
};

// --- INTERFEJS WIADOMOŚCI --- 
interface Message {
  type: 'user' | 'bot';
  content: string;
  widget?: { type: string; data: any };
  suggestions?: string[];
  searchResults?: any[];
}

// --- GLOBALNY TYP DLA WEB SPEECH API ---
declare global {
  interface Window {
    webkitSpeechRecognition: any;
  }
}

function App() {
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [inputValue, setInputValue] = useState("");

  // --- JĘZYK ---
  const [lang, setLang] = useState<'pl' | 'en' | 'de' | 'ru'>('pl');
  const t = translations[lang];

  // States dla Mowy
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [currentAudioText, setCurrentAudioText] = useState<string | null>(null);

  // States dla Wideo
  const [isHeroMuted, setIsHeroMuted] = useState(true);

  // Refs
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null); // REF DO AUDIO

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  useEffect(() => {
    if (isChatOpen) {
      setTimeout(() => scrollToBottom(), 100);
    }
  }, [isChatOpen]);

  // --- TTS ---
  const speakText = async (text: string) => {
    if (!text) return;

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }

    // 1. Usuwanie cytatów [1], [1, 2] (Dla uszu)
    let textForSpeech = text.replace(/(\s*\[\d+(?:,\s*\d+)*\])/g, "");

    // 2. Czyszczenie Markdowna
    textForSpeech = textForSpeech
      .replace(/[*#_`~\[\]()]/g, '')
      .replace(/[:|\-]/g, ' ')
      .replace(/\n/g, '. ');

    // FIX RU
    if (lang === 'ru') textForSpeech = textForSpeech.replace(/Nex/g, 'Некс');

    try {
      setIsSpeaking(true);
      setCurrentAudioText(text);
      setIsPaused(false);

      const res = await axios.post('http://localhost:8080/api/tts', {
        text: textForSpeech,
        languageCode: lang
      });

      const audioSrc = `data:audio/mp3;base64,${res.data.audioContent}`;

      if (audioRef.current) {
        audioRef.current.src = audioSrc;
        audioRef.current.play();
        audioRef.current.onended = () => {
          setIsSpeaking(false);
          setIsPaused(false);
        };
      }
    } catch (e) {
      console.error(e);
      setIsSpeaking(false);
    }
  };

  const toggleAudio = () => {
    if (audioRef.current) {
      if (isPaused || audioRef.current.paused) {
        audioRef.current.play();
        setIsPaused(false);
        setIsSpeaking(true);
      } else {
        audioRef.current.pause();
        setIsPaused(true);
      }
    }
  };


  // --- ZMIANA JĘZYKA ---
  const changeLanguage = (newLang: 'pl' | 'en' | 'de' | 'ru') => {
    setLang(newLang);
  };

  // --- SEND MESSAGE ---
  const handleSend = async (text: string) => {
    if (!text.trim()) return;

    // Stop audio
    if (audioRef.current) audioRef.current.pause();
    setIsSpeaking(false);

    const newMsg = { type: 'user', content: text } as Message;
    setMessages(prev => [...prev, newMsg]);
    setIsLoading(true);
    setInputValue("");

    try {
      const res = await axios.post('http://localhost:8080/api/chat', { query: text, language: lang });

      // --- V46 WIDGET ADAPTER (String -> Object) ---
      let widgetData = res.data.widget;
      if (typeof widgetData === 'string') {
        const wType = widgetData;
        const currentLang = lang; // Capture for closure if needed
        const tr = translations[currentLang];

        if (wType === 'carousel') {
          const imgSuffix = currentLang === 'ru' ? 'EN' : currentLang.toUpperCase();
          widgetData = {
            type: 'MEDIA_CAROUSEL',
            data: {
              items: [
                {
                  id: 'calendar',
                  type: 'image',
                  src: `/pics/cal_${imgSuffix}.png`,
                  title: tr.chip_6, // Booking
                  query: tr.chip_6
                },
                {
                  id: 'maps',
                  type: 'image',
                  src: `/pics/map_${imgSuffix}.png`,
                  title: tr.chip_3, // Maps
                  query: tr.chip_3
                },
                {
                  id: 'silent_logs',
                  type: 'video',
                  src: '/videos/log_dashboard.mp4',
                  title: 'Silent Logs',
                  query: tr.faq_3_q
                }
              ]
            }
          };
        } else if (wType === 'calendar') {
          widgetData = {
            type: 'CALENDAR_BOOKING',
            data: {
              date: currentLang === 'pl' ? "Jutro" : "Tomorrow",
              slots: [{ time: "10:00", available: true }, { time: "14:00", available: true }],
              labels: {
                choose: tr.chip_6,
                book: tr.see_button
              }
            }
          };
        } else if (wType === 'map') {
          widgetData = {
            type: 'MAP_ROUTE',
            data: {
              distance: "2.4 km",
              duration: "15 min",
              start: "Warszawa, Centrum",
              end: "NextStep HQ",
              labels: {
                start: "Start",
                dest: "Cel",
                navigate: tr.see_button
              }
            }
          };
        }
      }

      const botMsg: Message = {
        type: 'bot',
        content: res.data.response,
        widget: widgetData,
        suggestions: res.data.suggestions,
        searchResults: res.data.sources
      };

      setMessages(prev => [...prev, botMsg]);
      speakText(res.data.response);
    } catch (e) {
      console.error(e);
      setMessages(prev => [...prev, { type: 'bot', content: "⚠️ Error connecting to Nex." }]);
    } finally {
      setIsLoading(false);
    }
  };

  // --- OBSŁUGA MOWY (SPEECH-TO-TEXT - BROWSER) ---
  const toggleListening = () => {
    if (!('webkitSpeechRecognition' in window)) {
      alert("Brak wsparcia dla STT w tej przeglądarce.");
      return;
    }

    const recognition = new window.webkitSpeechRecognition();
    recognition.lang = lang === 'pl' ? 'pl-PL' : lang === 'en' ? 'en-US' : lang === 'de' ? 'de-DE' : 'ru-RU';
    recognition.continuous = false;

    recognition.onresult = (event: any) => {
      const txt = event.results[0][0].transcript;
      setInputValue(txt);
      handleSend(txt);
    };
    recognition.start();
  };

  // --- NARRATIVE AUDIO HANDLER ---
  const handleNarrativeAudio = (textToRead: string) => {
    if (currentAudioText === textToRead && isSpeaking && !isPaused) {
      audioRef.current?.pause();
      setIsPaused(true);
    } else if (currentAudioText === textToRead && isPaused) {
      audioRef.current?.play();
      setIsPaused(false);
    } else {
      speakText(textToRead);
    }
  };

  // --- AUTO GREETING ---
  const openChatWithGreeting = () => {
    setIsChatOpen(true);
    if (messages.length === 0) {
      const greeting = lang === 'pl' ? "Cześć! Jestem Nex. Chętnie opowiem Ci, jak Agentic Web może zwiększyć Twoją sprzedaż. O co chcesz zapytać?" :
        lang === 'en' ? "Hi! I am Nex. I'd love to tell you how Agentic Web can boost your sales. What would you like to ask?" :
          lang === 'de' ? "Hallo! Ich bin Nex. Ich erzähle Ihnen gerne, wie Agentic Web Ihren Umsatz steigern kann. Was möchten Sie fragen?" :
            "Привет! Я Nex. Я с удовольствием расскажу, как Agentic Web может увеличить ваши продажи. О чем вы хотите спросить?";

      setMessages([{
        type: 'bot',
        content: greeting
      }]);
    }
  };

  // --- UI HANDLERS ---
  const handleNexChipClick = (question: string) => {
    setIsChatOpen(true);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setIsSpeaking(false);
    handleSend(question);
  };

  const handleBackdropClick = () => {
    setIsChatOpen(false);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setIsSpeaking(false);
  }

  return (
    <div className="min-h-screen bg-veritas-bg p-4 md:p-8 font-body text-veritas-text">
      <audio ref={audioRef} className="hidden" />
      <SEO />

      {/* HEADER */}
      <header className="max-w-5xl mx-auto mb-16 flex justify-between items-center bg-white px-6 py-4 rounded-xl border-2 border-veritas-text shadow-brutal">
        <div className="flex items-center gap-3">
          <div className="w-10 h-8 bg-primary rounded flex items-center justify-center border border-veritas-text shadow-[2px_2px_0px_#1b100e]">
            <div className="grid grid-cols-2 gap-[2px]">
              <div className="w-2 h-2 bg-white rounded-[1px]"></div>
              <div className="w-2 h-2 bg-white rounded-[1px]"></div>
              <div className="w-2 h-2 bg-white rounded-[1px]"></div>
              <div className="w-2 h-2 bg-white/50 rounded-[1px]"></div>
            </div>
          </div>
          <span className="font-display font-bold text-xl tracking-tight text-veritas-text">
            NextStep-Web
          </span>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex gap-2 text-xs font-bold font-mono">
            {['pl', 'en', 'de', 'ru'].map((l) => (
              <button
                key={l}
                onClick={() => changeLanguage(l as any)}
                className={`uppercase px-2 py-1 rounded transition-colors ${lang === l
                  ? 'bg-primary text-white'
                  : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                  }`}
              >
                {l}
              </button>
            ))}
          </div>

          <span className="text-xs font-bold text-veritas-text/50 uppercase tracking-widest hidden md:block border-l pl-4 ml-2">
            BY VERITAS AI
          </span>
        </div>
      </header>

      {/* GŁÓWNA TREŚĆ */}
      <main className="max-w-5xl mx-auto flex flex-col gap-12 pb-24">
        {/* HERO SECTION */}
        <section className="flex flex-col md:flex-row items-center gap-8 md:gap-12 mb-12 px-2 md:px-0">
          <div className="w-full md:w-1/2 text-center md:text-left">
            <h1 className="text-4xl md:text-6xl font-display font-black mb-6 leading-[0.9]">
              {t.hero_title}<br />
              <span className="text-primary">{t.hero_subtitle}</span>
            </h1>
            <p className="text-lg text-veritas-text/70 leading-relaxed">
              {t.hero_desc}
            </p>
          </div>

          <div className="w-full md:w-1/2 aspect-[4/3] border-2 border-veritas-border shadow-brutal rounded-3xl overflow-hidden relative bg-veritas-bg group">
            <div className="absolute inset-0 bg-primary/5 pointer-events-none z-10 mix-blend-overlay"></div>
            <video
              src={content[lang].heroVideo}
              autoPlay
              loop
              muted={isHeroMuted}
              playsInline
              className="w-full h-full object-cover"
            />
            <button
              onClick={() => setIsHeroMuted(!isHeroMuted)}
              className="absolute top-4 right-4 bg-white text-black p-3 rounded-full shadow-brutal border-2 border-black z-20 cursor-pointer hover:bg-gray-100 transition"
              title={isHeroMuted ? "Włącz dźwięk" : "Wycisz"}
            >
              {isHeroMuted ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
            </button>
          </div>
        </section>

        {/* Narratives */}
        <section className="flex flex-col gap-8">
          <NarrativeBlock
            title={t.narrative_1_title}
            description={t.narrative_1_desc}
            chipQuestion={t.narrative_1_input}
            onNexChipClick={handleNexChipClick}
            videoSrc={content[lang].features[0].video}
            onPlayAudio={() => handleNarrativeAudio(t.narrative_1_desc)}
            isPlaying={isSpeaking && currentAudioText === t.narrative_1_desc}
            isPaused={isPaused && currentAudioText === t.narrative_1_desc}
          />
          <NarrativeBlock
            title={t.feature_1_title}
            description={t.feature_1_desc}
            chipQuestion={t.feature_1_input}
            onNexChipClick={handleNexChipClick}
            videoSrc={content[lang].features[1].video}
            onPlayAudio={() => handleNarrativeAudio(t.feature_1_desc)}
            isPlaying={isSpeaking && currentAudioText === t.feature_1_desc}
            isPaused={isPaused && currentAudioText === t.feature_1_desc}
          />
          <NarrativeBlock
            title={t.feature_2_title}
            description={t.feature_2_desc}
            chipQuestion={t.feature_2_input}
            onNexChipClick={handleNexChipClick}
            videoSrc={content[lang].features[2].video}
            onPlayAudio={() => handleNarrativeAudio(t.feature_2_desc)}
            isPlaying={isSpeaking && currentAudioText === t.feature_2_desc}
            isPaused={isPaused && currentAudioText === t.feature_2_desc}
          />
          <NarrativeBlock
            title={t.feature_3_title}
            description={t.feature_3_desc}
            chipQuestion={t.feature_3_input}
            onNexChipClick={handleNexChipClick}
            videoSrc={content[lang].features[3].video}
            onPlayAudio={() => handleNarrativeAudio(t.feature_3_desc)}
            isPlaying={isSpeaking && currentAudioText === t.feature_3_desc}
            isPaused={isPaused && currentAudioText === t.feature_3_desc}
          />
        </section>

        {/* --- STREFA TESTOWA --- */}
        <section className="mt-8">
          <h3 className="text-xl md:text-2xl font-display font-bold text-center mb-8">
            {t.test_header}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mobile-snap-x">
            {[t.chip_1, t.chip_2, t.chip_3, t.chip_4, t.chip_5, t.chip_6].map((question, i) => (
              <button
                key={i}
                onClick={() => handleNexChipClick(question)}
                className="group bg-white border-2 border-veritas-border p-4 rounded-xl shadow-brutal hover:scale-[1.02] transition-transform text-left flex flex-col gap-2 relative overflow-hidden"
              >
                <span className="font-bold text-primary group-hover:text-veritas-text transition-colors relative z-10">
                  {question}
                </span>
                <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity transform group-hover:translate-x-1 duration-300">
                  <ChevronRight className="w-5 h-5 text-primary" />
                </div>
              </button>
            ))}
          </div>
        </section>

        <FAQSection data={t} />

        <footer className="text-center text-veritas-text/40 text-sm mt-12 mb-4 font-mono">
          {t.footer}
        </footer>
      </main>

      {/* FLOATING ACTION BUTTON */}
      {!isChatOpen && (
        <button
          onClick={openChatWithGreeting}
          className="fixed bottom-6 right-6 w-14 h-14 bg-primary text-white rounded-full shadow-brutal hover:scale-110 transition-transform flex items-center justify-center z-40 animate-pulse"
        >
          <MessageSquare className="w-7 h-7" />
        </button>
      )}

      {/* --- MODAL CHAT --- */}
      {isChatOpen && (
        <div
          onClick={handleBackdropClick}
          className="fixed inset-0 bg-veritas-text/60 backdrop-blur-sm z-50 flex items-center justify-center p-0 md:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white w-full h-full md:h-[85vh] md:max-w-5xl md:rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-veritas-text animate-in fade-in zoom-in duration-200"
          >
            {/* Header */}
            <div className="bg-veritas-text text-white p-4 md:p-6 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-3">
                <div className={`w-3 h-3 rounded-full ${isLoading ? 'bg-yellow-400 animate-ping' : 'bg-green-400'} shadow-[0_0_10px_rgba(74,222,128,0.5)]`}></div>
                <div>
                  <h3 className="font-display font-bold text-lg leading-none">Nex Assistant</h3>
                  <p className="text-xs text-white/60 font-mono mt-1">
                    {isLoading ? t.status_processing : t.status_active}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={toggleAudio}
                  className="text-white/60 hover:text-white p-2 transition-transform active:scale-95"
                  title={isSpeaking && !isPaused ? "Pauza" : "Odsłuchaj"}
                >
                  {isSpeaking && !isPaused ? (
                    <PauseCircle className="w-7 h-7 animate-pulse text-yellow-400" />
                  ) : (
                    <Play className="w-7 h-7" />
                  )}
                </button>
                <button onClick={handleBackdropClick} className="text-white/60 hover:text-white p-2">
                  <X className="w-6 h-6" />
                </button>
              </div>
            </div>

            {/* Chat Body */}
            <div className="flex-1 bg-veritas-bg p-4 md:p-8 flex flex-col gap-6 overflow-y-auto custom-scrollbar">
              {messages.map((msg, index) => (
                <div key={index} className={`flex flex-col ${msg.type === 'user' ? 'items-end' : 'items-start'}`}>
                  <div className={`flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'} w-full`}>
                    {msg.type === 'bot' && (
                      <div className="w-8 h-8 md:w-10 md:h-10 bg-primary rounded-full flex items-center justify-center text-white shrink-0 mt-1 mr-4 shadow-md">
                        <span className="font-bold text-xs">NEX</span>
                      </div>
                    )}

                    <div className={`
                        p-4 md:p-6 rounded-2xl shadow-sm text-sm md:text-base leading-relaxed max-w-[90%] md:max-w-[75%]
                        ${msg.type === 'user'
                        ? 'bg-white border border-veritas-border rounded-tr-none'
                        : 'bg-white border border-veritas-border rounded-tl-none shadow-brutal'}
                      `}>
                      <div className="text-veritas-text markdown-content mb-2">
                        <ReactMarkdown
                          components={{
                            strong: ({ node, ...props }) => <strong className="font-bold text-primary" {...props} />,
                            table: ({ node, ...props }) => <div className="overflow-x-auto my-4"><table className="w-full text-left border-collapse" {...props} /></div>,
                            th: ({ node, ...props }) => <th className="border-b-2 border-gray-200 p-2 font-bold bg-gray-50" {...props} />,
                            td: ({ node, ...props }) => <td className="border-b border-gray-100 p-2" {...props} />
                          }}
                          remarkPlugins={[remarkGfm]}
                        >
                          {msg.content}
                        </ReactMarkdown>
                      </div>

                      {/* --- CITATIONS & SOURCES (Internal, Border-Top, Filtered) --- */}
                      {/* --- UI DICTIONARY (V58) --- */}
                      {msg.type === 'bot' && msg.searchResults && msg.searchResults.length > 0 && (
                        <div className="mt-4 pt-3 border-t border-dashed border-gray-200">
                          <p className="text-[10px] uppercase font-bold text-gray-400 mb-2">
                            {UI_TEXTS[lang].rag_header}
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {msg.searchResults.map((source: any, i: number) => {
                              let title = source.title;
                              // V58 Fix: Strong override for summary
                              if (title && (title.includes("✨") || title.toUpperCase().includes("SUMMARY"))) {
                                title = UI_TEXTS[lang].ai_summary;
                              }
                              return (
                                <div key={i} className="bg-gray-100 px-2 py-1 rounded text-[10px] font-mono text-gray-600 border border-gray-200">
                                  [{source.id}] {title}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* WIDGETS */}
                      {msg.widget?.type === 'MAP_ROUTE' && <InteractiveMap lang={lang} />}
                      {msg.widget?.type === 'CALENDAR_BOOKING' && <CalendarWidget lang={lang} />}
                      {msg.widget?.type === 'MEDIA_CAROUSEL' && (
                        <MediaWidget
                          lang={lang}
                          data={msg.widget.data}
                          onCardClick={(query) => handleSend(query)}
                          labels={{
                            see_prices: t.see_prices,
                            see_prices_query: t.see_prices_query,
                            map_label: t.map_label,
                            calendar_label: t.calendar_label,
                            see_button: t.see_button
                          }}
                        />
                      )}
                      {msg.widget?.type === 'PRICING_TABLE' && <PricingWidget data={msg.widget.data} lang={lang} />}
                      {/* CONTACT_FORM removed or waiting for implementation */}

                      {msg.type === 'bot' && (msg.content.includes('|') || msg.content.includes('EUR') || msg.content.includes('PLN')) && (
                        <div className="mt-2 text-[10px] text-gray-400 italic border-t border-gray-100 pt-1">
                          {t.legal_disclaimer}
                        </div>
                      )}
                    </div>
                  </div>

                  {msg.type === 'bot' && msg.suggestions && (
                    <div className="ml-14 mt-3 flex flex-wrap gap-2 animate-in fade-in slide-in-from-left-2 duration-500">
                      {msg.suggestions.map((sug, i) => (
                        <button
                          key={i}
                          onClick={() => handleSend(sug)}
                          className="bg-white hover:bg-primary-light border border-primary/20 hover:border-primary text-primary text-xs px-3 py-1.5 rounded-full transition-colors flex items-center shadow-sm"
                        >
                          {sug} <ChevronRight className="w-3 h-3 ml-1 opacity-50" />
                        </button>
                      ))}
                    </div>
                  )}

                </div>
              ))}

              {isLoading && (
                <div className="flex justify-start gap-4 animate-pulse">
                  <div className="w-10 h-10 bg-veritas-border rounded-full"></div>
                  <div className="bg-veritas-border h-20 w-64 rounded-2xl rounded-tl-none"></div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className="p-4 md:p-6 bg-white border-t border-veritas-border shrink-0">
              <div className="flex gap-3 max-w-4xl mx-auto items-stretch">
                <textarea
                  value={inputValue}
                  rows={1}
                  onChange={(e) => {
                    setInputValue(e.target.value);
                    e.target.style.height = 'auto';
                    e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSend(inputValue);
                      const target = e.target as HTMLTextAreaElement;
                      target.style.height = 'auto';
                    }
                  }}
                  disabled={isLoading}
                  className="flex-1 bg-veritas-bg border border-veritas-border rounded-xl px-5 py-3 text-sm md:text-base focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all disabled:opacity-50 resize-none overflow-hidden min-h-[44px]"
                  placeholder={t.input_placeholder}
                />

                <button
                  onClick={toggleListening}
                  className="w-[54px] rounded-xl bg-gray-100 text-gray-500 border border-gray-200 hover:bg-gray-200 transition-all flex items-center justify-center shrink-0"
                  title="Mów do Nexa"
                >
                  <Mic className="w-6 h-6" />
                </button>

                <button
                  onClick={() => handleSend(inputValue)}
                  disabled={isLoading || !inputValue.trim()}
                  className="bg-primary hover:bg-primary-dark disabled:bg-gray-300 text-white px-8 rounded-xl shadow-md transition-colors flex items-center justify-center shrink-0"
                >
                  {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default App;
