"use client"
import { Mic } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

export function Header() {
  return (
    <header className="flex h-14 items-center gap-4 border-b bg-muted/40 px-4 lg:h-[60px] lg:px-6">
      <div className="w-full flex-1">
        {/* Placeholder for future search or breadcrumbs if needed */}
      </div>
      <div className="flex items-center gap-4">
        {/* AI Assistant Button */}
        <Button 
          variant="default" 
          onClick={() => window.dispatchEvent(new Event('focus-omnibar'))}
          className="gap-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-full"
        >
          <Mic className="h-4 w-4" />
          <span className="hidden sm:inline">AI Ассистент</span>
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
