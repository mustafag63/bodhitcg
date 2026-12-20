import type { Status } from "./catalog";

/** Shared by the server and the search box. Types only, so it adds nothing to the page. */
export type Suggestions = {
  products: {
    href: string; name: string; details: string; grade: string | null; condition: string | null;
    status: Status; label: string; image: string | null;
  }[];
  categories: { href: string; name: string; isSet: boolean }[];
};
