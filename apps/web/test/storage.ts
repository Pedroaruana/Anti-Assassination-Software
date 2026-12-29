import { vi } from 'vitest'

/** localStorage em memória, para rodar os testes sem navegador. */
export const fakeWindow = (initial: Record<string, string> = {}) => {
  const data = new Map(Object.entries(initial))
  vi.stubGlobal('window', {
    localStorage: {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
      removeItem: (k: string) => void data.delete(k),
    },
  })
  return data
}
