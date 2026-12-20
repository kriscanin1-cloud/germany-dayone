import { useEffect, useRef } from 'react'
import { track } from './analytics'
import { fold } from './text'
import { hitsBucket } from './search'

/**
 * One `search_used` event per search, sent when the person stops typing for a moment.
 * Only where they searched and how many results there were: the text never leaves the device.
 */
export function useSearchTrack(scope: 'app' | 'plan' | 'discover', query: string, count: number) {
  const last = useRef('')
  useEffect(() => {
    const q = fold(query).trim()
    if (q.length < 2 || q === last.current) return
    const id = setTimeout(() => {
      last.current = q
      void track('search_used', { scope, hits: hitsBucket(count) })
    }, 1200)
    return () => clearTimeout(id)
  }, [scope, query, count])
}
