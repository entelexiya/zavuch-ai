"use client"
import { Mic, Globe } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useI18n } from "@/lib/i18n/context"

export function Header() {
  const { locale, setLocale, t } = useI18n()

  const toggleLanguage = () => {
    setLocale(locale === "ru" ? "kz" : "ru")
  }

  return (
    <header className="flex h-14 items-center gap-4 border-b bg-muted/40 px-4 lg:h-[60px] lg:px-6">
      <div className="w-full flex-1">
        {/* Placeholder for future search or breadcrumbs if needed */}
      </div>
      <div className="flex items-center gap-4">
        
        {/* Language Toggle */}
        <Button 
          variant="outline" 
          size="sm"
          onClick={toggleLanguage}
          className="gap-1 rounded-full text-xs"
        >
          <Globe className="h-3 w-3" />
          <span className="font-semibold">{locale === "ru" ? "RU" : "KZ"}</span>
        </Button>

        {/* AI Assistant Button */}
        <Button 
          variant="default" 
          onClick={() => window.dispatchEvent(new Event('focus-omnibar'))}
          className="gap-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-full"
        >
          <Mic className="h-4 w-4" />
          <span className="hidden sm:inline">{t("header.aiAssistant")}</span>
        </Button>
        
        {/* Profile Avatar */}
        <Avatar>
          <AvatarImage src="https://github.com/shadcn.png" alt="@shadcn" />
          <AvatarFallback>ZA</AvatarFallback>
        </Avatar>
      </div>
    </header>
  )
}
