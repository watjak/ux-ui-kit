export function contrast(fg: string, bg: string): number
export function cssTokens(css: string, block: RegExp): Record<string, string>
export function checkPairs(
  tokens: Record<string, string>,
  pairs: { fg: string; bg: string; kind: 'text' | 'mark' }[],
): string[]
