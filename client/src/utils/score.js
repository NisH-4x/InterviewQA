/**
 * The 10-point scale, in one place.
 *
 * Scores appear on the report, in the history index and on the profile, and
 * each of those used to decide its own colours — so an 8 could be the brand
 * colour in one view and plain ink in another, and the scale silently stopped
 * meaning anything. One band table, imported everywhere.
 *
 * Each band carries two tones: `text` passes contrast on white at small sizes,
 * `fill` is the brighter value for bars and dots where contrast rules do not
 * apply. None of them is the brand violet — a high score and a button must not
 * be the same colour.
 */

/**
 * Recharts takes concrete colour values, so the tokens in index.css can't reach
 * it. These mirror that file — if a colour changes there, change it here too.
 */
export const CHART = {
    good: "#00a63e",
    warn: "#fe9a00",
    danger: "#fb2c36",
    accent: "#9810fa",
    gradTo: "#f6339a",
    line: "#e5e7eb",
    lineStrong: "#d1d5dc",
    faint: "#6a7282",
    muted: "#4a5565",
    surface: "#ffffff",
    ink: "#101828",
}

const BANDS = [
    { min: 8, text: "text-good", soft: "bg-good-soft", bar: "bg-good-fill", hex: CHART.good, label: "Strong" },
    { min: 5, text: "text-warn", soft: "bg-warn-soft", bar: "bg-warn-fill", hex: CHART.warn, label: "Fair" },
    { min: 0, text: "text-danger", soft: "bg-danger-soft", bar: "bg-danger-fill", hex: CHART.danger, label: "Weak" },
]

/** Returns the band a 0-10 score falls into. */
export const toneFor = (value) =>
    BANDS.find((band) => (value ?? 0) >= band.min) ?? BANDS[BANDS.length - 1]
