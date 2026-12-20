"use client";

import { useLocale } from "next-intl";
import { useEffect, useState, useSyncExternalStore } from "react";
import { EDITOR_HINT } from "@/lib/auth/editor-hint";
import { LOGGED_OUT, LogoutButton } from "../logout-button";
import { Icon } from "./icons";

const isEditor = () => document.cookie.split("; ").includes(`${EDITOR_HINT}=1`);
const never = () => () => {};

/** Decided in the browser. The pages from the server are the same for everyone, so they can be cached. */
const useEditor = () => useSyncExternalStore(never, isEditor, () => false);

// The admin is in English, and so are the buttons that lead to it.
export function EditLink({ href, label, className = "" }: { href: string; label: string; className?: string }) {
  if (!useEditor()) return null;
  return (
    <a
      href={href}
      lang="en"
      className={`inline-flex min-h-9 items-center rounded-md border border-ink bg-snow px-3 text-sm font-bold text-ink hover:bg-accent hover:text-on-accent ${className}`}
    >
      {label}
    </a>
  );
}

/** Only for someone who is not logged in. The owner has the bar at the top instead. */
export function SignInLink({ label }: { label: string }) {
  if (useEditor()) return null;
  return (
    <a href="/admin/login" rel="nofollow" className="inline-flex min-h-8 items-center gap-1.5 underline-offset-4 hover:text-snow hover:underline">
      <Icon name="lock" className="size-3.5" />
      {label}
    </a>
  );
}

// The bar sits in the layout, which does not know what is on the page. So the product page tells it.
let product: string | null = null;
const listeners = new Set<() => void>();
const setProduct = (id: string | null) => {
  product = id;
  listeners.forEach((notify) => notify());
};
const onProductChange = (notify: () => void) => {
  listeners.add(notify);
  return () => listeners.delete(notify);
};

/** Place on a product page to get "Edit this product" in the bar. */
export function BarProduct({ id }: { id: string }) {
  useEffect(() => {
    setProduct(id);
    return () => setProduct(null);
  }, [id]);
  return null;
}

/** Stays at the top while scrolling. It takes up its own space, and the header sticks below it (see globals.css). */
export function AdminBar() {
  const locale = useLocale();
  const productId = useSyncExternalStore(onProductChange, () => product, () => null);
  if (!useEditor()) return null;

  const item = "inline-flex h-11 items-center whitespace-nowrap px-2 hover:text-accent-on-ink sm:px-3";
  // With one more button there is no room for every word on a phone. Screen readers still get all of it.
  const extra = productId ? "max-sm:sr-only" : "max-[24rem]:sr-only";

  return (
    <aside lang="en" aria-label="Admin" data-admin-bar className="sticky top-0 z-50 h-11 border-b-2 border-accent bg-ink text-[0.8125rem] font-semibold text-snow sm:text-sm">
      <div className="mx-auto flex max-w-7xl items-center px-1 sm:px-4">
        <span className="mr-auto inline-flex items-center gap-1.5 whitespace-nowrap px-2 text-accent-on-ink">
          <span aria-hidden className="size-2 rounded-full bg-accent-on-ink" />
          <span className={productId ? "max-[24rem]:sr-only" : ""}>Admin mode</span>
        </span>
        <a href="/admin" className={item}>Admin panel</a>
        {productId && (
          <a href={`/admin/products/${productId}`} className={item}>
            <span>Edit <span className="max-sm:sr-only">this product</span></span>
          </a>
        )}
        <a href="/admin/products/new" className={item}>
          <span>+ Add <span className={extra}>product</span></span>
        </a>
        <LogoutButton home={`/${locale}`} className={item}>Log out</LogoutButton>
      </div>
    </aside>
  );
}

/** Says once that logging out worked. */
export function LoggedOutToast({ message }: { message: string }) {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    let hide: ReturnType<typeof setTimeout>;
    const show = setTimeout(() => {
      if (!sessionStorage.getItem(LOGGED_OUT)) return;
      sessionStorage.removeItem(LOGGED_OUT);
      setShown(true);
      hide = setTimeout(() => setShown(false), 5000);
    });
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
    };
  }, []);

  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-6 z-50 flex justify-center">
      {shown && <p className="rounded-lg bg-snow px-5 py-3 font-bold text-ink shadow-lg">{message}</p>}
    </div>
  );
}
