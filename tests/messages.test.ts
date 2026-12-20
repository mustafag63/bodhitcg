import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import nl from "../messages/nl.json";

function flatten(value: unknown, path = ""): Record<string, string> {
  if (typeof value === "string") return { [path]: value };
  return Object.assign(
    {},
    ...Object.entries(value as object).map(([key, child]) =>
      flatten(child, path ? `${path}.${key}` : key),
    ),
  );
}

describe("translations", () => {
  it("has the same keys in Dutch and English", () => {
    expect(Object.keys(flatten(nl)).sort()).toEqual(Object.keys(flatten(en)).sort());
  });

  it("has no empty strings", () => {
    for (const messages of [nl, en])
      for (const [key, text] of Object.entries(flatten(messages)))
        expect(text.trim(), key).not.toBe("");
  });
});
