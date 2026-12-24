/** Solo http(s), sin espacios: el perfil público lo muestra como enlace. */
export const isVideoUrl = (text: string) => text.length <= 500 && /^https?:\/\/\S+$/.test(text);
