export const DEFAULT_LANGUAGE = "English";

export const SUPPORTED_LANGUAGES = [
  { value: "English", label: "English", nativeLabel: "English" },
  { value: "Tamil", label: "Tamil", nativeLabel: "தமிழ்" },
  { value: "Hindi", label: "Hindi", nativeLabel: "हिन्दी" },
  { value: "Telugu", label: "Telugu", nativeLabel: "తెలుగు" },
  { value: "Malayalam", label: "Malayalam", nativeLabel: "മലയാളം" },
  { value: "Kannada", label: "Kannada", nativeLabel: "ಕನ್ನಡ" },
];

export function formatLanguageOption(lang) {
  if (!lang) return "";
  if (lang.nativeLabel && lang.nativeLabel !== lang.label) {
    return `${lang.label} (${lang.nativeLabel})`;
  }
  return lang.label;
}
