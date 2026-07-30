let counter = 0

export function generateId(): string {
  counter++
  return `${Date.now().toString(36)}_${counter.toString(36)}_${Math.random().toString(36).slice(2, 7)}`
}

export function generateSeed(): number {
  return Math.floor(Math.random() * 2 ** 31)
}
