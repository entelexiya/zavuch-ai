"use client"

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { AlertCircle, Clock, Utensils, Users, MessageCircle, LayoutDashboard, Sparkles } from "lucide-react"
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer, AreaChart, Area } from "recharts"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { SubstituteModal } from "@/components/substitute-modal"
import { RagModal } from "@/components/rag-modal"
import { Omnibar } from "@/components/omnibar"

// Моковые данные для графиков
const teacherLoadData = [
  { name: "Мат", hours: 24, max: 20 },
  { name: "Физ", hours: 18, max: 20 },
  { name: "Ист", hours: 22, max: 20 },
  { name: "Лит", hours: 16, max: 20 },
  { name: "Англ", hours: 26, max: 20 },
]

const attendanceData = [
  { time: "08:00", count: 850 },
  { time: "09:00", count: 910 },
  { time: "10:00", count: 915 },
  { time: "11:00", count: 912 },
  { time: "12:00", count: 900 },
]

export default function Dashboard() {
  const [tasks, setTasks] = useState<any[]>([])
  const [loadingTasks, setLoadingTasks] = useState(true)

  const [canteenReports, setCanteenReports] = useState<any[]>([])
  const [loadingCanteen, setLoadingCanteen] = useState(true)

  const fetchTasks = async () => {
    try {
      const res = await fetch('/api/tasks')
      const data = await res.json()
      if (data.success && data.tasks) {
        setTasks(data.tasks)
      }
    } catch(e) {
      console.error("Failed to fetch tasks:", e)
    } finally {
      setLoadingTasks(false)
    }
  }

  useEffect(() => {
    fetchTasks()
    window.addEventListener('task-added', fetchTasks)
    return () => window.removeEventListener('task-added', fetchTasks)
  }, [])

  const fetchCanteen = async () => {
    try {
      const res = await fetch('/api/canteen')
      const data = await res.json()
      if (data.success && data.reports) {
        setCanteenReports(data.reports)
      }
    } catch(e) {
      console.error("Failed to fetch canteen reports:", e)
    } finally {
      setLoadingCanteen(false)
    }
  }

  useEffect(() => {
    fetchCanteen()
    window.addEventListener('canteen-updated', fetchCanteen)
    return () => window.removeEventListener('canteen-updated', fetchCanteen)
  }, [])

  const totalPortions = canteenReports.reduce((sum, r) => sum + (r.portions || 0), 0)

  // Typewriter effect state
  const [briefingText, setBriefingText] = useState("")
  const fullText = "✨ AI Сводка: Сегодня 100% явка педагогов. Нагрузка на столовую выше нормы на 12%. В кабинете 104 открыт критический инцидент."
  
  useEffect(() => {
    let i = 0
    const interval = setInterval(() => {
      setBriefingText(fullText.substring(0, i))
      i++
      if (i > fullText.length) clearInterval(interval)
    }, 40)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="flex flex-col gap-6 w-full max-w-7xl mx-auto pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Доброе утро, Анна Викторовна!</h1>
        <div className="flex flex-col sm:flex-row gap-2">
          <RagModal />
          <SubstituteModal />
        </div>
      </div>

      <Omnibar />

      {/* AI Morning Briefing */}
      <motion.div 
        initial={{ opacity: 0, y: -10 }} 
        animate={{ opacity: 1, y: 0 }} 
        className="w-full relative overflow-hidden rounded-3xl p-6 border border-orange-200/50 dark:border-orange-900/30 shadow-sm"
      >
        <div className="absolute inset-0 bg-gradient-to-r from-purple-100 via-orange-50 to-amber-100 dark:from-purple-900/20 dark:via-orange-900/20 dark:to-amber-900/20 opacity-80" />
        <div className="relative z-10 font-medium text-slate-800 dark:text-slate-200 flex items-center gap-2">
          <span>{briefingText}</span>
          <span className="w-1.5 h-4 bg-orange-500 animate-pulse ml-0.5 inline-block" />
        </div>
      </motion.div>

      {/* Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
        
        {/* Инциденты ( span-1 md:span-2 ) */}
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 }} className="md:col-span-2 lg:col-span-2">
          <Card className="h-full rounded-3xl bg-white/60 dark:bg-black/40 backdrop-blur-xl border-gray-200/50 dark:border-gray-800/50 shadow-sm overflow-hidden">
            <CardHeader className="pb-2">
              <div className="flex flex-row items-center justify-between">
                <CardTitle className="text-lg font-semibold flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-red-500" />
                  Срочные инциденты
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-bold text-red-600 mb-4 tracking-tight">{tasks.length} <span className="text-sm font-medium text-muted-foreground tracking-normal">активных</span></div>
              <div className="flex flex-col gap-3">
                {loadingTasks ? (
                  <p className="text-sm text-muted-foreground animate-pulse">Загрузка инцидентов...</p>
                ) : tasks.length === 0 ? (
                  <p className="text-sm text-muted-foreground">В школе всё спокойно! ✨</p>
                ) : tasks.map((task) => (
                  <div key={task.id} className="flex flex-col gap-1.5 p-3 rounded-2xl bg-white dark:bg-slate-900 shadow-sm border border-slate-100 dark:border-slate-800 transform transition-all hover:scale-[1.01]">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium leading-snug">{task.title}</p>
                      <Badge variant="destructive" className="whitespace-nowrap shrink-0 rounded-full px-2.5 shadow-sm bg-red-500 text-white">
                        Критично
                      </Badge>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1"><Users className="w-3 h-3" /> {task.assignee}</span>
                      <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> Только что</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Столовая ( span-1 md:span-1 lg:span-2 ) */}
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 }} className="md:col-span-1 lg:col-span-2">
          <Card className="h-full rounded-3xl bg-white/60 dark:bg-black/40 backdrop-blur-xl border-gray-200/50 dark:border-gray-800/50 shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg font-semibold flex items-center gap-2">
                <Utensils className="w-5 h-5 text-green-500" />
                Столовая (Онлайн)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col gap-4">
                <div>
                   <p className="text-sm font-medium text-muted-foreground">Порций заказано</p>
                   <p className="text-4xl font-bold tracking-tight text-green-600">{loadingCanteen ? "..." : totalPortions}</p>
                </div>
                
                <div className="space-y-2 max-h-[160px] overflow-y-auto pr-2">
                  {loadingCanteen ? (
                     <p className="text-sm text-muted-foreground animate-pulse">Загрузка данных...</p>
                  ) : canteenReports.length === 0 ? (
                     <p className="text-sm text-muted-foreground py-2">Отчетов пока нет.</p>
                  ) : (
                    canteenReports.map((report) => (
                      <div key={report.id} className="flex justify-between items-center bg-white dark:bg-slate-900 p-2.5 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 hover:border-green-200 transition-colors">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm">{report.class_name}</span>
                          {report.source === 'whatsapp' ? (
                            <span title="Введено через WhatsApp">
                              <MessageCircle className="w-3.5 h-3.5 text-green-500" />
                            </span>
                          ) : (
                            <span title="Введено в Дашборде">
                              <LayoutDashboard className="w-3.5 h-3.5 text-muted-foreground" />
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-muted-foreground flex items-center gap-2">
                          <span title="Всего детей" className="hidden sm:inline">Всего: {report.total_kids}</span>
                          <span title="Отсутствующих" className="text-red-500 font-medium">Болеют: {report.absent_kids}</span>
                          <Badge variant="secondary" className="ml-1 bg-green-100 text-green-700 hover:bg-green-100 border-none rounded-full px-2">
                            {report.portions} п.
                          </Badge>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Нагрузка преподавателей (Chart 1) */}
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.3 }} className="md:col-span-2 lg:col-span-2">
          <Card className="h-full rounded-3xl bg-white/60 dark:bg-black/40 backdrop-blur-xl border-gray-200/50 dark:border-gray-800/50 shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold text-slate-700 dark:text-slate-300">Нагрузка по кафедрам (Часы)</CardTitle>
            </CardHeader>
            <CardContent className="h-[220px] w-full pt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={teacherLoadData}>
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#888' }} />
                  <Tooltip cursor={{ fill: 'transparent' }} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                  <Bar dataKey="hours" fill="#f97316" radius={[4, 4, 0, 0]} barSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>

        {/* Аналитика посещаемости (Chart 2) */}
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.4 }} className="md:col-span-1 lg:col-span-2">
          <Card className="h-full rounded-3xl bg-white/60 dark:bg-black/40 backdrop-blur-xl border-gray-200/50 dark:border-gray-800/50 shadow-sm overflow-hidden relative">
            <CardHeader className="pb-0 pt-5 relative z-10">
              <CardTitle className="text-base font-semibold text-slate-700 dark:text-slate-300">Явка учеников (Динамика)</CardTitle>
            </CardHeader>
            <CardContent className="h-[220px] w-full p-0 absolute bottom-0 left-0">
               <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={attendanceData} margin={{ top: 40, right: 0, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                  <Area type="monotone" dataKey="count" stroke="#8b5cf6" strokeWidth={3} fillOpacity={1} fill="url(#colorCount)" />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>

      </div>
    </div>
  )
}
