"use client";

import { Search } from "lucide-react";
import { useState } from "react";
import { cardDetails, findCards } from "@/actions/find-card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { LOOKUP_LANGUAGES, type LookupCard, type LookupLanguage, type LookupResult } from "@/lib/card-lookup";
import { Field } from "./field";
import { runAction } from "./run-action";

/** Looks up a card by name or number, so the owner does not have to type everything. */
export function FindCard({ initialLanguage, onFound }: { initialLanguage: LookupLanguage; onFound: (card: LookupCard) => void }) {
  const [open, setOpen] = useState(false);
  const [language, setLanguage] = useState(initialLanguage);
  const [results, setResults] = useState<LookupResult[] | null>(null);
  const [busy, setBusy] = useState(false);

  async function search(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    event.stopPropagation();
    setBusy(true);
    const query = String(new FormData(event.currentTarget).get("find"));
    const found = await runAction(findCards(query, language), null);
    if (found) setResults(found.cards);
    setBusy(false);
  }

  async function choose(id: string) {
    setBusy(true);
    const found = await runAction(cardDetails(id, language), null);
    setBusy(false);
    if (!found) return;
    setOpen(false);
    onFound(found.card);
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="lg"
        onClick={() => {
          setLanguage(initialLanguage);
          setResults(null);
          setOpen(true);
        }}
      >
        <Search aria-hidden />
        Find card
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="grid max-h-[85dvh] grid-rows-[auto_auto_1fr] gap-4 overflow-hidden">
          <DialogHeader>
            <DialogTitle>Find card</DialogTitle>
            <DialogDescription>Fills in the name, number, set and rarity. You add your own photos and price.</DialogDescription>
          </DialogHeader>
          <form onSubmit={search} className="grid gap-4">
            <Field id="find-language" label="Language of the card" help="For a Dutch card, search the English name.">
              <NativeSelect
                id="find-language"
                value={language}
                onChange={(e) => {
                  setLanguage(e.target.value as LookupLanguage);
                  setResults(null);
                }}
              >
                {Object.entries(LOOKUP_LANGUAGES).map(([value, label]) => (
                  <NativeSelectOption key={value} value={value}>{label}</NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
            <div className="flex gap-2">
              <Input name="find" aria-label="Name or number" placeholder="Charizard ex 199/165" maxLength={100} autoFocus autoCorrect="off" enterKeyHint="search" />
              <Button type="submit" size="lg" disabled={busy}>{busy ? "Searching..." : "Search"}</Button>
            </div>
          </form>
          <div className="-mx-2 min-h-0 overflow-y-auto px-2" aria-live="polite" aria-busy={busy}>
            {results?.length === 0 && (
              <p className="text-sm text-muted-foreground">
                No card found. Try only the name or only the number, or check the language.
              </p>
            )}
            {results && results.length > 0 && (
              <ul className="divide-y">
                {results.map((card) => (
                  <li key={card.id}>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => choose(card.id)}
                      className="flex min-h-14 w-full items-center justify-between gap-3 rounded-md px-2 py-2 text-left hover:bg-muted disabled:opacity-60"
                    >
                      <span>
                        <span className="block font-medium leading-snug">{card.name}</span>
                        <span className="block text-sm text-muted-foreground">{card.set}</span>
                      </span>
                      <span className="shrink-0 tabular-nums">{card.number}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
