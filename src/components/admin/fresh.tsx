"use client";

import { Fragment, useLayoutEffect, useState } from "react";

/**
 * Next.js keeps visited pages alive in the background. Without this, "Add product" would
 * reopen with the previous product filled in, and an old edit form could save over newer data.
 * The content starts again after leaving the page, and whenever "version" changes.
 */
export function Fresh({ version = "", children }: { version?: string; children: React.ReactNode }) {
  const [visit, setVisit] = useState(0);
  // The cleanup runs when the page is hidden, not only when it is removed.
  useLayoutEffect(() => () => setVisit((n) => n + 1), []);
  return <Fragment key={`${visit}-${version}`}>{children}</Fragment>;
}
