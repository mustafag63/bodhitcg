import type { SectionType } from "@/lib/admin-input";

/** What each homepage section is called, and which fields it has. */
export const SECTION_INFO: Record<SectionType, { name: string; help: string; fields: ("body" | "image" | "button")[] }> = {
  hero: { name: "Slides", help: "The large pictures at the top. Edit them under Slides.", fields: [] },
  new_in: { name: "New products", help: "Shows the newest products by itself.", fields: ["button"] },
  category_tiles: { name: "Category tiles", help: "Shows the categories with “Show on homepage” switched on.", fields: [] },
  featured: { name: "Featured products", help: "Shows the products you marked as featured.", fields: ["button"] },
  about: { name: "Text", help: "A title and a text, for example about you.", fields: ["body", "button"] },
  text_image: { name: "Text with picture", help: "A text next to a picture.", fields: ["body", "image", "button"] },
  contact: { name: "Contact", help: "Your WhatsApp, Instagram and email buttons.", fields: ["body"] },
};
