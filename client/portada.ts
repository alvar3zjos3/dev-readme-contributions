// Los enlaces guardados antes de separar el editor y la portada usaban estos fragmentos.
if (["#versiones", "#constructor", "#anual", "#panel"].includes(location.hash))
  location.replace("/generador" + location.hash)
