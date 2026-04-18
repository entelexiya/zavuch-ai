"use client"
import React, { createContext, useContext, useState, useEffect } from "react"
import ru from "./dictionaries/ru.json"
import kz from "./dictionaries/kz.json"

const dictionaries = { ru, kz }

type Locale = "ru" | "kz"

interface I18nContextProps {
  locale: Locale
  setLocale: (loc: Locale) => void
  t: (key: string) => string
}

const I18nContext = createContext<I18nContextProps | undefined>(undefined)

export const I18nProvider = ({ children }: { children: React.ReactNode }) => {
  const [locale, setLocaleState] = useState<Locale>("ru")

  useEffect(() => {
    const saved = localStorage.getItem("locale") as Locale
    if (saved && (saved === "ru" || saved === "kz")) {
      setLocaleState(saved)
      document.documentElement.lang = saved
    }
  }, [])

  const setLocale = (newLocale: Locale) => {
    localStorage.setItem("locale", newLocale)
    setLocaleState(newLocale)
    document.documentElement.lang = newLocale
  }

  const t = (key: keyof typeof ru | string) => {
    const dict = dictionaries[locale] as Record<string, string>
    return dict[key as string] || key
  }

  return (
    <I18nContext.Provider value={{ locale, setLocale, t }}>
      {children}
    </I18nContext.Provider>
  )
}

export const useI18n = () => {
  const context = useContext(I18nContext)
  if (!context) throw new Error("useI18n must be used within an I18nProvider")
  return context
}
