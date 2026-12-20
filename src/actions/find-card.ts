"use server";

import { cacheLife } from "next/cache";
import { z } from "zod";
import type { ActionResult } from "@/lib/action-result";
import { adminAction, UserError } from "@/lib/admin-action";
import {
  certainVariants, eraSlug, LOOKUP_LANGUAGES, type LookupCard, type LookupLanguage, type LookupResult, matchesWords,
  parseCardQuery, printedNumber, raritySlug, sameNumber,
} from "@/lib/card-lookup";

const MAX_RESULTS = 40;
const languageInput = z.enum(Object.keys(LOOKUP_LANGUAGES) as [LookupLanguage, ...LookupLanguage[]]);

const briefCards = z.array(z.object({ id: z.string(), localId: z.coerce.string(), name: z.string() }));
const briefSets = z.array(z.object({ id: z.string(), name: z.string(), cardCount: z.object({ official: z.number() }) }));
const fullCard = z.object({
  localId: z.coerce.string(),
  name: z.string(),
  rarity: z.string().nullish(),
  set: z.object({ id: z.string(), name: z.string(), cardCount: z.object({ official: z.number() }) }),
  variants: z.object({ holo: z.boolean(), normal: z.boolean(), reverse: z.boolean() }).partial().nullish(),
});

/** Only the typed words leave the server, nothing about the shop or the owner. */
async function ask<T>(path: string, schema: z.ZodType<T>): Promise<T> {
  const response = await fetch(`https://api.tcgdex.net/v2/${path}`, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error(`TCGdex answered ${response.status} for ${path}`);
  return schema.parse(await response.json());
}

async function loadSets(language: LookupLanguage) {
  "use cache";
  cacheLife("days");
  const [sets, pocket] = await Promise.all([
    ask(`${language}/sets`, briefSets),
    // Cards that only exist in the phone game.
    ask("en/series/tcgp", z.object({ sets: z.array(z.object({ id: z.string() })) })),
  ]);
  const digital = new Set(pocket.sets.map((s) => s.id));
  return sets.filter((s) => !digital.has(s.id)).map((s) => ({ id: s.id, name: s.name, official: s.cardCount.official }));
}

const UNAVAILABLE = "The card database does not answer right now. Fill in the card yourself, or try again later.";

export async function findCards(query: string, language: LookupLanguage): Promise<ActionResult<{ cards: LookupResult[] }>> {
  return adminAction(
    async () => {
      const lang = languageInput.parse(language);
      const { words, number, total } = parseCardQuery(z.string().max(100).parse(query));
      const longest = words.toSorted((a, b) => b.length - a.length)[0];
      if (!longest && !number) throw new UserError("Type the name of the card, its number, or both.");

      const search = (text: string) => ask(`${lang}/cards?${new URLSearchParams({ name: text })}`, briefCards);
      try {
        const sets = new Map((await loadSets(lang)).map((s) => [s.id, s]));
        let found: z.infer<typeof briefCards>;
        if (longest) {
          found = await search(longest);
          // The database is strict about accents, so "flabebe" is found through "fla".
          if (!found.length && longest.length > 3) found = await search(longest.slice(0, 3));
        } else {
          const digits = number!.replace(/^([a-z]*)0+(?=\d)/i, "$1");
          const spellings = [digits, digits.padStart(2, "0"), digits.padStart(3, "0"), number!.toUpperCase()];
          found = await ask(`${lang}/cards?${new URLSearchParams({ localId: `eq:${[...new Set(spellings)].join("|")}` })}`, briefCards);
        }

        const cards = found.flatMap((card) => {
          const set = sets.get(card.id.slice(0, -card.localId.length - 1));
          if (!set || !matchesWords(card.name, words)) return [];
          if (number && !sameNumber(card.localId, number)) return [];
          if (total && !sameNumber(String(set.official), total.replace(/^\D+/, ""))) return [];
          return [{ id: card.id, name: card.name, number: printedNumber(card.localId, set), set: set.name }];
        });
        return { cards: cards.slice(0, MAX_RESULTS) };
      } catch (error) {
        console.error(error);
        throw new UserError(UNAVAILABLE);
      }
    },
    { refresh: false },
  );
}

export async function cardDetails(id: string, language: LookupLanguage): Promise<ActionResult<{ card: LookupCard }>> {
  return adminAction(
    async () => {
      const lang = languageInput.parse(language);
      const cardId = z.string().regex(/^[\w.-]{1,60}$/).parse(id);
      try {
        const card = await ask(`${lang}/cards/${cardId}`, fullCard);
        const { serie } = await ask(
          `${lang}/sets/${encodeURIComponent(card.set.id)}`,
          z.object({ serie: z.object({ id: z.string(), name: z.string() }) }),
        );
        // Rarity names are translated, so they are always read in English when the card exists there.
        const english =
          lang === "en" ? card : await ask(`en/cards/${cardId}`, fullCard).catch(() => null);
        const rarity = (english ?? card).rarity ?? "";
        const versions = card.variants ?? {};
        return {
          card: {
            name: card.name,
            number: printedNumber(card.localId, { name: card.set.name, official: card.set.cardCount.official }),
            set: card.set.name,
            era: serie.name,
            eraSlug: eraSlug(serie.id.toLowerCase()),
            rarity: rarity === "None" ? "" : rarity,
            raritySlug: raritySlug(rarity, versions),
            variants: certainVariants(versions),
          },
        };
      } catch (error) {
        console.error(error);
        throw new UserError(UNAVAILABLE);
      }
    },
    { refresh: false },
  );
}
