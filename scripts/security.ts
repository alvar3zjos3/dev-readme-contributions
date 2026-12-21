import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { createHash } from "node:crypto"
import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

// El proceso de CI verifica los binarios para su ejecutor Linux x64 antes de abrir el archivo.
const tools = [
  [
    "rhysd/actionlint",
    "1.7.12",
    "actionlint",
    "amd64",
    "8aca8db96f1b94770f1b0d72b6dddcb1ebb8123cb3712530b08cc387b349a3d8",
  ],
  [
    "gitleaks/gitleaks",
    "8.30.1",
    "gitleaks",
    "x64",
    "551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb",
  ],
]
const tmp = mkdtempSync(join(tmpdir(), "seguridad-"))
try {
  for (const [repo, version, name, arch, hash] of tools) {
    const filename = `${name}_${version}_linux_${arch}.tar.gz`
    const url = `https://github.com/${repo}/releases/download/v${version}/${filename}`
    const res = await fetch(url, { signal: AbortSignal.timeout(60000) })
    assert.ok(res.ok, `No se pudo descargar ${name}`)
    const bytes = Buffer.from(await res.arrayBuffer())
    assert.equal(createHash("sha256").update(bytes).digest("hex"), hash)
    // Solo se extrae el ejecutable fijado. El archivo comprimido verificado se pasa por la entrada estándar.
    execFileSync("tar", ["-xzf", "-", "--", name], { cwd: tmp, input: bytes })
    execFileSync(join(tmp, name), name === "actionlint" ? [] : ["dir", "--redact", "--no-banner", "."], {
      stdio: "inherit",
    })
  }
} finally {
  rmSync(tmp, { recursive: true, force: true })
}
