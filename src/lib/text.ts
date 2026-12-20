// Text helpers shared by every search: the glossary, local words, Discover and the app-wide search.

/** Lower case, ß → ss, accents dropped: 'Kündigung' → 'kundigung'. */
export function fold(s: string): string {
  return s.toLowerCase().replaceAll('ß', 'ss').normalize('NFD').replace(/\p{M}/gu, '')
}

/** The way German is typed without umlauts: 'Kündigung' → 'kuendigung'. */
export function spelledOut(s: string): string {
  return fold(s.toLowerCase().replaceAll('ä', 'ae').replaceAll('ö', 'oe').replaceAll('ü', 'ue'))
}
