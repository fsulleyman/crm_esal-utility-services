import fs from 'fs'
import path from 'path'

const dataDir = path.join(process.cwd(), 'server', 'data')
const storePath = path.join(dataDir, 'runtime-store.json')

const defaultStore = {
  ticketMeta: {},
  outageGroups: {},
  nextGroupSequence: 1,
  uploads: [],
}

function ensureStore() {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true })
  }

  if (!fs.existsSync(storePath)) {
    fs.writeFileSync(storePath, JSON.stringify(defaultStore, null, 2))
  }
}

export function readRuntimeStore() {
  ensureStore()

  try {
    const raw = fs.readFileSync(storePath, 'utf8')
    const parsed = JSON.parse(raw)
    return {
      ...defaultStore,
      ...parsed,
      ticketMeta: parsed.ticketMeta ?? {},
      outageGroups: parsed.outageGroups ?? {},
      nextGroupSequence: parsed.nextGroupSequence ?? 1,
      uploads: parsed.uploads ?? [],
    }
  } catch {
    return structuredClone(defaultStore)
  }
}

export function writeRuntimeStore(store) {
  ensureStore()
  fs.writeFileSync(storePath, JSON.stringify(store, null, 2))
}

export function updateRuntimeStore(mutator) {
  const store = readRuntimeStore()
  const nextStore = mutator(structuredClone(store)) ?? store
  writeRuntimeStore(nextStore)
  return nextStore
}
