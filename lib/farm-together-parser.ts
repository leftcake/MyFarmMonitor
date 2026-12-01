import { gunzipSync } from "node:zlib";
import { farmTogetherCatalog } from "./farm-together-catalog";

export type CropTile = {
  cropId: string;
  chunkX: number;
  chunkY: number;
  tileX: number;
  tileY: number;
  tileState?: number;
  cropState?: number;
  growthPoints?: number;
  waterLevel?: number;
  growthProgress?: number;
  remainingSeconds?: number;
};

export type ParsedFarmSave = {
  format: "farm-together-gzip-text";
  version?: number;
  coins?: number;
  bills?: number;
  medals?: number;
  farmLevel?: number;
  experienceProgress?: number;
  ticks?: number;
  nextSeasonChange?: number;
  season?: number;
  saveDate?: string;
  resourceCount: number;
  buildingCount: number;
  crops: CropTile[];
  readyCropCount: number;
  cropIds: string[];
  warnings: string[];
};

function numberAfter(text: string, pattern: RegExp) {
  const match = text.match(pattern);
  return match ? Number(match[1]) : undefined;
}

function sectionCount(text: string, section: string) {
  const match = text.match(new RegExp(`${section}:\\[([\\s\\S]*?)\\]`));
  return match ? (match[1].match(/\{/g) || []).length : 0;
}

function parseCropTiles(
  text: string,
  ticks = 0,
  nextSeasonChange = 0,
  weather = 0,
): CropTile[] {
  const crops: CropTile[] = [];
  const chunkPattern =
    /\{ChunkId:"[^"]*",Unlocked:"[^"]*",ChunkPosition:"(-?\d+),(-?\d+)",Tiles:\[([^\]]*)\]/g;
  const tilePattern = /\{tile:"(\d+),(\d+)"([^{}]*),contents:\{([^{}]*)\}\}/g;

  for (const chunk of Array.from(
    text.matchAll(chunkPattern),
  ) as RegExpMatchArray[]) {
    const chunkX = Number(chunk[1]);
    const chunkY = Number(chunk[2]);
    const tiles = chunk[3];

    for (const tile of Array.from(
      tiles.matchAll(tilePattern),
    ) as RegExpMatchArray[]) {
      const contents = tile[4];
      const cropId = contents.match(/(?:^|,)id:"(Crop[A-Za-z0-9]+)"/i)?.[1];
      if (!cropId) continue;

      const tileState = tile[3].match(/(?:^|,)state:(-?\d+)/)?.[1];
      const cropState = contents.match(/(?:^|,)state:(-?\d+)/)?.[1];
      const growthPoints = contents.match(/(?:^|,)growthPoints:(-?\d+)/)?.[1];
      const waterLevel = contents.match(/(?:^|,)waterLevel:(-?\d+)/)?.[1];
      const catalog = farmTogetherCatalog[cropId];
      const growth =
        growthPoints === undefined ? undefined : Number(growthPoints);
      const water = waterLevel === undefined ? undefined : Number(waterLevel);
      const growTime = catalog?.growMinutes
        ? catalog.growMinutes * 60
        : undefined;
      const progress =
        growTime && growth !== undefined
          ? Math.min(1, growth / growTime)
          : undefined;

      crops.push({
        cropId,
        chunkX,
        chunkY,
        tileX: Number(tile[1]),
        tileY: Number(tile[2]),
        ...(tileState === undefined ? {} : { tileState: Number(tileState) }),
        ...(cropState === undefined ? {} : { cropState: Number(cropState) }),
        ...(growthPoints === undefined
          ? {}
          : { growthPoints: Number(growthPoints) }),
        ...(waterLevel === undefined ? {} : { waterLevel: Number(waterLevel) }),
        ...(progress === undefined ? {} : { growthProgress: progress }),
        ...(growTime && growth !== undefined && water !== undefined
          ? {
              remainingSeconds: estimateRemainingSeconds(
                growTime,
                growth,
                water,
                ticks,
                nextSeasonChange,
                weather,
                false,
              ),
            }
          : {}),
      });
    }
  }

  return crops;
}

// Mirrors the FarmCrop runtime rule for the normal weather path. The game
// subtracts up to half of the remaining growth time while water is available.
// Irrigation is intentionally disabled here until FenceSprinkler coverage is
// reconstructed from the farm layout.
function estimateRemainingSeconds(
  growTime: number,
  growthPoints: number,
  waterLevel: number,
  ticks: number,
  nextSeasonChange: number,
  weather: number,
  irrigated: boolean,
) {
  let remaining = Math.max(0, growTime - growthPoints);
  if (!remaining) return 0;
  let water = Math.max(0, waterLevel);
  const untilSeason = Math.max(0, nextSeasonChange - ticks);
  if (weather === 1) water += untilSeason;
  if (weather === 2) water = Math.max(0, water - untilSeason);
  if (irrigated) water = 0xffffffff;
  return Math.max(0, remaining - Math.min(Math.floor(remaining / 2), water));
}

export function parseFarmTogetherSave(bytes: Uint8Array): ParsedFarmSave {
  if (bytes.length < 2 || bytes[0] !== 0x1f || bytes[1] !== 0x8b) {
    throw new Error(
      "Unsupported save: expected a GZip-compressed Farm Together file",
    );
  }

  const text = gunzipSync(bytes)
    .toString("utf8")
    .replace(/^\uFEFF/, "");
  const saveTicks = numberAfter(text, /,Ticks:(-?\d+)/) || 0;
  const seasonChange = numberAfter(text, /,NextSeasonChange:(-?\d+)/) || 0;
  const weather = numberAfter(text, /,Weather:(-?\d+)/) || 0;
  const crops = parseCropTiles(text, saveTicks, seasonChange, weather);
  const result: ParsedFarmSave = {
    format: "farm-together-gzip-text",
    version: numberAfter(text, /\{Version:(\d+)/),
    coins: numberAfter(text, /Money:\{Coins:(-?\d+)/),
    bills: numberAfter(text, /Money:\{Coins:-?\d+,Bills:(-?\d+)/),
    medals: numberAfter(text, /Money:\{Coins:-?\d+,Bills:-?\d+,Medals:(-?\d+)/),
    farmLevel: numberAfter(text, /Experience:\{Level:(\d+)/),
    experienceProgress: numberAfter(
      text,
      /Experience:\{Level:\d+,Progress:(\d+)/,
    ),
    ticks: saveTicks || undefined,
    nextSeasonChange: seasonChange || undefined,
    season: numberAfter(text, /,Season:(-?\d+)/),
    resourceCount: sectionCount(text, "Resources"),
    buildingCount: sectionCount(text, "Buildings"),
    crops,
    readyCropCount: crops.filter((crop) => crop.cropState === 1).length,
    cropIds: Array.from(new Set(crops.map((crop) => crop.cropId))),
    warnings: [],
  };

  const ticks = numberAfter(text, /SaveDate:(\d+)/);
  if (ticks)
    result.saveDate = new Date(
      (ticks - 621355968000000000) / 10000,
    ).toISOString();
  if (result.version !== undefined && result.version !== 177) {
    result.warnings.push(
      `Untested save version ${result.version}; crop fields may need validation.`,
    );
  }
  if (!crops.length) {
    result.warnings.push(
      "No crop tile records were found. This save may use an unsupported version or have no planted crops.",
    );
  }
  result.warnings.push(
    "Sprinkler acceleration is intentionally excluded: FarmTile.Irrigated is a runtime value and is not inferred from this save yet.",
  );
  return result;
}
