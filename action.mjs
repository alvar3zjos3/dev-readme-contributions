import { generate } from "./src/cli.ts"
import { Failure } from "./src/options.ts"

// Transmite solo las entradas declaradas y los datos del ejecutor necesarios para escribir el resultado.
const { INPUT_TOKEN, INPUT_PATH, INPUT_OPTIONS, GITHUB_WORKSPACE, GITHUB_OUTPUT, GITHUB_REPOSITORY_OWNER } =
  process.env
try {
  if (!GITHUB_WORKSPACE || !GITHUB_OUTPUT || !INPUT_TOKEN) throw new Error()
  await generate({
    TOKEN: INPUT_TOKEN,
    INPUT_PATH,
    INPUT_OPTIONS,
    GITHUB_WORKSPACE,
    GITHUB_OUTPUT,
    GITHUB_REPOSITORY_OWNER,
  })
} catch (error) {
  console.error(error instanceof Failure ? error.message : "No se pudo generar la tarjeta en GitHub Actions.")
  process.exitCode = 1
}
