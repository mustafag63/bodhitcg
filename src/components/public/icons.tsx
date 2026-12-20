type Name = "menu" | "search" | "close" | "chevron" | "filter" | "left" | "right" | "lock";

const PATHS: Record<Name, string> = {
  menu: "M3 6h18M3 12h18M3 18h18",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM16 16l5 5",
  close: "M5 5l14 14M19 5 5 19",
  chevron: "m6 9 6 6 6-6",
  filter: "M3 6h18M7 12h10M10 18h4",
  left: "m15 5-7 7 7 7",
  right: "m9 5 7 7-7 7",
  lock: "M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4",
};

export function Icon({ name, className = "size-6" }: { name: Name; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" className={className} aria-hidden>
      <path d={PATHS[name]} />
    </svg>
  );
}
