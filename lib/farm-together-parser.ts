import { gunzipSync } from 'node:zlib';

export type ParsedFarmSave = {
  format: 'farm-together-gzip-text';
  version?: number;
  coins?: number;
  bills?: number;
  medals?: number;
  farmLevel?: number;
  experienceProgress?: number;
  saveDate?: string;
  resourceCount: number;
  buildingCount: number;
  cropIds: string[];
  warnings: string[];
};

function numberAfter(text: string, pattern: RegExp) { const match = text.match(pattern); return match ? Number(match[1]) : undefined; }
function sectionCount(text: string, section: string) { const match = text.match(new RegExp(`${section}:\\[([\\s\\S]*?)\\]`)); return match ? (match[1].match(/\{/g) || []).length : 0; }

export function parseFarmTogetherSave(bytes: Uint8Array): ParsedFarmSave {
  if (bytes.length < 2 || bytes[0] !== 0x1f || bytes[1] !== 0x8b) throw new Error('Unsupported save: expected a GZip-compressed Farm Together file');
  const text = gunzipSync(bytes).toString('utf8').replace(/^\uFEFF/, '');
  const result: ParsedFarmSave = {
    format: 'farm-together-gzip-text',
    version: numberAfter(text, /\{Version:(\d+)/),
    coins: numberAfter(text, /Money:\{Coins:(-?\d+)/),
    bills: numberAfter(text, /Money:\{Coins:-?\d+,Bills:(-?\d+)/),
    medals: numberAfter(text, /Money:\{Coins:-?\d+,Bills:-?\d+,Medals:(-?\d+)/),
    farmLevel: numberAfter(text, /Experience:\{Level:(\d+)/),
    experienceProgress: numberAfter(text, /Experience:\{Level:\d+,Progress:(\d+)/),
    resourceCount: sectionCount(text, 'Resources'),
    buildingCount: sectionCount(text, 'Buildings'),
    cropIds: Array.from(text.matchAll(/(?:Crop|Tree|Flower|Pond|Animal)[A-Za-z0-9]+/g)).map(match => match[0]).filter((value, index, values) => values.indexOf(value) === index),
    warnings: [],
  };
  const ticks = numberAfter(text, /SaveDate:(\d+)/);
  if (ticks) result.saveDate = new Date((ticks - 621355968000000000) / 10000).toISOString();
  if (result.version !== undefined && result.version !== 177) result.warnings.push(`Untested save version ${result.version}`);
  result.warnings.push('Parser currently extracts farm metadata and catalog IDs; crop timers and tile state need additional field mapping.');
  return result;
}
