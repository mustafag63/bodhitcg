import { notFound } from "next/navigation";

/** Sends unknown addresses under /nl and /en to the translated 404 page. */
export default function UnknownPage() {
  notFound();
}
