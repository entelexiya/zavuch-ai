"use client"

import { useState, useRef, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Sparkles, Mic, Send, Loader2, CheckCircle2, CornerDownLeft, X, Undo2, Users } from "lucide-react"

type CommandState = 'idle' | 'analyzing' | 'preview' | 'whatif_preview' | 'executed'

export function CommandCenter() {
  const [query, setQuery] = useState("")
  const [state, setState] = useState<CommandState>('idle')
  const [isFocused, setIsFocused] = useState(false)
  const [isListening, setIsListening] = useState(false)
  
  // Fake preview data
  const [previewData, setPreviewData] = useState<any>(null)
  const [undoCountdown, setUndoCountdown] = useState(10)
  const [currentLogId, setCurrentLogId] = useState<number | null>(null)
  
  const inputRef = useRef<HTMLInputElement>(null)
  const timerRef = useRef<NodeJS.Timeout | null>(null)

  // Global Shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  // Handle parsing query
  const handleParse = async (e?: React.FormEvent, directText?: string) => {
    e?.preventDefault()
    const textToParse = directText || query
    if (!textToParse.trim() || state === 'analyzing') return

    setState('analyzing')
    setQuery(textToParse)

    try {
      const res = await fetch("/api/command/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: textToParse })
      })
      const data = await res.json()
      if (data.error) throw new Error(data.error)
      
      if (data.intent === 'whatif') {
        try {
          const simRes = await fetch("/api/whatif", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ disabled_teachers: data.disabled_teachers || [], day: data.day || "Сәрсенбі" })
          })
          const simData = await simRes.json()
          if (!simData.success) throw new Error(simData.error)
          
          setPreviewData({ intent: 'whatif', title: data.title, description: data.description, simData: simData.simulation })
          setState('whatif_preview')
        } catch(e) {
          console.error(e)
          alert("Не удалось запустить симуляцию")
          setState('idle')
        }
      } else {
        setPreviewData(data)
        setState('preview')
      }
    } catch (e) {
      console.error(e)
      alert("Ошибка при обращении к AI")
      setState('idle')
    }
  }

  // Handle execute from preview
  const handleExecute = async () => {
    setState('executed')
    setUndoCountdown(10)
    
    try {
      const res = await fetch("/api/command/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
           query, 
           intent: previewData?.intent, 
           payload: previewData 
        })
      });
      const data = await res.json();
      if (data.log_id) setCurrentLogId(data.log_id);
    } catch(e) {
      console.error(e)
    }

    if (timerRef.current) clearInterval(timerRef.current)
    timerRef.current = setInterval(() => {
      setUndoCountdown(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current!)
          setTimeout(() => reset(), 1000) // Clear after done
          return 0
        }
        return prev - 1
      })
    }, 1000)
  }

  // Handle undo
  const handleUndo = async () => {
    if (timerRef.current) clearInterval(timerRef.current)
    
    if (currentLogId) {
       try {
         await fetch("/api/command/undo", {
           method: "POST",
           headers: { "Content-Type": "application/json" },
           body: JSON.stringify({ log_id: currentLogId })
         });
       } catch(e) {
         console.error(e)
       }
    }
    
    setState('idle')
    setPreviewData(null)
    setQuery("")
    setCurrentLogId(null)
  }

  const reset = () => {
    setState('idle')
    setPreviewData(null)
    setQuery("")
  }

  const toggleListening = () => {
    if (isListening) return;
    
    // @ts-ignore
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Распознавание голоса не поддерживается в этом браузере.");
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      // TODO: Can tie this to current locale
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
        handleParse(undefined, transcript);
      };

      recognition.onerror = () => setIsListening(false);
      recognition.onend = () => setIsListening(false);

      recognition.start();
    } catch (e) {
      setIsListening(false);
    }
  }

  return (
    <div className="w-full relative z-50 flex flex-col items-center mb-6 mt-2">
      {/* Search Bar Container */}
      <div 
        className={`w-full max-w-3xl transition-all duration-500 relative ${
          (isFocused || state !== 'idle') ? 'scale-[1.02]' : 'scale-100'
        }`}
      >
        <form 
          onSubmit={handleParse} 
          className="relative flex items-center w-full rounded-2xl bg-white/80 dark:bg-black/80 backdrop-blur-3xl border border-indigo-500/30 shadow-2xl overflow-hidden"
        >
          {/* Status Icon */}
          <div className="pl-5 pr-3 flex items-center justify-center text-muted-foreground">
            {state === 'analyzing' ? (
               <Loader2 className="w-6 h-6 animate-spin text-indigo-500" />
            ) : state === 'executed' ? (
               <CheckCircle2 className="w-6 h-6 text-green-500" />
            ) : (
               <Sparkles className={`w-6 h-6 transition-colors duration-300 ${isFocused ? 'text-indigo-500' : 'text-slate-400'}`} />
            )}
          </div>
          
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              if (state === 'preview') setState('idle') // go back to typing if they edit
            }}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            placeholder="Command Center: Что вы хотите сделать? (Ctrl+K)"
            className="flex-1 h-16 bg-transparent outline-none px-2 text-lg font-medium text-foreground placeholder:text-muted-foreground/60"
            disabled={state === 'analyzing' || state === 'executed'}
          />

          <div className="pr-4 flex items-center gap-2">
            {(state === 'idle' || state === 'analyzing') && (
              <button 
                type="button" 
                onClick={toggleListening}
                className={`p-2 transition-all rounded-full ${
                  isListening 
                    ? 'bg-red-100 text-red-500 animate-pulse ring-2 ring-red-500/50' 
                    : 'text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/50'
                }`}
                title="Голосовой ввод"
              >
                <Mic className="w-5 h-5" />
              </button>
            )}

            {/* Clear Button */}
            {(query.trim() && state !== 'executed' && state !== 'analyzing') && (
              <button 
                type="button" 
                onClick={reset}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded-full"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </form>

        {/* Dropdown Cards (Preview, Autocomplete, Executed) */}
        <AnimatePresence>
          {state === 'preview' && previewData && (
            <motion.div
              initial={{ opacity: 0, y: -10, // slide down from input
                          filter: 'blur(10px)' }}
              animate={{ opacity: 1, y: 8, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -10, filter: 'blur(10px)', transition: { duration: 0.2 } }}
              className="absolute top-100 left-0 right-0 mx-auto w-full max-w-3xl bg-white/95 dark:bg-slate-950/95 backdrop-blur-2xl border border-indigo-200/50 dark:border-indigo-800/50 rounded-2xl shadow-2xl p-6 overflow-hidden z-10"
            >
              <div className="flex flex-col gap-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
                      <span className="text-2xl">🪄</span> {previewData.title}
                    </h3>
                    <p className="text-slate-500 dark:text-slate-400 mt-1">{previewData.description}</p>
                  </div>
                </div>

                {/* Specific Preview UI based on INTENT */}
                {previewData.intent === 'substitute' && previewData.candidates && (
                  <div className="bg-slate-50 dark:bg-slate-900 rounded-xl p-4 border border-slate-100 dark:border-slate-800">
                    <p className="text-sm font-semibold mb-3 flex items-center gap-2">
                       <Users className="w-4 h-4 text-indigo-500" /> Подходящие кандидаты:
                    </p>
                    <div className="flex flex-col gap-2">
                      {previewData.candidates.map((cand: any, idx: number) => (
                        <div key={idx} className="flex items-center justify-between p-2 rounded-lg bg-white dark:bg-black overflow-hidden border border-slate-200/50 dark:border-slate-800/50 cursor-pointer hover:border-indigo-300 transition-colors">
                           <div className="flex items-center gap-3">
                             <div className="font-medium text-sm">{cand.name}</div>
                             <div className="flex gap-1">
                               {cand.tags.map((tag: string, i: number) => (
                                 <span key={i} className="text-[10px] px-2 py-0.5 bg-slate-100 dark:bg-slate-800 rounded-full text-slate-600 dark:text-slate-400">
                                   {tag}
                                 </span>
                               ))}
                             </div>
                           </div>
                           <div className="text-xs font-bold text-green-600 bg-green-50 px-2 py-1 rounded-md">
                             {cand.match} match
                           </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Actions */}
                <div className="flex items-center justify-end gap-3 mt-2">
                  <button 
                    onClick={reset}
                    className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
                  >
                    Отмена
                  </button>
                  <button 
                    onClick={handleExecute}
                    className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg shadow-md flex items-center gap-2 transition-all active:scale-95"
                  >
                    Выполнить <CornerDownLeft className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {state === 'whatif_preview' && previewData && previewData.simData && (
              <motion.div
                initial={{ opacity: 0, y: -10, filter: 'blur(10px)' }}
                animate={{ opacity: 1, y: 8, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -10, filter: 'blur(10px)', transition: { duration: 0.2 } }}
                className="absolute top-100 left-0 right-0 mx-auto w-full max-w-3xl bg-white/95 dark:bg-slate-950/95 backdrop-blur-2xl border border-indigo-200/50 dark:border-indigo-800/50 rounded-2xl shadow-2xl p-6 overflow-hidden z-10"
              >
                  <div className="flex flex-col gap-4">
                    <h3 className="font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
                       <span className="text-2xl">🧠</span> {previewData.title}
                    </h3>
                    
                    <div className="bg-indigo-50 dark:bg-indigo-900/20 p-4 rounded-xl border border-indigo-100 dark:border-indigo-800/50">
                       <p className="font-medium text-indigo-900 dark:text-indigo-200 mb-3 text-lg border-b border-indigo-200 pb-2">Сценарий: {previewData.simData.scenario_description}</p>
                       <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                          <li className="flex justify-between"><span className="font-semibold">Под угрозой:</span> <span><b>{previewData.simData.metrics.at_risk}</b> уроков</span></li>
                          <li className="flex justify-between"><span className="font-semibold text-green-600">Можно закрыть:</span> <span className="text-green-700 font-bold">{previewData.simData.metrics.covered} (заменами)</span></li>
                          <li className="flex flex-col gap-1 mt-2">
                             <div className="flex justify-between"><span className="font-semibold text-red-600">Придётся отменить:</span> <span className="text-red-700 font-bold">{previewData.simData.metrics.canceled}</span></div>
                             {previewData.simData.metrics.canceled > 0 && <span className="text-xs text-red-500/80 pl-2">Отмены: {previewData.simData.metrics.canceled_details}</span>}
                          </li>
                          <li className="flex justify-between mt-2 pt-2 border-t border-indigo-100"><span className="font-semibold text-orange-600">Доплат за замены:</span> <span className="text-orange-700 font-bold">~{previewData.simData.metrics.cost_kz}</span></li>
                          <li className="flex justify-between"><span className="font-semibold">Пострадают больше всего:</span> <span>{previewData.simData.metrics.worst_class}</span></li>
                       </ul>
                    </div>

                    <div className="space-y-2 mt-2">
                      <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">Альтернативные сценарии:</p>
                      {previewData.simData.alternatives.map((alt: any, idx: number) => (
                         <div key={idx} className="p-3 bg-white dark:bg-black border border-slate-200 dark:border-slate-800 rounded-lg text-sm flex items-center justify-between shadow-sm cursor-pointer hover:border-indigo-300 transition-all hover:-translate-y-0.5">
                             <span><strong className="text-indigo-600 mr-1 dark:text-indigo-400">[{alt.id}]</strong> {alt.text}</span>
                             <button onClick={() => { alert('Сценарий ' + alt.id + ' применён!'); reset(); }} className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300 dark:hover:bg-indigo-900/50 text-xs font-semibold rounded-md transition-colors">
                                Выбрать
                             </button>
                         </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-end gap-3 mt-2">
                      <button onClick={reset} className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800 rounded-lg transition-colors">
                        Сбросить симуляцию
                      </button>
                    </div>
                  </div>
              </motion.div>
          )}

          {state === 'executed' && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 8 }}
              exit={{ opacity: 0, y: -10 }}
              className="absolute top-100 left-0 right-0 mx-auto w-full max-w-3xl bg-green-500/10 dark:bg-green-500/20 backdrop-blur-xl border border-green-500/30 rounded-2xl shadow-xl p-4 flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-full bg-green-500 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5 text-white" />
                </div>
                <div className="text-sm font-medium text-green-900 dark:text-green-100">
                   Успешно отправлено и сохранено в базу!
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-xs font-semibold text-green-700 dark:text-green-300">
                  Необротимо через: {undoCountdown}с
                </div>
                <button 
                  onClick={handleUndo}
                  className="px-3 py-1.5 bg-white/50 hover:bg-white dark:bg-black/50 dark:hover:bg-black border border-green-200 dark:border-green-800 text-green-700 dark:text-green-400 text-xs font-bold rounded-lg flex items-center gap-1.5 transition-colors"
                >
                  <Undo2 className="w-3.5 h-3.5" /> Отменить
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

      </div>
    </div>
  )
}
