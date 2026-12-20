import { type ChildProcess, execFileSync, spawn } from "node:child_process"
import { once } from "node:events"
import { watch } from "node:fs"

let child: ChildProcess | undefined
let timer: NodeJS.Timeout
let building = false
let dirty = false
async function rebuild() {
  if (building) {
    dirty = true
    return
  }
  building = true
  try {
    if (child && child.exitCode === null && !child.killed) {
      const ended = once(child, "exit")
      child.kill("SIGTERM")
      await ended
    }
    const npm = process.env.npm_execpath
    if (!npm) throw new Error("Arranca con npm run dev.")
    execFileSync(process.execPath, [npm, "run", "build"], { stdio: "inherit" })
    child = spawn(process.execPath, ["--env-file-if-exists=.env", "scripts/serve.ts"], { stdio: "inherit" })
  } catch {
    console.error("Falló la compilación. Se volverá a intentar al guardar.")
  } finally {
    building = false
    if (dirty) {
      dirty = false
      void rebuild()
    }
  }
}
for (const dir of ["src", "client", "public", "scripts"]) {
  watch(dir, { recursive: true }, () => {
    clearTimeout(timer)
    timer = setTimeout(() => void rebuild(), 250)
  })
}
for (const signal of ["SIGINT", "SIGTERM"] as const)
  process.once(signal, () => {
    child?.kill(signal)
    process.exit(0)
  })
void rebuild()
