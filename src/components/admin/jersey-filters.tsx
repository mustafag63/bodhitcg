"use client";

import { Search } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";

export function JerseyFilters({ clubs }: { clubs: { slug: string; name: string }[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const [text, setText] = useState(params.get("q") ?? "");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  function apply(key: string, value: string) {
    const next = new URLSearchParams(window.location.search);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete("page");
    router.replace(`/admin/jerseys?${next}`, { scroll: false });
  }

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_auto_auto]">
      <div className="relative col-span-2 sm:col-span-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input
          type="search"
          aria-label="Search jerseys"
          placeholder="Search club, season or player"
          className="pl-9"
          value={text}
          onChange={(event) => {
            const { value } = event.target;
            setText(value);
            clearTimeout(timer.current);
            timer.current = setTimeout(() => apply("q", value), 300);
          }}
        />
      </div>
      <NativeSelect aria-label="Status" value={params.get("status") ?? ""} onChange={(e) => apply("status", e.target.value)}>
        <NativeSelectOption value="">All statuses</NativeSelectOption>
        <NativeSelectOption value="available">Available</NativeSelectOption>
        <NativeSelectOption value="reserved">Reserved</NativeSelectOption>
        <NativeSelectOption value="sold">Sold</NativeSelectOption>
      </NativeSelect>
      <NativeSelect aria-label="Club" value={params.get("club") ?? ""} onChange={(e) => apply("club", e.target.value)}>
        <NativeSelectOption value="">All clubs</NativeSelectOption>
        {clubs.map((club) => (
          <NativeSelectOption key={club.slug} value={club.slug}>{club.name}</NativeSelectOption>
        ))}
      </NativeSelect>
    </div>
  );
}
