export function fillTemplate(template: string, values: { jersey: string; url: string }): string {
  return template.replace(/\{(jersey|url)\}/g, (_, key: "jersey" | "url") => values[key]);
}

/** WhatsApp opens with the message already typed. */
export const whatsappUrl = (number: string, message: string) =>
  number ? `https://wa.me/${number}?text=${encodeURIComponent(message)}` : null;

/** Instagram cannot receive a prepared message, so the site copies it instead. */
export const instagramUrl = (handle: string) => (handle ? `https://ig.me/m/${handle}` : null);
