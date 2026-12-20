/**
 * Tells the public site to show edit buttons. The browser can read it, and anyone could set it
 * by hand: it opens nothing. Every admin page and action checks the real session itself.
 */
export const EDITOR_HINT = "editor";

export const HINT_OPTIONS = {
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
  path: "/",
  maxAge: 30 * 24 * 60 * 60,
} as const;
