import { useCallback, useLayoutEffect, useRef } from 'react'

/** Stable event identity, latest committed behavior; undefined still means the capability is absent. */
export function useLatestCallback<Args extends unknown[], Result>(callback: (...args: Args) => Result): (...args: Args) => Result
export function useLatestCallback<Args extends unknown[], Result>(callback: ((...args: Args) => Result) | undefined): ((...args: Args) => Result) | undefined
export function useLatestCallback<Args extends unknown[], Result>(callback: ((...args: Args) => Result) | undefined): ((...args: Args) => Result) | undefined {
  const latest = useRef(callback)
  useLayoutEffect(() => { latest.current = callback })
  const stable = useCallback((...args: Args): Result => latest.current!(...args), [])
  return callback ? stable : undefined
}
