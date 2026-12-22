import { z } from "zod";

/**
 * Asset record returned by Kit Digital API (`GET /api/v1/assets`).
 */
export const AssetSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  pictureUrl: z.string().nullable().optional(),
  pictureFileId: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  owner: z.string().nullable().optional(),
  isActive: z.boolean().optional().default(true),
  hasBattery: z.boolean().optional(),
});

export const AssetsResponseSchema = z.object({
  success: z.boolean(),
  data: z.object({
    items: z.array(AssetSchema),
  }),
  message: z.string().optional(),
});

export type Asset = z.infer<typeof AssetSchema>;

const NON_BATTERY_KEYWORDS = [
  "tas",
  "bag",
  "tripod",
  "monopod",
  "strap",
  "case",
  "pouch",
  "kabel",
  "cable",
  "stand",
  "mount",
];

/**
 * Determines whether an asset requires a battery check or a physical-only check.
 * Uses explicit `asset.hasBattery` when provided, otherwise infers from name/description.
 */
export function assetHasBattery(asset: Asset): boolean {
  if (typeof asset.hasBattery === "boolean") {
    return asset.hasBattery;
  }
  const haystack = `${asset.name} ${asset.description ?? ""}`.toLowerCase();
  return !NON_BATTERY_KEYWORDS.some((kw) => haystack.includes(kw));
}
