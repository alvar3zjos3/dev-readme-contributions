// Los enlaces guardados antes de separar el editor y la portada usaban estos fragmentos.
if (["#versiones", "#constructor", "#anual", "#panel"].includes(location.hash))
  location.replace("/generador" + location.hash)

const pick = document.querySelector<HTMLFieldSetElement>("#samples")
const form = document.querySelector<HTMLFormElement>("#try-card")
const login = document.querySelector<HTMLInputElement>("#try-user")
const link = document.querySelector<HTMLAnchorElement>(".showcase a")
const image = link?.querySelector("img")
if (pick && form && login && link && image) {
  const options = pick.querySelectorAll("button")
  const preview = (option: HTMLButtonElement) => {
    const params = new URLSearchParams(option.dataset.query)
    const forUser = (user: string) =>
      "/generador?" + new URLSearchParams({ user, ...Object.fromEntries(params) })
    link.href = forUser("alvar3zjos3")
    link.setAttribute("aria-label", "Probar el diseño " + option.textContent)
    image.alt = "Actividad de @alvar3zjos3 · " + option.textContent
    image.src = option.dataset.image ?? "/portada.svg"
    for (const button of options) button.setAttribute("aria-pressed", String(button === option))
    const error = document.getElementById("try-error")
    login.oninput = () => {
      login.setCustomValidity("")
      if (error) error.textContent = ""
    }
    form.onsubmit = (e) => {
      e.preventDefault()
      const user = login.value.trim().replace(/^@/, "")
      if (!/^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){0,38}$/i.test(user)) {
        login.setCustomValidity("Escribe tu usuario de GitHub, sin espacios ni guiones consecutivos.")
        if (error) error.textContent = login.validationMessage
        login.reportValidity()
        return
      }
      location.assign(forUser(user))
    }
  }
  for (const button of options) button.onclick = () => preview(button)
  preview(options[0])
  pick.hidden = false
  form.hidden = false
}
