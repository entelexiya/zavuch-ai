import Link from "next/link"
import { Home, Calendar, CheckSquare, Utensils } from "lucide-react"

const navigation = [
  { name: "Главная", href: "/", icon: Home },
  { name: "Расписание", href: "/schedule", icon: Calendar },
  { name: "Задачи", href: "/tasks", icon: CheckSquare },
  { name: "Столовая", href: "/canteen", icon: Utensils },
]

export function Sidebar() {
  return (
    <div className="flex w-64 flex-col border-r bg-muted/40 h-full min-h-screen">
      <div className="flex h-14 items-center border-b px-4 lg:h-[60px] lg:px-6">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <span className="text-lg">Zavuch.AI</span>
        </Link>
      </div>
      <div className="flex-1 overflow-auto py-2">
        <nav className="grid items-start px-2 text-sm font-medium lg:px-4 space-y-1">
          {navigation.map((item) => {
            const Icon = item.icon
            return (
              <Link
                key={item.name}
                href={item.href}
                className="flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary hover:bg-muted"
              >
                <Icon className="h-4 w-4" />
                {item.name}
              </Link>
            )
          })}
        </nav>
      </div>
    </div>
  )
}
