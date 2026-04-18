"use client"

import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Sheet, SheetTrigger, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Zap, Loader2, CheckCircle2 } from "lucide-react"

export function SubstituteModal() {
  const [isOpen, setIsOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [teacher, setTeacher] = useState("")
  const [day, setDay] = useState("Дүйсенбі")
  const [result, setResult] = useState<any>(null)
  const [toast, setToast] = useState<{ message: string, visible: boolean }>({ message: "", visible: false })
  const [assignedLessons, setAssignedLessons] = useState<Record<number, string>>({})

  // Захардкоженные примеры учителей для демо
  const teachers = ["Нажмадинов Марат", "Есалина Айзада", "Даулетбаева Сая", "Гореева А.М.", "Аманғазы С."] 
  const days = ["Дүйсенбі", "Сейсенбі", "Сәрсенбі", "Бейсенбі", "Жұма", "Сенбі"]

  // Подписка на кастомный евент от Omnibar (AI Ассистента)
  useEffect(() => {
    const handleAiEvent = (e: any) => {
      const { teacher: t, day: d } = e.detail;
      if (t) setTeacher(t);
      if (d) setDay(d);
      setIsOpen(true);
      // Если хотим чтобы он сам сразу начал искать - можно раскомментировать вызов:
      // setTimeout(() => handleSubmit(), 500); 
    };

    window.addEventListener("ai-substitute", handleAiEvent);
    return () => window.removeEventListener("ai-substitute", handleAiEvent);
  }, []);

  const handleSubmit = async () => {
    if (!teacher) return;
    setLoading(true)
    setResult(null)
    setAssignedLessons({})
    
    try {
      const res = await fetch("/api/substitute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sick_teacher_name: teacher, day_of_week: day })
      })
      const data = await res.json()
      setResult(data)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  const handleAssign = (lessonNum: number, candidateName: string) => {
    setAssignedLessons(prev => ({ ...prev, [lessonNum]: candidateName }))
    showToast(`Замена на ${candidateName} (Урок ${lessonNum}) успешно назначена!`)
  }

  const showToast = (msg: string) => {
    setToast({ message: msg, visible: true })
    setTimeout(() => {
      setToast(t => ({ ...t, visible: false }))
    }, 3500)
  }

  return (
    <>
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetTrigger render={
          <Button variant="default" className="bg-orange-500 hover:bg-orange-600 text-white gap-2 shadow-lg shadow-orange-500/20">
             <Zap className="w-4 h-4 fill-current" />
             Экстренная замена
          </Button>
        } />

        <SheetContent side="right" className="w-[400px] sm:w-[540px] overflow-y-auto sm:max-w-none pt-6 !max-w-[100vw]">
          <SheetHeader className="mb-6 border-b pb-4">
            <SheetTitle className="text-2xl flex items-center gap-2">
              <Zap className="w-6 h-6 text-orange-500 fill-orange-500" />
              Smart Substitution
            </SheetTitle>
            <SheetDescription className="text-base text-balance mt-2">
              Искусственный интеллект автоматически подберет квалифицированных кандидатов на замену заболевшему учителю.
            </SheetDescription>
          </SheetHeader>

          <div className="flex flex-col gap-6 pb-20">
            {/* Форма */}
            <div className="space-y-4 bg-muted/40 p-5 rounded-2xl border border-muted/50">
              <div className="flex flex-col gap-2">
                <label className="text-sm font-semibold tracking-wide text-foreground">Заболевший учитель</label>
                <select 
                  className="w-full h-11 rounded-lg border border-input bg-background/50 px-3 text-sm focus:ring-2 focus:ring-orange-500 outline-none transition-shadow"
                  value={teacher}
                  onChange={(e) => setTeacher(e.target.value)}
                >
                  <option value="" disabled>-- Выберите учителя из списка --</option>
                  {teachers.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-sm font-semibold tracking-wide text-foreground">День недели</label>
                <select 
                  className="w-full h-11 rounded-lg border border-input bg-background/50 px-3 text-sm focus:ring-2 focus:ring-orange-500 outline-none transition-shadow"
                  value={day}
                  onChange={(e) => setDay(e.target.value)}
                >
                  {days.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>

              <Button 
                onClick={handleSubmit} 
                disabled={!teacher || loading} 
                className="w-full mt-3 h-11 text-md font-medium"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Найти кандидатов на замену"}
              </Button>
            </div>

            {/* Лоадер */}
            <AnimatePresence mode="wait">
              {loading && (
                <motion.div 
                  initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
                  className="flex flex-col items-center justify-center py-16 gap-6 text-muted-foreground"
                >
                  <div className="relative">
                    <div className="absolute inset-0 bg-orange-500/20 blur-xl rounded-full" />
                    <Loader2 className="w-12 h-12 animate-spin text-orange-500 relative z-10" />
                  </div>
                  <div className="text-center space-y-1">
                    <p className="animate-pulse font-medium text-foreground">Анализируем базу расписания...</p>
                    <p className="text-xs">Ищем пересечения и окна преподавателей</p>
                  </div>
                </motion.div>
              )}

              {/* Результаты */}
              {result && !loading && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
                  {result.error ? (
                    <div className="p-6 text-center border rounded-2xl bg-red-50/50 text-red-800 border-red-100">
                      ⚠️ {result.error}. Проверьте базу данных или выбранное имя.
                    </div>
                  ) : result.lessons_to_replace?.length === 0 ? (
                    <div className="p-6 text-center border rounded-2xl bg-orange-50/50 text-orange-800 border-orange-100">
                      У учителя <b>{result.sick_teacher}</b> нет уроков в <b>{result.day}</b>. Замена не требуется!
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <h3 className="font-semibold text-lg flex items-center justify-between">
                         Уроки для замены
                         <Badge variant="secondary" className="text-sm px-2.5 py-0.5">{result.lessons_to_replace?.length}</Badge>
                      </h3>

                      <div className="grid gap-4">
                        {result.lessons_to_replace?.map((lesson: any) => {
                          const isAssigned = !!assignedLessons[lesson.lesson_number]
                          const assignedName = assignedLessons[lesson.lesson_number]
                          
                          return (
                          <Card key={lesson.lesson_number} className={`shadow-sm overflow-hidden transition-all duration-300 ${isAssigned ? 'border-green-500/40 bg-green-50/20 scale-[0.98]' : 'bg-background hover:shadow-md border-muted/60'}`}>
                            {/* Шапка карточки */}
                            <div className={`px-5 py-3 text-sm font-semibold flex justify-between items-center transition-colors ${isAssigned ? 'bg-green-100/50 text-green-900 border-b border-green-200' : 'bg-muted/30 border-b border-muted/50'}`}>
                              <div className="flex items-center gap-3">
                                <Badge variant="outline" className={`bg-background ${isAssigned ? 'border-green-300' : 'border-muted'}`}>
                                  {lesson.lesson_number} Урок
                                </Badge>
                                <span>Класс: {lesson.class_name}</span>
                              </div>
                              {isAssigned && <span className="text-green-600 flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4" /> Утверждено</span>}
                              {!isAssigned && <span className="text-muted-foreground font-normal">Каб. {lesson.room_id || '?'}</span>}
                            </div>
                            
                            <CardContent className="p-4">
                              {isAssigned ? (
                                <div className="flex items-center gap-4 py-1">
                                  <div className="h-12 w-12 flex items-center justify-center rounded-full bg-green-100 text-green-700 font-bold text-lg border border-green-200 shadow-sm">
                                    {assignedName.charAt(0)}
                                  </div>
                                  <div>
                                    <p className="font-semibold text-base text-foreground">{assignedName}</p>
                                    <p className="text-sm text-green-600 font-medium">Замена успешно зафиксирована</p>
                                  </div>
                                </div>
                              ) : (
                                <div className="space-y-1.5">
                                  {lesson.candidates?.map((cand: any, idx: number) => (
                                    <div key={idx} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-2.5 sm:pl-1 sm:pr-2 hover:bg-muted/40 rounded-xl group transition-colors">
                                      <div className="flex items-center gap-4">
                                        <div className={`h-10 w-10 flex shrink-0 items-center justify-center rounded-full text-xs font-bold border ${idx === 0 ? 'bg-orange-100 text-orange-700 border-orange-200' : 'bg-background text-muted-foreground border-muted'}`}>
                                          #{idx + 1}
                                        </div>
                                        <div className="space-y-0.5">
                                          <p className="text-sm font-semibold leading-tight text-foreground">{cand.name}</p>
                                          <p className="text-xs font-medium text-muted-foreground">{cand.subject}</p>
                                        </div>
                                      </div>
                                      <Button 
                                        size="sm" 
                                        variant={idx === 0 ? "default" : "outline"} 
                                        className={`transition-all ${idx === 0 ? 'bg-foreground text-background' : 'opacity-100 sm:opacity-0 group-hover:opacity-100'}`}
                                        onClick={() => handleAssign(lesson.lesson_number, cand.name)}
                                      >
                                        Назначить
                                      </Button>
                                    </div>
                                  ))}
                                  {lesson.candidates?.length === 0 && (
                                     <p className="text-sm text-muted-foreground italic p-2 text-center">Нет кандидатов на этот час</p>
                                  )}
                                </div>
                              )}
                            </CardContent>
                          </Card>
                        )})}
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </SheetContent>
      </Sheet>

      {/* Тост */}
      {typeof window !== "undefined" && window.document.body && (
        <AnimatePresence>
          {toast.visible && (
            <motion.div
              initial={{ opacity: 0, y: 50, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="fixed bottom-6 right-6 sm:bottom-8 sm:right-8 z-[100] bg-zinc-900 border border-zinc-800 text-white px-5 py-3.5 rounded-xl shadow-2xl flex items-center gap-3"
            >
              <CheckCircle2 className="text-green-400 w-5 h-5 flex-shrink-0" />
              <span className="text-sm font-medium">{toast.message}</span>
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </>
  )
}
