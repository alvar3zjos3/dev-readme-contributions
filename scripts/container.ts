import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { setTimeout as delay } from "node:timers/promises"

const docker = (...args: string[]) => execFileSync("docker", args, { encoding: "utf8" }).trim()
const tag = "contribuciones:pr"
if (process.argv[2] !== "--solo-probar")
  execFileSync("docker", ["build", "-t", tag, "."], { stdio: "inherit" })
const id = docker(
  "run",
  "-d",
  "--read-only",
  "--cap-drop=ALL",
  "--security-opt=no-new-privileges",
  "-e",
  "TOKEN=sin-acceso",
  "-e",
  "WHITELIST=ana",
  "-e",
  "PORT=3400",
  "--health-interval=2s",
  tag,
)
try {
  assert.equal(docker("inspect", "-f", "{{.Config.User}}", id), "node")
  for (let n = 0; n < 25; n++) {
    if (docker("inspect", "-f", "{{.State.Health.Status}}", id) === "healthy") break
    await delay(1000)
  }
  assert.equal(docker("inspect", "-f", "{{.State.Health.Status}}", id), "healthy")
  docker(
    "exec",
    id,
    "node",
    "-e",
    `Promise.all(['/','/app.js','/?user=eva'].map(async(path,i)=>{const r=await fetch('http://127.0.0.1:3400'+path);if(r.status!==[200,200,403][i])process.exitCode=1}))`,
  )
  docker("stop", id)
  assert.equal(docker("inspect", "-f", "{{.State.ExitCode}}", id), "0")
  console.log("Contenedor sin privilegios, salud, puerto, permisos y cierre verificados.")
} finally {
  docker("rm", "-f", id)
}
