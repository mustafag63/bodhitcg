import { expect, it } from "vitest";
import { contactInput, normalizeInstagram, normalizePhone } from "@/lib/admin-input";

it("accepts phone numbers the way people write them", () => {
  for (const number of ["06 12 34 56 78", "+31 6 12345678", "0031612345678", "31-612345678"])
    expect(normalizePhone(number), number).toBe("31612345678");
  expect(normalizePhone("+32 470 12 34 56")).toBe("32470123456");
  expect(normalizePhone("")).toBe("");
});

it("accepts an Instagram name, @name or link", () => {
  for (const name of ["bodhitcg", "@bodhitcg", "https://www.instagram.com/bodhitcg/?hl=nl", "instagram.com/bodhitcg"])
    expect(normalizeInstagram(name), name).toBe("bodhitcg");
});

it("refuses details that would give a broken button", () => {
  const base = { whatsapp: "", instagram: "", email: "", messageNl: "Hoi", messageEn: "" };
  expect(contactInput.safeParse(base).success).toBe(true);
  expect(contactInput.safeParse({ ...base, whatsapp: "call me" }).success).toBe(false);
  expect(contactInput.safeParse({ ...base, whatsapp: "0612" }).success).toBe(false);
  expect(contactInput.safeParse({ ...base, instagram: "my name" }).success).toBe(false);
  expect(contactInput.safeParse({ ...base, email: "x" }).success).toBe(false);
});
