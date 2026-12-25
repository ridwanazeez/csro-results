// Assetto Corsa writes 999999999 into BestLap/TotalTime when a driver never set
// a timed lap (DNF, retired in the pits, joined late). Formatting that sentinel
// as a real duration is where "16666:39.999" came from.
export const NO_TIME = 999999999

// True only for a time we can actually render. Rejects the sentinel, 0/missing
// times, and negatives (a gap can go negative once rows are reordered by hand).
export const hasTime = (ms) => typeof ms === 'number' && ms > 0 && ms < NO_TIME

const split = (ms) => ({
  minutes: Math.floor(ms / 60000),
  // Always SS.mmm, with leading zeros
  rest: `${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}.${String(ms % 1000).padStart(3, '0')}`
})

// Lap and total times: M:SS.mmm, or SS.mmm under a minute. "-" when there is none.
export function formatTime(ms) {
  if (!hasTime(ms)) return '-'
  const { minutes, rest } = split(ms)
  return minutes ? `${minutes}:${rest}` : rest
}

// Gaps always show minutes. Exactly 0 is real (P1).
export function formatGap(ms) {
  if (ms !== 0 && !hasTime(ms)) return '-'
  const { minutes, rest } = split(ms)
  return `${minutes}:${rest}`
}

// DD-MM-YYYY, or nothing if the file has no usable date
export function formatDate(input) {
  const date = new Date(input)
  if (!input || isNaN(date)) return ''
  const two = (n) => String(n).padStart(2, '0')
  return `${two(date.getUTCDate())}-${two(date.getUTCMonth() + 1)}-${date.getUTCFullYear()}`
}
