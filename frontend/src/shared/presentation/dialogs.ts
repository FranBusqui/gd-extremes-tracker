// Los avisos de la página, en lugar de confirm() y alert() del navegador.
// Sin React: así también se puede preguntar antes de que haya algo en pantalla (main.tsx).

function show(title: string, text: string, action: string, cancel: boolean, danger = false) {
  const dialog = document.createElement("dialog");
  dialog.ariaLabel = title;
  dialog.innerHTML = `<form method="dialog"><h2></h2><p></p><div class="actions"><button class="cancel">Cancelar</button><button value="yes" autofocus></button></div></form>`;
  // Con textContent: un nombre de nivel nunca se lee como HTML.
  dialog.querySelector("h2")!.textContent = title;
  dialog.querySelector("p")!.textContent = text;
  dialog.querySelector("[value=yes]")!.textContent = action;
  dialog.querySelector("[value=yes]")!.classList.toggle("danger", danger);
  if (!text) dialog.querySelector("p")!.remove();
  if (!cancel) dialog.querySelector(".cancel")!.remove();
  document.body.append(dialog);
  dialog.showModal();
  return new Promise<boolean>(resolve => dialog.addEventListener("close", () => {
    dialog.remove();
    resolve(dialog.returnValue === "yes"); // cerrarlo con Escape es cancelar
  }));
}

/** Pregunta antes de hacer algo. action es el texto del botón que lo confirma; danger, si borra algo. */
export const ask = (title: string, action: string, text = "", danger = false) => show(title, text, action, true, danger);

/** Avisa algo que solo hay que leer. */
export const tell = (title: string, text = "") => show(title, text, "Entendido", false);
