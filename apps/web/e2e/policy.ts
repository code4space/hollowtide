import { expect, type Page } from '@playwright/test'

// Answers with a check to call at the end
export function watchPolicy(page: Page) {
  const refused: string[] = []
  page.on('console', (message) => { if (/content security policy|content-security-policy/i.test(message.text())) refused.push(message.text()) })
  return () => expect(refused).toEqual([])
}
