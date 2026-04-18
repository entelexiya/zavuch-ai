"use client"

import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import { MoreHorizontal, Clock, Flame, CheckCircle2, AlertCircle } from "lucide-react"

// Типы для карточек
type Priority = 'urgent' | 'normal' | 'low'
type TaskState = 'НОВАЯ' | 'В РАБОТЕ' | 'НА ПРОВЕРКЕ' | 'ГОТОВО'

interface Task {
  id: string
  title: string
  assignee: { name: string; avatar: string }
  deadline: string
  priority: Priority
  slaHours: number
  status: TaskState
}

const mockTasks: Task[] = [
  { id: "1", title: "Заказать новые лампы в каб 205", assignee: { name: "Ержан", avatar: "👨‍🔧" }, deadline: "Сегодня, 14:00", priority: "urgent", slaHours: 2, status: "НОВАЯ" },
  { id: "2", title: "Проверить отопление на 3 этаже", assignee: { name: "Ержан", avatar: "👨‍🔧" }, deadline: "Завтра", priority: "normal", slaHours: 24, status: "В РАБОТЕ" },
  { id: "3", title: "Составить меню на следующую неделю", assignee: { name: "Назкен", avatar: "👩‍🍳" }, deadline: "Пятница", priority: "normal", slaHours: 48, status: "НА ПРОВЕРКЕ" },
  { id: "4", title: "Починить замок в раздевалке", assignee: { name: "Айгерим", avatar: "👩‍💼" }, deadline: "Вчера", priority: "urgent", slaHours: -5, status: "НОВАЯ" },
]

export function KanbanBoard() {
  const [tasks, setTasks] = useState<Task[]>(mockTasks)

  // Demo persistence
  useEffect(() => {
     const saved = localStorage.getItem('aqbobek_tasks')
     if (saved) {
         setTasks(JSON.parse(saved))
     }
  }, [])

  useEffect(() => {
     localStorage.setItem('aqbobek_tasks', JSON.stringify(tasks))
  }, [tasks])

  const columns: { title: TaskState; color: string }[] = [
    { title: "НОВАЯ", color: "bg-blue-500/10 border-blue-500/20 text-blue-600" },
    { title: "В РАБОТЕ", color: "bg-amber-500/10 border-amber-500/20 text-amber-600" },
    { title: "НА ПРОВЕРКЕ", color: "bg-purple-500/10 border-purple-500/20 text-purple-600" },
    { title: "ГОТОВО", color: "bg-emerald-500/10 border-emerald-500/20 text-emerald-600" },
  ]

  const handleDragStart = (e: React.DragEvent, id: string) => {
    e.dataTransfer.setData("taskId", id)
  }

  const handleDrop = (e: React.DragEvent, status: TaskState) => {
    e.preventDefault()
    const id = e.dataTransfer.getData("taskId")
    setTasks(prev => prev.map(t => t.id === id ? { ...t, status } : t))
    // Здесь мог бы быть API колл `/api/tasks/updateStatus` и отправка уведомления исполнителю если статус ГОТОВО
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
  }

  return (
    <div className="w-full flex flex-col gap-6 h-full">
      
      {/* Board */}
      <div className="flex gap-4 overflow-x-auto pb-4 h-[500px]">
        {columns.map(col => (
          <div 
            key={col.title}
            onDrop={(e) => handleDrop(e, col.title)}
            onDragOver={handleDragOver}
            className="flex-1 min-w-[260px] bg-white/40 dark:bg-black/20 backdrop-blur-md rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col"
          >
            <div className={`text-xs font-bold px-3 py-1.5 rounded-lg border w-fit mb-4 ${col.color}`}>
              {col.title} • {tasks.filter(t => t.status === col.title).length}
            </div>

            <div className="flex flex-col gap-3 flex-1 overflow-y-auto pr-1 custom-scrollbar">
              {tasks.filter(t => t.status === col.title).map(task => (
                <motion.div
                  layoutId={task.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e as any, task.id)}
                  key={task.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-xl shadow-sm cursor-grab active:cursor-grabbing hover:shadow-md hover:border-indigo-300 dark:hover:border-indigo-700 transition-all group"
                >
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-sm font-medium text-slate-800 dark:text-slate-100 leading-tight">
                      {task.title}
                    </span>
                    <button className="text-slate-400 hover:text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity">
                      <MoreHorizontal className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 mt-3 text-xs">
                    <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-md">
                      <span>{task.assignee.avatar}</span>
                      <span className="font-medium text-slate-600 dark:text-slate-300">{task.assignee.name}</span>
                    </div>

                    {task.priority === 'urgent' && (
                      <div className="flex items-center gap-1 bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 px-2 py-1 rounded-md font-bold">
                        <Flame className="w-3 h-3" /> Срочно
                      </div>
                    )}
                    
                    <div className={`flex items-center gap-1 px-2 py-1 rounded-md ${task.slaHours < 0 ? 'bg-red-100 text-red-600' : 'bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-400'}`}>
                      <Clock className="w-3 h-3" />
                      {task.slaHours < 0 ? `Просрочено!` : `SLA: ${task.slaHours}ч`}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Analytics Panel */}
      <div className="bg-white/60 dark:bg-slate-900/60 backdrop-blur-xl border border-indigo-100 dark:border-indigo-900/50 rounded-2xl p-5 flex items-center justify-between">
        <div>
          <h4 className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-2 mb-1">
            📊 Аналитика нагрузки персонала
          </h4>
          <p className="text-xs text-slate-500">Система автоматически оценивает плотность задач сотрудников.</p>
        </div>
        
        <div className="flex gap-4">
          <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 px-4 py-2 rounded-xl flex items-center gap-3">
             <div className="text-2xl">👩‍🍳</div>
             <div>
                <div className="text-xs font-bold text-amber-700 dark:text-amber-400 flex items-center gap-1">Назкен (Завстоловой) <AlertCircle className="w-3 h-3" /></div>
                <div className="text-2xl font-black text-amber-600">8 <span className="text-xs font-medium">задач в работе (⚠️ Перегруз)</span></div>
             </div>
          </div>

          <div className="bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 px-4 py-2 rounded-xl flex items-center gap-3">
             <div className="text-2xl">👨‍🔧</div>
             <div>
                <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400">Ержан (Завхоз)</div>
                <div className="text-2xl font-black text-emerald-600">2 <span className="text-xs font-medium">задачи (В пределах нормы)</span></div>
             </div>
          </div>
        </div>
      </div>

    </div>
  )
}
