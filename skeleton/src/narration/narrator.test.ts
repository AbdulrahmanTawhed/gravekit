import { describe, test, expect } from "vitest";
import fc from "fast-check";
import {
  NARRATION_KEYS,
  NarrationPackError,
  parseNarrationPack,
  pickLine,
  printNarrationPack,
  validateNarrationPack,
  type NarrationKey,
  type NarrationLocale,
  type NarrationPack,
} from "./narrator";
import { LOCALES, type Locale } from "../i18n/locale";
import samplePack from "../sample/samplePack.json";

const NUM_RUNS = 100;

const arbLine = fc.string({ minLength: 1 }).filter((s) => s.trim().length > 0);
const arbList = fc.array(arbLine, { minLength: 1, maxLength: 6 });
const arbLocale: fc.Arbitrary<NarrationLocale> = fc.record({
  calm: arbList,
  uneasy: arbList,
  restless: arbList,
  angry: arbList,
  wrathful: arbList,
  empty: arbList,
  error: arbList,
});
const arbPack: fc.Arbitrary<NarrationPack> = fc.record({
  locales: fc.record({ en: arbLocale, ar: arbLocale }),
});
const arbKey = fc.constantFrom<NarrationKey>(...NARRATION_KEYS);
const arbLang = fc.constantFrom<Locale>(...LOCALES);
const arbSeed = fc.integer({ min: -1_000_000, max: 1_000_000 });

describe("Narrator", () => {
  // Feature: hauntkit-skeleton, Property 5: validation succeeds only for well-formed packs and failures name the locale and list.
  test("Property 5: narration pack validation is precise", () => {
    fc.assert(
      fc.property(
        arbPack,
        arbLang,
        arbKey,
        fc.constantFrom("remove", "empty", "blank"),
        (pack, locale, key, how) => {
          expect(validateNarrationPack(pack)).toEqual(pack);

          const broken = structuredClone(pack) as NarrationPack;
          const target = broken.locales[locale] as unknown as Record<string, unknown>;
          if (how === "remove") delete target[key];
          else if (how === "empty") target[key] = [];
          else target[key] = ["", "   "];

          try {
            validateNarrationPack(broken);
            expect.unreachable("validation should have failed");
          } catch (error) {
            expect(error).toBeInstanceOf(NarrationPackError);
            const err = error as NarrationPackError;
            expect(err.locale).toBe(locale);
            expect(err.list).toBe(key);
            expect(err.message).toContain(locale);
            expect(err.message).toContain(key);
          }
        },
      ),
      { numRuns: NUM_RUNS },
    );
  });

  // Feature: hauntkit-skeleton, Property 6: pickLine returns a member of the requested list.
  test("Property 6: picked lines belong to the requested list", () => {
    fc.assert(
      fc.property(arbPack, arbLang, arbKey, arbSeed, (pack, locale, key, seed) => {
        expect(pack.locales[locale][key]).toContain(pickLine(pack, locale, key, seed));
      }),
      { numRuns: NUM_RUNS },
    );
  });

  // Feature: hauntkit-skeleton, Property 7: pickLine is deterministic.
  test("Property 7: line selection is deterministic", () => {
    fc.assert(
      fc.property(arbPack, arbLang, arbKey, arbSeed, (pack, locale, key, seed) => {
        expect(pickLine(pack, locale, key, seed)).toBe(pickLine(pack, locale, key, seed));
      }),
      { numRuns: NUM_RUNS },
    );
  });

  // Feature: hauntkit-skeleton, Property 8: parse(print(pack)) deep-equals pack.
  test("Property 8: print/parse round trip", () => {
    fc.assert(
      fc.property(arbPack, (pack) => {
        expect(parseNarrationPack(printNarrationPack(pack))).toEqual(pack);
      }),
      { numRuns: NUM_RUNS },
    );
  });

  test("the sample pack is valid", () => {
    expect(() => validateNarrationPack(samplePack)).not.toThrow();
  });
});
