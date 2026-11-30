// GrowTime values extracted from the installed Farm Together Unity
// resources.assets. They are the game's internal growth thresholds in seconds.
// Watering and irrigation affect the rate at which growthPoints approach them.
export type FarmTogetherCatalogEntry = { name: string; emoji: string; growMinutes: number; kind: 'crop' | 'animal' };

export const farmTogetherCatalog: Record<string, FarmTogetherCatalogEntry> = {
  CropLettuce: { name: 'Lettuce', emoji: '🥬', growMinutes: 10, kind: 'crop' },
  CropCarrot: { name: 'Carrot', emoji: '🥕', growMinutes: 20, kind: 'crop' },
  CropPeanut: { name: 'Peanut', emoji: '🥜', growMinutes: 30, kind: 'crop' },
  CropPea: { name: 'Pea', emoji: '🫛', growMinutes: 480, kind: 'crop' },
  CropYellowPepper: { name: 'Yellow Pepper', emoji: '🫑', growMinutes: 90, kind: 'crop' },
  CropAloeVera: { name: 'Aloe Vera', emoji: '🌿', growMinutes: 240, kind: 'crop' },
  CropAsparagus: { name: 'Asparagus', emoji: '🌱', growMinutes: 60, kind: 'crop' },
  CropBean: { name: 'Bean', emoji: '🫘', growMinutes: 30, kind: 'crop' },
  CropBlueGrape: { name: 'Blue Grape', emoji: '🍇', growMinutes: 360, kind: 'crop' },
  CropBlueberry: { name: 'Blueberry', emoji: '🫐', growMinutes: 240, kind: 'crop' },
  CropCabbage: { name: 'Cabbage', emoji: '🥬', growMinutes: 45, kind: 'crop' },
  CropCorn: { name: 'Corn', emoji: '🌽', growMinutes: 2880, kind: 'crop' },
  CropCucumber: { name: 'Cucumber', emoji: '🥒', growMinutes: 120, kind: 'crop' },
  CropEggplant: { name: 'Eggplant', emoji: '🍆', growMinutes: 1440, kind: 'crop' },
  CropGarlic: { name: 'Garlic', emoji: '🧄', growMinutes: 210, kind: 'crop' },
  CropLeek: { name: 'Leek', emoji: '🌿', growMinutes: 45, kind: 'crop' },
  CropMushroomParasol: { name: 'Parasol Mushroom', emoji: '🍄', growMinutes: 60, kind: 'crop' },
  CropOnion: { name: 'Onion', emoji: '🧅', growMinutes: 210, kind: 'crop' },
  CropPeppercornBlack: { name: 'Black Peppercorn', emoji: '🌶️', growMinutes: 240, kind: 'crop' },
  CropPotato: { name: 'Potato', emoji: '🥔', growMinutes: 180, kind: 'crop' },
  CropPumpkin: { name: 'Pumpkin', emoji: '🎃', growMinutes: 2880, kind: 'crop' },
  CropStrawberry: { name: 'Strawberry', emoji: '🍓', growMinutes: 2160, kind: 'crop' },
  CropSunflower: { name: 'Sunflower', emoji: '🌻', growMinutes: 480, kind: 'crop' },
  CropTomato: { name: 'Tomato', emoji: '🍅', growMinutes: 120, kind: 'crop' },
  CropTurnip: { name: 'Turnip', emoji: '🥬', growMinutes: 10, kind: 'crop' },
  CropWatermelon: { name: 'Watermelon', emoji: '🍉', growMinutes: 2880, kind: 'crop' },
  CropWheat: { name: 'Wheat', emoji: '🌾', growMinutes: 1440, kind: 'crop' },
  CropZucchini: { name: 'Zucchini', emoji: '🥒', growMinutes: 15, kind: 'crop' },
};

export function formatGrowTime(minutes: number) {
  if (minutes < 60) return `${minutes} 分钟`;
  const hours = minutes / 60;
  return Number.isInteger(hours) ? `${hours} 小时` : `${hours.toFixed(1)} 小时`;
}
