"use client"
import { Construction } from "lucide-react"

export default function CanteenPage() {
  return (
    <div className="flex flex-col items-center justify-center h-[80vh] w-full text-center">
      <div className="p-6 rounded-full bg-orange-100 mb-6">
        <Construction className="w-16 h-16 text-orange-600" />
      </div>
      <h1 className="text-3xl font-bold mb-4">Модуль "Столовая"</h1>
      <p className="text-lg text-muted-foreground max-w-md">Аналитика по столовой доступна на Главном Дашборде. Детальная статистика в разработке.</p>
    </div>
  )
}
