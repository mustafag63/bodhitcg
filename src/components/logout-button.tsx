"use client";

import { useState } from "react";
import { logout } from "@/actions/auth";

/** Read once by the homepage, which then says that logging out worked. */
export const LOGGED_OUT = "logged-out";

/** Used by the admin and by the bar on the public site. */
export function LogoutButton({ home = "/nl", className, children }: { home?: string; className?: string; children: React.ReactNode }) {
  const [busy, setBusy] = useState(false);

  return (
    <button
      type="button"
      // Lets a form with unsaved changes ask first.
      data-leaves-page
      disabled={busy}
      className={className}
      onClick={async () => {
        setBusy(true);
        try {
          await logout();
          sessionStorage.setItem(LOGGED_OUT, "1");
          // A full load, so nothing from the admin stays behind on the screen.
          window.location.assign(home);
        } catch {
          // No connection: still logged in, so leave the button there to try again.
          setBusy(false);
        }
      }}
    >
      {children}
    </button>
  );
}
