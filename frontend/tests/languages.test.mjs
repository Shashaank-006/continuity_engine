import test from "node:test";
import assert from "node:assert/strict";

import {
  DEFAULT_LANGUAGE,
  SUPPORTED_LANGUAGES,
  formatLanguageOption,
} from "../src/utils/languages.js";

test("supports the initial 6 languages with English default", () => {
  assert.equal(DEFAULT_LANGUAGE, "English");
  const values = SUPPORTED_LANGUAGES.map((l) => l.value);
  assert.deepEqual(values, [
    "English",
    "Tamil",
    "Hindi",
    "Telugu",
    "Malayalam",
    "Kannada",
  ]);
});

test("formats language labels cleanly for display", () => {
  assert.equal(
    formatLanguageOption({ value: "English", label: "English", nativeLabel: "English" }),
    "English"
  );
  assert.equal(
    formatLanguageOption({ value: "Tamil", label: "Tamil", nativeLabel: "தமிழ்" }),
    "Tamil (தமிழ்)"
  );
});
