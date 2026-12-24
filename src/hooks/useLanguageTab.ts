import { useState } from 'react'

// The language tab open in an editor, back to the template's own language
// when another template is chosen or the tab is removed.
export function useLanguageTab(templateId: string, main: string, others: string[]) {
  const [state, setState] = useState({ templateId, language: main })
  const language =
    state.templateId === templateId && (state.language === main || others.includes(state.language)) ? state.language : main
  return [language, (next: string) => setState({ templateId, language: next })] as const
}
