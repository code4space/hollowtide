const SHORTEST = 12
export const OFFICE_PASSWORD_HINT = 'At least 12 characters. Four or five words in a row do well.'
export function officePasswordProblems(password: string, again: string): Record<string, string> {
  if (password.length < SHORTEST) return { password: `Use at least ${SHORTEST} characters` }
  return password === again ? {} : { again: 'The two passwords are not the same' }
}
