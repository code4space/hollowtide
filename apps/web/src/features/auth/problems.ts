const SHORTEST = 8

// What can be told before the server is asked
export function passwordProblems(password: string, again: string): Record<string, string> {
  if (password.length < SHORTEST) return { password: `Use at least ${SHORTEST} characters` }
  return password === again ? {} : { again: 'The two passwords are not the same' }
}
export const PASSWORD_HINT = 'At least 8 characters. A few words in a row are easy to keep and hard to guess.'
