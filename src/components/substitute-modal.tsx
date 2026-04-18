"use client"

import { useState, useEffect } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Zap, Loader2, CheckCircle2, AlertTriangle, X, ChevronDown, UserSquare2, Star, CalendarX, ArrowRight } from "lucide-react"

// Types
type Candidate = {
  teacher: {
    id: string
    full_name: string
    subject: string
  }
  score: number
  reasons: string[]
}

type LessonResult = {
  lesson: {
    lesson_number: number
    class_name: string
    room_id: string
  }
  topCandidates: Candidate[]
}

export function SubstituteModal() {
  const [isOpen, setIsOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [teacher, setTeacher] = useState("")
  const [day, setDay] = useState("Дүйсенбі")
  const [result, setResult] = useState<any>(null)
  
  // State for assignment: lesson_number -> candidate_id
  const [assignedLessons, setAssignedLessons] = useState<Record<number, Candidate>>({})
  const [expandedLesson, setExpandedLesson] = useState<number | null>(null)

  // Validation state
  const [validatingLesson, setValidatingLesson] = useState<number | null>(null)
  const [conflictData, setConflictData] = useState<any>(null)

  // Захардкоженные примеры учителей для прямого клика, если нет AI
  const teachers = ["Бактыгулов Аскар", "Есалина Айзада", "Кусаинова Диана", "Нажмадинов Марат", "Аманғазы С."] 
  const days = ["Дүйсенбі", "Сейсенбі", "Сәрсенбі", "Бейсенбі", "Жұма", "Сенбі"]

  useEffect(() => {
    const handleAiEvent = (e: any) => {
      const { teacher: t, day: d } = e.detail;
      if (t) setTeacher(t);
      if (d) setDay(d);
      setIsOpen(true);
      if (t) setTimeout(() => fetchSubstitutionData(t, d || "Дүйсенбі"), 500);
    };

    window.addEventListener("ai-substitute", handleAiEvent);
    return () => window.removeEventListener("ai-substitute", handleAiEvent);
  }, []);

  useEffect(() => {
    if (result && result.lessons_to_replace?.length > 0) {
      setExpandedLesson(result.lessons_to_replace[0].lesson.lesson_number)
    }
  }, [result])

  const fetchSubstitutionData = async (t: string, d: string) => {
    if (!t) return;
    setLoading(true)
    setResult(null)
    setAssignedLessons({})
    
    try {
      const res = await fetch("/api/substitute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sick_teacher_name: t, day_of_week: d })
      })
      const data = await res.json()
      setResult(data)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }
  const executeAssign = (lessonNum: number, candidate: Candidate) => {
    setAssignedLessons(prev => ({ ...prev, [lessonNum]: candidate }))
    setConflictData(null)
    if (result) {
       const nextUnassigned = result.lessons_to_replace.find((r: LessonResult) => 
          r.lesson.lesson_number > lessonNum && !assignedLessons[r.lesson.lesson_number]
       )
       if (nextUnassigned) {
           setExpandedLesson(nextUnassigned.lesson.lesson_number)
       } else {
           setExpandedLesson(null)
       }
    }
  }

  const handleAssign = async (lessonNum: number, candidate: Candidate) => {
    setValidatingLesson(lessonNum)
    setConflictData(null)
    
    const lessonData = result?.lessons_to_replace?.find((r: any) => r.lesson.lesson_number === lessonNum)?.lesson;
    
    try {
      const res = await fetch("/api/schedule/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          teacher_id: candidate.teacher.id,
          room_id: lessonData?.room_id,
          class_name: lessonData?.class_name,
          day_of_week: result?.day,
          lesson_number: lessonNum,
          subject_name: candidate.teacher.subject
        })
      })
      const data = await res.json()
      if (data.severity === 'warning' || data.severity === 'critical') {
        setConflictData({ lessonNum, candidate, ...data })
      } else {
        executeAssign(lessonNum, candidate)
      }
    } catch (e) {
      console.error(e)
      executeAssign(lessonNum, candidate)
    } finally {
      setValidatingLesson(null)
    }
  }

  const handleAutoAssignBest = () => {
    if (!result) return
    const newAssigned: Record<number, Candidate> = {}
    result.lessons_to_replace.forEach((r: LessonResult) => {
      if (r.topCandidates && r.topCandidates.length > 0) {
        newAssigned[r.lesson.lesson_number] = r.topCandidates[0]
      }
    })
    setAssignedLessons(newAssigned)
    setExpandedLesson(null)
  }

  const renderStars = (score: number) => {
    // Normalizing score up to 20 to a 5-star scale for visual purposes
    const normalizedStars = Math.max(1, Math.min(5, Math.round(score / 4)))
    return (
      <div className="flex items-center gap-0.5">
        {[1,2,3,4,5].map(i => (
           <Star key={i} className={`w-3.5 h-3.5 ${i <= normalizedStars ? 'fill-yellow-400 text-yellow-500' : 'fill-muted text-muted-foreground opacity-30'}`} />
        ))}
      </div>
    )
  }

  return (
    <>
      <Button variant="default" className="bg-orange-500 hover:bg-orange-600 text-white gap-2 shadow-lg shadow-orange-500/20" onClick={() => setIsOpen(true)}>
        <Zap className="w-4 h-4 fill-current" />
        Экстренная замена
      </Button>

      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm"
              onClick={() => setIsOpen(false)}
            />

            {/* Modal Container */}
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 py-8 pointer-events-none">
              <motion.div 
                initial={{ opacity: 0, scale: 0.95, y: 20 }} 
                animate={{ opacity: 1, scale: 1, y: 0 }} 
                exit={{ opacity: 0, scale: 0.95, y: 10 }}
                transition={{ type: "spring", bounce: 0, duration: 0.4 }}
                className="bg-card w-full max-w-4xl max-h-full overflow-hidden shadow-2xl rounded-2xl border border-border flex flex-col pointer-events-auto"
                onClick={e => e.stopPropagation()}
              >
                {/* HEAD */}
                <div className="flex items-center justify-between px-6 py-5 border-b bg-muted/20">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 flex items-center justify-center rounded-xl bg-orange-100/50 border border-orange-200">
                       <Zap className="w-5 h-5 text-orange-500 fill-orange-500" />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold tracking-tight">Smart Substitution</h2>
                      {result?.sick_teacher ? (
                        <p className="text-sm font-medium text-muted-foreground">Замена для: <span className="text-foreground">{result.sick_teacher}</span>, на {result.day}</p>
                      ) : (
                        <p className="text-sm font-medium text-muted-foreground">Новая замена</p>
                      )}
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => setIsOpen(false)} className="rounded-full">
                    <X className="w-5 h-5" />
                  </Button>
                </div>

                {/* MODAL BODY */}
                <div className="flex-1 overflow-y-auto p-6 bg-zinc-50/50 dark:bg-zinc-950/50">
                  {/* Selectors if not using Voice */}
                  {!result && !loading && (
                    <div className="max-w-md mx-auto mt-10 space-y-6">
                      <div className="space-y-4">
                        <div className="flex flex-col gap-2">
                          <label className="text-sm font-semibold">Учитель</label>
                          <select className="w-full h-11 rounded-lg border bg-background px-3" value={teacher} onChange={e => setTeacher(e.target.value)}>
                            <option value="">-- Выберите учителя --</option>
                            {teachers.map(t => <option key={t} value={t}>{t}</option>)}
                          </select>
                        </div>
                        <div className="flex flex-col gap-2">
                          <label className="text-sm font-semibold">День недели</label>
                          <select className="w-full h-11 rounded-lg border bg-background px-3" value={day} onChange={e => setDay(e.target.value)}>
                            {days.map(d => <option key={d} value={d}>{d}</option>)}
                          </select>
                        </div>
                        <Button className="w-full mt-2 gap-2" onClick={() => fetchSubstitutionData(teacher, day)} disabled={!teacher}>
                           <Zap className="w-4 h-4 fill-current" /> Искать кандидатов
                        </Button>
                      </div>
                    </div>
                  )}

                  {loading && (
                    <div className="flex flex-col items-center justify-center py-20 gap-4">
                      <Loader2 className="w-10 h-10 animate-spin text-orange-500" />
                      <p className="animate-pulse font-medium">Анализ матрицы графов учителей...</p>
                    </div>
                  )}

                  {result && !loading && !result.error && (
                    <div className="flex flex-col lg:flex-row gap-6">
                      
                      {/* КОЛОНКА 1: Уроки под угрозой (Summary) */}
                      <div className="lg:w-1/3 flex flex-col gap-4">
                        <h3 className="font-semibold flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 text-orange-500" />
                          Уроки под угрозой
                        </h3>
                        <div className="flex flex-col gap-3">
                          {result.lessons_to_replace?.length === 0 && (
                            <div className="p-4 border border-dashed rounded-xl text-center text-sm text-muted-foreground">
                               Нет уроков в этот день
                            </div>
                          )}
                          {result.lessons_to_replace?.map((r: LessonResult) => {
                            const isAssigned = !!assignedLessons[r.lesson.lesson_number]
                            const isEmpty = r.topCandidates.length === 0

                            return (
                              <div key={r.lesson.lesson_number} className={`p-4 rounded-xl border transition-all ${isAssigned ? 'bg-green-50/50 border-green-200 shadow-sm' : isEmpty ? 'bg-red-50/50 border-red-200' : 'bg-background hover:border-orange-200'}`} onClick={() => setExpandedLesson(r.lesson.lesson_number)}>
                                <div className="flex justify-between items-start mb-2">
                                  <Badge variant={isAssigned ? 'default' : 'outline'} className={isAssigned ? 'bg-green-600 hover:bg-green-700' : ''}>
                                    {r.lesson.lesson_number} Урок
                                  </Badge>
                                  {isAssigned && <CheckCircle2 className="w-4 h-4 text-green-600" />}
                                </div>
                                <div className="font-semibold text-foreground text-sm">{r.lesson.class_name} • {result.missingTeacher?.subject || "Предмет"}</div>
                                <div className="text-xs text-muted-foreground mt-1">Кабинет {r.lesson.room_id || "?"}</div>
                                
                                <div className="mt-3 pt-3 border-t">
                                  {isAssigned ? (
                                    <span className="text-xs font-semibold text-green-600">Замена: {assignedLessons[r.lesson.lesson_number].teacher.full_name.split(' ')[0]} {assignedLessons[r.lesson.lesson_number].teacher.full_name.split(' ')[1]?.[0] || ''}.</span>
                                  ) : isEmpty ? (
                                    <span className="text-xs font-semibold text-red-600">Конфликт (Кандидатов нет)</span>
                                  ) : (
                                    <span className="text-xs font-semibold text-orange-600">Нужна замена</span>
                                  )}
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      </div>

                      {/* КОЛОНКА 2: Ранжированные кандидаты */}
                      <div className="lg:w-2/3 flex flex-col gap-4">
                        <h3 className="font-semibold flex items-center gap-2">
                          Анализ и кандидаты
                        </h3>
                        <div className="flex flex-col gap-4">
                          {result.lessons_to_replace?.map((r: LessonResult) => {
                            const isExpanded = expandedLesson === r.lesson.lesson_number;
                            const assignedCand = assignedLessons[r.lesson.lesson_number];

                            return (
                              <Card key={r.lesson.lesson_number} className={`shadow-sm overflow-hidden transition-all ${isExpanded ? 'border-orange-300 ring-4 ring-orange-500/10' : 'border-border'}`}>
                                <CardContent className="p-0">
                                  {/* Header clickable */}
                                  <div className={`p-4 flex items-center justify-between cursor-pointer hover:bg-muted/30 transition-colors ${isExpanded ? 'bg-orange-50/30' : ''}`} onClick={() => setExpandedLesson(isExpanded ? null : r.lesson.lesson_number)}>
                                    <div className="flex items-center gap-4">
                                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm ${assignedCand ? 'bg-green-100 text-green-700' : 'bg-muted text-foreground'}`}>
                                        {r.lesson.lesson_number}
                                      </div>
                                      <div>
                                        <div className="font-semibold">{r.lesson.class_name}</div>
                                        <div className="text-xs text-muted-foreground">
                                          {assignedCand ? <span className="text-green-600 font-medium">Назначен(а): {assignedCand.teacher.full_name}</span> : 'Ожидает решения...'}
                                        </div>
                                      </div>
                                    </div>
                                    <ChevronDown className={`w-5 h-5 text-muted-foreground transition-transform ${isExpanded ? 'rotate-180 text-orange-500' : ''}`} />
                                  </div>

                                  {/* Body */}
                                  <AnimatePresence>
                                    {isExpanded && (
                                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden border-t">
                                        <div className="p-4 bg-muted/10 space-y-3">
                                          {r.topCandidates.length === 0 && (
                                            <div className="text-sm text-muted-foreground text-center p-4">Нет доступных кандидатов по языку/профилю</div>
                                          )}
                                          
                                          {/* Список топ-3 */}
                                          {r.topCandidates.map((cand, idx) => {
                                            const isThisCandAssigned = assignedCand?.teacher.id === cand.teacher.id;

                                            return (
                                              <div key={cand.teacher.id}>
                                                <div className={`flex flex-col sm:flex-row items-start sm:items-center justify-between p-3 gap-4 rounded-xl border transition-colors ${isThisCandAssigned ? 'bg-green-50 border-green-200' : 'bg-background hover:border-orange-200'}`}>
                                                
                                                <div className="flex items-center gap-3">
                                                  <div className="relative">
                                                     <div className="w-10 h-10 rounded-full bg-zinc-200 dark:bg-zinc-800 border-2 border-background flex items-center justify-center">
                                                        <UserSquare2 className="w-5 h-5 text-muted-foreground" />
                                                     </div>
                                                     {idx === 0 && <div className="absolute -top-1 -right-1 bg-yellow-400 text-yellow-900 w-4 h-4 rounded-full flex items-center justify-center font-bold text-[9px] border-2 border-background">1</div>}
                                                  </div>
                                                  
                                                  <div className="space-y-0.5">
                                                    <div className="font-semibold text-sm leading-none flex items-center gap-2">
                                                      {cand.teacher.full_name}
                                                      {renderStars(cand.score)}
                                                    </div>
                                                    <div className="text-xs text-muted-foreground flex gap-1 items-center">
                                                      <span className="truncate max-w-[200px] sm:max-w-[300px] block">
                                                        {cand.reasons.join(" • ")}
                                                      </span>
                                                    </div>
                                                  </div>
                                                </div>

                                                <Button size="sm" variant={isThisCandAssigned ? 'secondary' : idx === 0 ? 'default' : 'outline'} className={`w-full sm:w-auto shrink-0 ${idx === 0 && !isThisCandAssigned ? 'bg-orange-500 hover:bg-orange-600 text-white' : ''}`} disabled={validatingLesson === r.lesson.lesson_number} onClick={(e) => { e.stopPropagation(); handleAssign(r.lesson.lesson_number, cand) }}>
                                                  {validatingLesson === r.lesson.lesson_number && !isThisCandAssigned ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
                                                  {isThisCandAssigned ? <><CheckCircle2 className="w-4 h-4 mr-2" /> Назначено</> : "Назначить"}
                                                </Button>

                                              </div>

                                              {/* Conflict Warning UI */}
                                              {conflictData && conflictData.lessonNum === r.lesson.lesson_number && conflictData.candidate.teacher.id === cand.teacher.id && (
                                                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} className={`p-4 mt-2 rounded-xl border ${conflictData.severity === 'critical' ? 'bg-red-50/50 border-red-200' : 'bg-orange-50/50 border-orange-200'} w-full overflow-hidden`}>
                                                  <div className="flex gap-2 items-center mb-3">
                                                    <AlertTriangle className={`${conflictData.severity === 'critical' ? 'text-red-600' : 'text-orange-500'} w-5 h-5`} />
                                                    <strong className={conflictData.severity === 'critical' ? 'text-red-700' : 'text-orange-700'}>
                                                      Обнаружены конфликты:
                                                    </strong>
                                                    {conflictData.severity === 'critical' && <Badge variant="destructive" className="ml-auto text-xs">Критично</Badge>}
                                                  </div>
                                                  
                                                  <ul className="list-disc pl-6 mb-5 text-sm text-slate-700 space-y-1">
                                                    {conflictData.conflicts?.map((c:string, i:number) => <li key={i} dangerouslySetInnerHTML={{ __html: c.replace(/(\([^)]+\))/g, '<b>$1</b>') }} />)}
                                                  </ul>
                                                  
                                                  <div className="font-semibold text-sm mb-3">Возможные решения:</div>
                                                  <div className="flex flex-col gap-2">
                                                    {conflictData.solutions?.map((sol: any) => {
                                                      const isBypass = sol.action_type === 'bypass'
                                                      const isDisabled = isBypass && conflictData.severity === 'critical'
                                                      
                                                      return (
                                                        <Button 
                                                          key={sol.title} 
                                                          variant={isBypass ? 'outline' : 'secondary'} 
                                                          className={`justify-start h-auto py-3 px-4 ${isDisabled ? 'opacity-50 cursor-not-allowed' : ''} ${!isBypass ? 'bg-white shadow-sm border' : 'border-dashed'}`}
                                                          disabled={isDisabled}
                                                          onClick={(e) => {
                                                            e.stopPropagation()
                                                            if (isBypass && !isDisabled) executeAssign(r.lesson.lesson_number, cand)
                                                            else setConflictData(null) // cancel or select other option closes warning
                                                          }}
                                                        >
                                                            <div className="flex flex-col items-start text-left gap-1">
                                                              <span className={`font-bold flex gap-2 ${isBypass && !isDisabled ? 'text-red-600' : ''}`}>[{sol.label}] {sol.title}</span>
                                                              <span className="text-xs font-normal text-muted-foreground whitespace-normal">{sol.description}</span>
                                                            </div>
                                                        </Button>
                                                      )
                                                    })}
                                                  </div>
                                                </motion.div>
                                              )}
                                              </div>
                                            )
                                          })}
                                        </div>
                                      </motion.div>
                                    )}
                                  </AnimatePresence>
                                </CardContent>
                              </Card>
                            )
                          })}
                        </div>
                      </div>

                    </div>
                  )}

                  {result?.error && (
                    <div className="p-4 border rounded-xl bg-red-50 text-red-800 text-center">
                      ⚠ {result.error}
                    </div>
                  )}
                </div>

                {/* BOTTOM ACTION BAR */}
                {result && !loading && !result.error && (
                  <div className="px-6 py-4 border-t bg-muted/20 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="text-sm font-medium text-muted-foreground">
                      Назначено: <span className="text-foreground">{Object.keys(assignedLessons).length}</span> из {result.lessons_to_replace?.length || 0}
                    </div>
                    
                    <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                      <Button variant="outline" className="w-full sm:w-auto text-muted-foreground border-dashed">
                        <CalendarX className="w-4 h-4 mr-2" /> Отменить уроки
                      </Button>
                      
                      <Button variant="secondary" className="w-full sm:w-auto" onClick={handleAutoAssignBest}>
                        <Zap className="w-4 h-4 mr-2 text-orange-500" /> Назначить лучших автоматически
                      </Button>

                      <Button className="w-full sm:w-auto" disabled={Object.keys(assignedLessons).length === 0} onClick={() => { setIsOpen(false); /* Optional: Dispatch global event for live pulse */ }}>
                        Завершить <ArrowRight className="w-4 h-4 ml-2" />
                      </Button>
                    </div>
                  </div>
                )}
              </motion.div>
            </div>
          </>
        )}
      </AnimatePresence>
    </>
  )
}
