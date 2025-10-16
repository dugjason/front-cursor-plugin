import { useEffect, useState } from 'react'

const STORAGE_KEY = 'cursor_section_order'

export type SectionKey = 'conversation' | 'agentForm' | 'agentStatus'

const DEFAULT_ORDER: SectionKey[] = ['conversation', 'agentForm', 'agentStatus']

export function useSectionOrder() {
  const [sections, setSections] = useState<SectionKey[]>(() => {
    if (typeof window === 'undefined') {
      return DEFAULT_ORDER
    }
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as SectionKey[]
        if (Array.isArray(parsed) && parsed.length) {
          return parsed.filter((section): section is SectionKey => DEFAULT_ORDER.includes(section))
        }
      } catch (error) {
        console.warn('Failed to parse section order', error)
      }
    }
    return DEFAULT_ORDER
  })

  useEffect(() => {
    if (typeof window === 'undefined') {
      return
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sections))
  }, [sections])

  return {
    sections,
    setSections,
  }
}


