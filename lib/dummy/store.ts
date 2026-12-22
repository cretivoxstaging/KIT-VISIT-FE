import type { Asset } from "@/lib/schemas/asset";

/**
 * Dummy Kit Digital assets fallback when USE_DUMMY_MODE=true.
 */
export const DUMMY_ASSETS: Asset[] = [
  {
    id: "dummy-asset-1",
    name: "Sony A7 IV",
    pictureUrl: null,
    description: "Primary camera + 2 baterai NP-FZ100",
    owner: "Creative",
    isActive: true,
    hasBattery: true,
  },
  {
    id: "dummy-asset-2",
    name: "Rode Mic",
    pictureUrl: null,
    description: "Shotgun mic",
    owner: "Creative",
    isActive: true,
    hasBattery: true,
  },
  {
    id: "dummy-asset-3",
    name: "DJI Osmo Pocket 3",
    pictureUrl: null,
    description: "Compact gimbal camera + battery handle",
    owner: "Production",
    isActive: true,
    hasBattery: true,
  },
  {
    id: "dummy-asset-4",
    name: "Tas CC Travel Pack",
    pictureUrl: null,
    description: "Tas perlengkapan kit digital",
    owner: "General Affair",
    isActive: true,
    hasBattery: false,
  },
];
