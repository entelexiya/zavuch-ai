"use client"

import { useState, useRef, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Sparkles, Mic, Send, Loader2, CheckCircle2 } from "lucide-react"

export function Omnibar() {
  const [query, setQuery] = useState("")
  const [loading, setLoading] = useState(false)
  const [isFocused, setIsFocused] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [toast, setToast] = useState<{ message: string, visible: boolean }>({ message: "", visible: false })
  const inputRef = useRef<HTMLInputElement>(null)

  const showToast = (msg: string) => {
    setToast({ message: msg, visible: true })
    setTimeout(() => {
      setToast(t => ({ ...t, visible: false }))
    }, 4000)
  }

  // Слушаем клик на "AI Ассистент" в шапке
  useEffect(() => {
    const handleFocus = () => {
      if (inputRef.current) {
        inputRef.current.focus();
        inputRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    };
    window.addEventListener('focus-omnibar', handleFocus);
    return () => window.removeEventListener('focus-omnibar', handleFocus);
  }, []);

  const handleSubmit = async (e?: React.FormEvent, directText?: string) => {
    e?.preventDefault()
    const finalQuery = directText || query
    if (!finalQuery.trim() || loading) return

    setLoading(true)
    setQuery("") // Очищаем сразу для ощущения скорости

    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: finalQuery })
      })

      const data = await res.json()

      if (data.error) {
        showToast("Ошибка соединения с AI.")
        return
      }

      // Показываем ответ от AI
      showToast(data.reply || "Готово!")

      // Магия: если AI понял, что это про замену, мы открываем модалку!
      if (data.intent === "substitute") {
        // Диспатчим кастомный ивент, который слушает SubstituteModal
        const event = new CustomEvent("ai-substitute", { 
          detail: { 
            teacher: data.entities?.teacher, 
            day: data.entities?.day 
          } 
        })
        window.dispatchEvent(event)
      } else if (data.intent === "task") {
        await fetch("/api/tasks", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data.entities || {})
        })
        window.dispatchEvent(new Event("task-added"))
        setToast({ message: "Задача (Инцидент) успешно создана!", visible: true })
        setTimeout(() => setToast(t => ({...t, visible: false})), 4000)
      } else if (data.intent === "canteen") {
        await fetch("/api/canteen", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ raw_text: finalQuery })
        })
        window.dispatchEvent(new Event("canteen-updated"))
        setToast({ message: "Отчет по столовой успешно принят!", visible: true })
        setTimeout(() => setToast(t => ({...t, visible: false})), 4000)
      }

    } catch (error) {
      console.error(error)
      showToast("Что-то пошло не так при обращении к AI.")
    } finally {
      setLoading(false)
    }
  }

  const toggleListening = () => {
    if (isListening) return;
    
    // Проверка поддержки Speech Recognition
    // @ts-ignore
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      alert("⚠️ Ваш браузер не поддерживает голосовой ввод (Web Speech API). Попробуйте использовать Google Chrome.");
      showToast("Распознавание голоса не поддерживается.");
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = 'ru-RU';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;


    recognition.onstart = () => {
      setIsListening(true);
      setQuery("");
    };

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setQuery(transcript);
      // Сразу отправляем как только остановились
      handleSubmit(undefined, transcript);
    };

    recognition.onerror = (event: any) => {
      console.error("Speech error", event.error);
      setIsListening(false);
      
      if (event.error === 'not-allowed') {
         alert("⚠️ Микрофон заблокирован. Пожалуйста, разрешите доступ к микрофону в настройках браузера (рядом с URL).");
      } else {
         showToast("Ошибка микрофона: " + event.error);
      }
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.start();

    } catch (e) {
      console.error(e);
      alert("Ошибка при настройке или запуске микрофона.");
      setIsListening(false);
    }
  }


  return (
    <div className="w-full relative mb-8 z-40">
      <form 
        onSubmit={handleSubmit} 
        className={`relative flex items-center w-full rounded-2xl bg-background border shadow-sm transition-all duration-300 ${
          isFocused ? 'ring-4 ring-orange-500/20 border-orange-500/50 shadow-lg shadow-orange-500/5' : 'border-input hover:border-orange-500/30'
        }`}
      >
        <div className="pl-4 pr-2 flex items-center justify-center text-muted-foreground">
           {loading ? (
             <Loader2 className="w-5 h-5 animate-spin text-orange-500" />
           ) : (
             <Sparkles className={`w-5 h-5 transition-colors ${isFocused ? 'text-orange-500' : ''}`} />
           )}
        </div>
        
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          placeholder={loading ? "AI анализирует команду..." : "Напишите команду, например: «Есалина заболела в понедельник»"}
          className="flex-1 h-14 bg-transparent outline-none px-2 text-foreground placeholder:text-muted-foreground/70"
          disabled={loading}
        />

        <div className="pr-3 flex items-center gap-1">
          <button 
            type="button" 
            onClick={toggleListening}
            className={`p-2 transition-all rounded-full ${
              isListening 
                ? 'bg-red-100 text-red-500 animate-pulse ring-2 ring-red-500/50' 
                : 'text-muted-foreground hover:text-foreground hover:bg-muted'
            }`}
            title="Голосовой ввод"
          >
            <Mic className="w-5 h-5" />
          </button>
          
          <button 
            type="submit" 
            disabled={!query.trim() || loading}
            className={`p-2 rounded-full transition-all flex items-center justify-center ${
              query.trim() && !loading ? 'bg-orange-500 text-white shadow-md hover:bg-orange-600 scale-100' : 'bg-muted text-muted-foreground scale-95'
            }`}
          >
            <Send className="w-4 h-4 ml-0.5" />
          </button>
        </div>
      </form>

      {/* Тост для ответа AI */}
      {typeof window !== "undefined" && window.document.body && (
        <AnimatePresence>
          {toast.visible && (
            <motion.div
              initial={{ opacity: 0, y: -20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95, y: -10 }}
              className="absolute top-16 right-0 left-0 mx-auto w-max max-w-xl z-[100] bg-white border border-orange-100 text-slate-800 px-5 py-3.5 rounded-2xl shadow-xl flex items-center gap-3"
            >
              <div className="h-8 w-8 rounded-full bg-orange-100 flex items-center justify-center shrink-0">
                 <Sparkles className="text-orange-500 w-4 h-4" />
              </div>
              <span className="text-sm font-medium leading-tight">{toast.message}</span>
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </div>
  )
}
