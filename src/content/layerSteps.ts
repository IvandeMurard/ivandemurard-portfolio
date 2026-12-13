/**
 * Anchor ids of the reliability pyramid's layers in the evaluation note ("Base" → "pyramid-base", "Layer 3" →
 * "pyramid-layer-3"). The figure, the dock's starters and their tests all read them from here.
 */
export const layerStepId = (level: string): string =>
  `pyramid-${level.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
