// A figure we don't publish, in the middle of running text (a contract clause, an FAQ answer). Put
// GATED where the figure would go: GatedText renders it as VerifyFirmLink, and the shared renderers
// (ProseBlocks, FaqList, FeatureTiles, LegalPage) pass their strings through GatedText. Anything that
// uses the text elsewhere (the search index) strips it with withoutGated.
export const GATED = "[[gated]]";

/** The text around each gated figure, in order. */
export const gatedParts = (text: string) => text.split(GATED);

/** For plain-text uses: drops the marker and tidies the spacing it leaves. */
export const withoutGated = (text: string) =>
  text.replaceAll(GATED, "").replace(/\s+([,.;:)])/g, "$1").replace(/\s{2,}/g, " ").trim();
