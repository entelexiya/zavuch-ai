"use client"

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { 
  AlertCircle, 
  Clock, 
  Utensils, 
  Users, 
  MessageCircle, 
  LayoutDashboard, 
  Sparkles, 
  RefreshCw, 
  Activity,
  Bot
} from "lucide-react"
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer, AreaChart, Area, CartesianGrid, YAxis } from "recharts"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { SubstituteModal } from "@/components/substitute-modal"
import { RagModal } from "@/components/rag-modal"
import { CommandCenter } from "@/components/command-center"
import { KanbanBoard } from "@/components/kanban-board"

const teacherLoadData = [
  { name: "Нажмадинов М.", hours: 28 },
  { name: "Есалина К.", hours: 24 },
  { name: "Караева А.", hours: 22 },
  { name: "Омаров С.", hours: 18 },
  { name: "Исаев Т.", hours: 16 },
]

const canteenTrendData = [
  { time: "08:30", name: "Завтрак 1", portions: 120 },
  { time: "09:35", name: "Завтрак 2", portions: 145 },
  { time: "11:40", name: "Обед 1", portions: 210 },
  { time: "12:45", name: "Обед 2", portions: 245 },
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
      if (data.success && data.tasks) setTasks(data.tasks)
    } catch(e) {
      console.error("Failed to fetch tasks:", e)
    } finally {
      setLoadingTasks(false)
    }
  }

  const fetchCanteen = async () => {
    try {
      const res = await fetch('/api/canteen')
      const data = await res.json()
      if (data.success && data.reports) setCanteenReports(data.reports)
    } catch(e) {
      console.error("Failed to fetch canteen:", e)
    } finally {
      setLoadingCanteen(false)
    }
  }

  useEffect(() => {
    fetchTasks()
    fetchCanteen()
    window.addEventListener('task-added', fetchTasks)
    window.addEventListener('canteen-updated', fetchCanteen)
    return () => {
      window.removeEventListener('task-added', fetchTasks)
      window.removeEventListener('canteen-updated', fetchCanteen)
    }
  }, [])

  return (
    <div className="flex flex-col gap-6 w-full max-w-[1400px] mx-auto pb-10">
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white mb-1">Aqbobek OS</h1>
          <p className="text-muted-foreground text-sm font-medium">Mission Control Center • Анна Викторовна</p>
        </div>
        <div className="flex gap-2">
          <RagModal />
          <SubstituteModal />
        </div>
      </div>

      {/* LIVE PULSE WIDGETS */}
      <div className="flex flex-nowrap w-full gap-4 overflow-x-auto pb-4 scrollbar-hide snap-x">
        {/* Widget 1: Attendance */}
        <div className="snap-start min-w-[220px] flex-1 p-4 bg-white/60 dark:bg-black/40 backdrop-blur-xl border border-gray-200/50 dark:border-gray-800/50 rounded-3xl shadow-sm flex flex-col gap-1.5 transition-all hover:bg-white/80 dark:hover:bg-black/60 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-16 h-16 bg-green-500/10 rounded-bl-[100px] transition-all group-hover:scale-110" />
          <div className="flex items-center gap-2 text-sm text-slate-500 font-medium z-10">
            <Users className="w-4 h-4 text-green-500" /> Посещаемость сегодня
          </div>
          <div className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 z-10 mt-1">380/412</div>
          <div className="text-[13px] font-semibold text-green-600 flex items-center gap-1.5 mt-auto z-10 pt-1">
            <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" /> Отличная (92%)
          </div>
        </div>

        {/* Widget 2: Canteen */}
        <div className="snap-start min-w-[220px] flex-1 p-4 bg-white/60 dark:bg-black/40 backdrop-blur-xl border border-gray-200/50 dark:border-gray-800/50 rounded-3xl shadow-sm flex flex-col gap-1.5 transition-all hover:bg-white/80 dark:hover:bg-black/60 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-16 h-16 bg-blue-500/10 rounded-bl-[100px] transition-all group-hover:scale-110" />
          <div className="flex items-center gap-2 text-sm text-slate-500 font-medium z-10">
            <Utensils className="w-4 h-4 text-blue-500" /> Порций на обед
          </div>
          <div className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 z-10 mt-1">245</div>
          <div className="text-[13px] font-medium text-slate-500 flex items-center gap-1.5 mt-auto z-10 pt-1">
            <Clock className="w-3.5 h-3.5" /> Обновлено в 10:45
          </div>
        </div>

        {/* Widget 3: Incidents */}
        <div className="snap-start min-w-[220px] flex-1 p-4 bg-white/60 dark:bg-black/40 backdrop-blur-xl border border-gray-200/50 dark:border-gray-800/50 rounded-3xl shadow-sm flex flex-col gap-1.5 transition-all hover:bg-white/80 dark:hover:bg-black/60 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-16 h-16 bg-red-500/10 rounded-bl-[100px] transition-all group-hover:scale-110" />
          <div className="flex items-center gap-2 text-sm text-slate-500 font-medium z-10">
            <AlertCircle className="w-4 h-4 text-red-500" /> Открытые инциденты
          </div>
          <div className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 z-10 mt-1">3</div>
          <div className="text-[13px] font-semibold text-red-600 flex items-center gap-1.5 mt-auto z-10 pt-1">
             <div className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" /> 1 критичный
          </div>
        </div>

        {/* Widget 4: Substitutions */}
        <div className="snap-start min-w-[220px] flex-1 p-4 bg-white/60 dark:bg-black/40 backdrop-blur-xl border border-gray-200/50 dark:border-gray-800/50 rounded-3xl shadow-sm flex flex-col gap-1.5 transition-all hover:bg-white/80 dark:hover:bg-black/60 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-16 h-16 bg-teal-500/10 rounded-bl-[100px] transition-all group-hover:scale-110" />
          <div className="flex items-center gap-2 text-sm text-slate-500 font-medium z-10">
            <RefreshCw className="w-4 h-4 text-teal-500" /> Замены сегодня
          </div>
          <div className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 z-10 mt-1">2 <span className="text-lg text-slate-400 font-medium ml-0.5">/ 2</span></div>
          <div className="text-[13px] font-semibold text-teal-600 flex items-center gap-1.5 mt-auto z-10 pt-1">
             Все закрыты
          </div>
        </div>

        {/* Widget 5: Tasks */}
        <div className="snap-start min-w-[220px] flex-1 p-4 bg-white/60 dark:bg-black/40 backdrop-blur-xl border border-gray-200/50 dark:border-gray-800/50 rounded-3xl shadow-sm flex flex-col gap-1.5 transition-all hover:bg-white/80 dark:hover:bg-black/60 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-16 h-16 bg-yellow-500/10 rounded-bl-[100px] transition-all group-hover:scale-110" />
          <div className="flex items-center gap-2 text-sm text-slate-500 font-medium z-10">
            <LayoutDashboard className="w-4 h-4 text-yellow-500" /> Задачи в работе
          </div>
          <div className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 z-10 mt-1">4</div>
          <div className="text-[13px] font-medium text-yellow-600 flex items-center gap-1.5 mt-auto z-10 pt-1">
             Из 12 непрочитанных
          </div>
        </div>

        {/* Widget 6: Load Index */}
        <div className="snap-start min-w-[220px] flex-1 p-4 bg-white/60 dark:bg-black/40 backdrop-blur-xl border border-gray-200/50 dark:border-gray-800/50 rounded-3xl shadow-sm flex flex-col gap-1.5 transition-all hover:bg-white/80 dark:hover:bg-black/60 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-16 h-16 bg-indigo-500/10 rounded-bl-[100px] transition-all group-hover:scale-110" />
          <div className="flex items-center gap-2 text-sm text-slate-500 font-medium z-10">
            <Activity className="w-4 h-4 text-indigo-500" /> Индекс нагрузки
          </div>
          <div className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 z-10 mt-1">87%</div>
          <div className="text-[13px] font-semibold text-indigo-600 flex items-center gap-1.5 mt-auto z-10 pt-1">
             Стабильно
          </div>
        </div>
      </div>

      <CommandCenter />

      {/* BENTO GRID */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">

        {/* AI Briefing Banner (col-span-full) */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }} 
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="col-span-full relative overflow-hidden rounded-3xl p-6 border border-indigo-200/50 dark:border-indigo-900/30 shadow-sm"
        >
          {/* Animated gradient background check */}
          <div className="absolute inset-0 bg-gradient-to-r from-blue-100/80 via-indigo-100/50 to-purple-100/80 dark:from-blue-950/40 dark:via-indigo-950/30 dark:to-purple-950/40 opacity-80" />
          <div className="relative z-10 flex gap-4 pr-4">
            <div className="mt-1 bg-white dark:bg-slate-800 p-2 rounded-xl shadow-sm shrink-0 h-10 w-10 flex items-center justify-center">
              <Bot className="w-6 h-6 text-indigo-600" />
            </div>
            <p className="text-[15px] font-medium text-slate-800 dark:text-slate-200 leading-relaxed max-w-5xl">
              <span className="font-bold text-indigo-700 dark:text-indigo-400 mr-2">✨ Aqbobek AI:</span> 
              Доброе утро! Сегодня 100% явка педагогов. Внимание: У 8Б математика 3-й день подряд 1-м уроком. Учитель Нажмадинов М. имеет 7 уроков подряд — высокий риск выгорания. Рекомендую пересмотреть расписание.
            </p>
          </div>
        </motion.div>

        {/* INBOX AND KANBAN SPLIT */}
        <div className="col-span-full grid grid-cols-1 xl:grid-cols-3 gap-6 mb-4">
          
          {/* AI Inbox Column (Left 1/3) */}
          <div className="xl:col-span-1 flex flex-col h-[500px]">
            <Card className="flex-1 rounded-3xl bg-white/60 dark:bg-black/40 backdrop-blur-xl border border-indigo-100/50 dark:border-indigo-900/30 shadow-sm flex flex-col overflow-hidden">
              <CardHeader className="pb-3 border-b border-slate-100 dark:border-slate-800 shrink-0 bg-white/40 dark:bg-slate-900/40">
                <CardTitle className="text-xl font-bold flex items-center justify-between">
                  Штаб (Inbox)
                  <Badge className="bg-indigo-500 text-white border-0 font-bold px-2 py-0">3 Срочных</Badge>
                </CardTitle>
                <p className="text-xs text-slate-500">Приоритезировано AI-ассистентом</p>
              </CardHeader>
              <CardContent className="flex-1 p-0 flex flex-col gap-0 overflow-y-auto custom-scrollbar bg-slate-50/50 dark:bg-slate-900/20">
                {/* Section 1: Critical */}
                <div className="px-4 py-2 bg-red-50 dark:bg-red-950/20 text-xs font-bold text-red-600 dark:text-red-400 border-b border-red-100 dark:border-red-900/30 sticky top-0 z-10 backdrop-blur-sm">
                  🔴 Требует решения СЕЙЧАС
                </div>
                {tasks.map((task, idx) => (
                   <div key={task.id || idx} className="p-4 border-b border-slate-100 dark:border-slate-800/50 hover:bg-white dark:hover:bg-slate-800/50 cursor-pointer transition-colors relative group">
                     {/* Red dot indicator */}
                     <div className="absolute left-3 top-[22px] w-1.5 h-1.5 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]" />
                     <div className="pl-3">
                       <p className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-1 leading-tight group-hover:text-indigo-600 transition-colors">🚨 {task.title}</p>
                       <div className="flex items-center gap-2 text-xs text-slate-500 mt-2">
                         <span className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-slate-600 dark:text-slate-300">
                           <Users className="w-3 h-3" /> {task.assignee || 'Завхоз'}
                         </span>
                         <span className="flex flex-1 items-center gap-1"><Clock className="w-3 h-3" /> 2 мин назад</span>
                       </div>
                     </div>
                   </div>
                ))}
                
                {/* Section 2: To Review */}
                <div className="px-4 py-2 bg-amber-50 dark:bg-amber-950/20 text-xs font-bold text-amber-600 dark:text-amber-400 border-y border-amber-100 dark:border-amber-900/30 sticky top-0 z-10 backdrop-blur-sm mt-2">
                  🟡 На согласовании
                </div>
                <div className="p-4 border-b border-slate-100 dark:border-slate-800/50 hover:bg-white dark:hover:bg-slate-800/50 cursor-pointer transition-colors">
                   <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-1 leading-tight">🌴 Заявление на отпуск (Караева А.)</p>
                   <p className="text-xs text-slate-500 line-clamp-2">"Прошу предоставить отгул на пятницу по семейным обстоятельствам..."</p>
                </div>
                
                {/* Section 3: Info */}
                <div className="px-4 py-2 bg-emerald-50 dark:bg-emerald-950/20 text-xs font-bold text-emerald-600 dark:text-emerald-400 border-y border-emerald-100 dark:border-emerald-900/30 sticky top-0 z-10 backdrop-blur-sm mt-2">
                  🟢 Информационное
                </div>
                <div className="p-4 hover:bg-white dark:hover:bg-slate-800/50 cursor-pointer transition-colors">
                   <p className="text-sm font-medium text-slate-700 dark:text-slate-200 mb-1 leading-tight">📊 Сводка: Питание 1 смена</p>
                   <p className="text-xs text-slate-500">Порций выдано: 245. Все классы охвачены.</p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Kanban Board Column (Right 2/3) */}
          <div className="xl:col-span-2">
            <KanbanBoard />
          </div>

        </div>

        {/* Столовая (Живой отчет) */}
        <div className="md:col-span-1 lg:col-span-1 flex flex-col">
          <Card className="flex-1 rounded-3xl bg-white/60 dark:bg-black/40 backdrop-blur-xl border-gray-200/50 dark:border-gray-800/50 shadow-sm flex flex-col">
            <CardHeader className="pb-2 shrink-0">
              <CardTitle className="text-lg font-semibold flex items-center gap-2">
                <Utensils className="w-5 h-5 text-blue-500" />
                Трекер столовой
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-1">
               <div className="mb-4">
                 <p className="text-sm font-medium text-muted-foreground">Заказов на сегодня</p>
                 <p className="text-4xl font-bold tracking-tight text-blue-600">
                   {loadingCanteen ? "..." : canteenReports.reduce((sum, r) => sum + (r.portions || 0), 0)}
                 </p>
               </div>
               
               <div className="space-y-2.5 max-h-[180px] overflow-y-auto pr-1">
                 {loadingCanteen ? (
                    <p className="text-sm text-muted-foreground animate-pulse">Загрузка данных...</p>
                 ) : canteenReports.length === 0 ? (
                    <p className="text-sm text-muted-foreground">Отчетов пока нет.</p>
                 ) : (
                   canteenReports.map((report) => (
                     <div key={report.id} className="flex flex-col bg-white dark:bg-slate-900 p-3 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800">
                       <div className="flex justify-between items-center mb-1.5">
                         <div className="flex items-center gap-2">
                           <span className="font-bold text-sm tracking-tight">{report.class_name}</span>
                         </div>
                         <Badge variant="secondary" className="bg-blue-50 text-blue-700 hover:bg-blue-100 border-none rounded-full px-2.5 py-0.5">
                           {report.portions} п.
                         </Badge>
                       </div>
                       <div className="text-xs text-muted-foreground flex items-center justify-between">
                         <span>Детей: {report.total_kids}</span>
                         <span className="text-red-500 font-medium text-[11px] bg-red-50 px-1.5 py-0.5 rounded-md">Болеют: {report.absent_kids}</span>
                       </div>
                     </div>
                   ))
                 )}
               </div>
            </CardContent>
          </Card>
        </div>

        {/* График Столовой (Area Chart) */}
        <div className="md:col-span-3 lg:col-span-1 flex flex-col">
           <Card className="flex-1 rounded-3xl bg-white/60 dark:bg-black/40 backdrop-blur-xl border-gray-200/50 dark:border-gray-800/50 shadow-sm relative overflow-hidden flex flex-col min-h-[250px]">
             <CardHeader className="pb-0 relative z-10 shrink-0">
               <CardTitle className="text-base font-semibold text-slate-700 dark:text-slate-300">Тренд выдачи (Столовая)</CardTitle>
             </CardHeader>
             <CardContent className="h-full w-full p-0 flex-1 relative absolute inset-x-0 bottom-0 mt-4">
                <ResponsiveContainer width="100%" height="100%" minHeight={200}>
                 <AreaChart data={canteenTrendData} margin={{ top: 20, right: 0, left: 0, bottom: 0 }}>
                   <defs>
                     <linearGradient id="canteenGradient" x1="0" y1="0" x2="0" y2="1">
                       <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.5}/>
                       <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                     </linearGradient>
                   </defs>
                   <Tooltip 
                     contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} 
                     itemStyle={{ color: '#1e293b', fontWeight: 600 }}
                     labelStyle={{ color: '#64748b', fontSize: '12px' }}
                   />
                   <Area type="monotone" dataKey="portions" name="Порции" stroke="#3b82f6" strokeWidth={4} fillOpacity={1} fill="url(#canteenGradient)" />
                 </AreaChart>
               </ResponsiveContainer>
             </CardContent>
           </Card>
        </div>

        {/* График Нагрузки Учителей (Bar Chart) */}
        <div className="col-span-full md:col-span-3 lg:col-span-4 flex flex-col">
          <Card className="flex-1 rounded-3xl bg-white/60 dark:bg-black/40 backdrop-blur-xl border-gray-200/50 dark:border-gray-800/50 shadow-sm p-2">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-semibold flex items-center justify-between">
                <span>Баланс нагрузки (Топ-5 учителей)</span>
                <Badge variant="outline" className="bg-orange-50 text-orange-700 border-none">Внимание на переработки</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={teacherLoadData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 13, fill: '#64748b', fontWeight: 500 }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} />
                  <Tooltip 
                    cursor={{ fill: 'rgba(239, 246, 255, 0.5)' }} 
                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 25px -5px rgb(0 0 0 / 0.1)', padding: '12px 16px' }}
                    itemStyle={{ color: '#0f172a', fontWeight: 700, fontSize: '15px' }}
                  />
                  <Bar dataKey="hours" name="Часов нагрузка" fill="#f97316" radius={[6, 6, 0, 0]} barSize={48} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

      </div>
    </div>
  )
}
