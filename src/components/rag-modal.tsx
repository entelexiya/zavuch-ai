"use client"

import { useState } from "react"
import { Scale, Loader2, CheckCircle2, AlertTriangle, Languages } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"

export function RagModal() {
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState<"check" | "translate">("check")
  const [query, setQuery] = useState("")
  const [result, setResult] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const handleAnalyze = async () => {
    if (!query.trim()) return
    setLoading(true)
    setResult(null)

    try {
      const res = await fetch("/api/rag", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: query, mode })
      })
      const data = await res.json()
      if (data.result) {
        setResult(data.result)
      } else {
        setResult("❌ Ошибка при анализе. " + (data.error || ""))
      }
    } catch (e) {
      setResult("❌ Ошибка соединения.")
    } finally {
      setLoading(false)
    }
  }

  const isViolation = result?.includes("Нарушение") || result?.includes("❌");

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger>
        <div className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium h-10 px-4 py-2 gap-2 border border-slate-300 shadow-sm transition-all hover:bg-slate-100 dark:hover:bg-slate-800">
          <Scale className="w-4 h-4 text-slate-700 dark:text-slate-300" />
          Проверка приказов (RAG)
        </div>
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-md md:max-w-xl overflow-y-auto">
        <SheetHeader className="mb-6">
          <SheetTitle className="flex items-center gap-2 text-xl">
            <Scale className="w-5 h-5 text-slate-700 dark:text-slate-300" />
            Анти-Бюрократия (Инспектор)
          </SheetTitle>
          <SheetDescription>
            Проверяйте расписание на соответствие приказам МОН РК или переводите сложные тексты в чек-листы.
          </SheetDescription>
        </SheetHeader>

        {/* Custom Tabs */}
        <div className="flex bg-muted p-1 rounded-lg mb-6">
          <button 
            onClick={() => { setMode("check"); setResult(null); setQuery(""); }}
            className={`flex-1 py-1.5 text-sm font-medium rounded-md transition-colors ${mode === "check" ? 'bg-background shadow text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
          >
            <span className="flex items-center justify-center gap-2"><CheckCircle2 className="w-4 h-4"/> Проверка расписания</span>
          </button>
          <button 
             onClick={() => { setMode("translate"); setResult(null); setQuery(""); }}
             className={`flex-1 py-1.5 text-sm font-medium rounded-md transition-colors ${mode === "translate" ? 'bg-background shadow text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
          >
            <span className="flex items-center justify-center gap-2"><Languages className="w-4 h-4"/> Перевод в чек-лист</span>
          </button>
        </div>
        
        {mode === "check" && (
          <div className="space-y-2 mb-4">
            <label className="text-sm font-medium">Опишите ситуацию или действие (например: "Можно ли поставить БЖБ по математике в понедельник первым уроком?")</label>
            <textarea 
              className="w-full min-h-[120px] p-3 rounded-md border bg-slate-50 dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-slate-500"
              placeholder="Ситуация для проверки..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        )}

        {mode === "translate" && (
           <div className="space-y-2 mb-4">
           <label className="text-sm font-medium">Вставьте фрагмент приказа или документа для перевода в чек-лист</label>
           <textarea 
             className="w-full min-h-[120px] p-3 rounded-md border bg-slate-50 dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-slate-500"
             placeholder="Согласно пункту 2.4 приказа..."
             value={query}
             onChange={(e) => setQuery(e.target.value)}
           />
         </div>
        )}

        <Button 
          className="w-full mt-2 mb-6" 
          onClick={handleAnalyze} 
          disabled={loading || !query.trim()}
        >
          {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
          Анализировать
        </Button>

        {result && (
          <div className={`p-4 rounded-xl border ${mode === 'check' ? (isViolation ? 'bg-red-50 border-red-200 text-red-900 dark:bg-red-950/50 dark:border-red-900 dark:text-red-200' : 'bg-green-50 border-green-200 text-green-900 dark:bg-green-950/50 dark:border-green-900 dark:text-green-200') : 'bg-blue-50 border-blue-200 text-blue-900 dark:bg-blue-950/50 dark:border-blue-900 dark:text-blue-200'}`}>
            <h4 className="font-semibold mb-2 flex items-center gap-2">
              {mode === 'check' ? (isViolation ? <AlertTriangle className="w-4 h-4"/> : <CheckCircle2 className="w-4 h-4"/>) : null}
              {mode === 'check' ? (isViolation ? 'Обнаружены нарушения' : 'Соответствует нормам') : 'Результат перевода'}
            </h4>
            <p className="text-sm whitespace-pre-wrap leading-relaxed">{result}</p>
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}
