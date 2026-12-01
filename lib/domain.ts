export type FarmVisibility = 'local' | 'private' | 'public';
export type FarmRole = 'owner' | 'viewer' | 'harvest_only' | 'plant_and_harvest' | 'build_and_plant' | 'full_access';
export type DataSource = 'demo' | 'json' | 'save_file';

export interface User { id: string; steamId?: string; displayName: string; avatar?: string; isDemo?: boolean; }
export interface Farm { id: string; ownerId: string; name: string; level: number; planted: number; ready?: number; growing?: number; snapshotAt?: string; cropCounts?: Array<{ id: string; count: number; growthPoints: number; maxGrowthPoints: number; progressPercent: number; remainingSeconds?: number }>; season?: number; nextSeasonChange?: number; bills?: number; medals?: number; resourceCount?: number; buildingCount?: number; value: string; estimatedValue?: string; visibility: FarmVisibility; source: DataSource; lastSyncedAt: string; }
export interface FarmAccess { farmId: string; userId: string; role: FarmRole; canView: boolean; canHarvest: boolean; canPlant: boolean; canBuild: boolean; }

export const demoUser: User = { id: 'user-jordan', displayName: 'Jordan Smith', isDemo: true };
export const demoFarms: Farm[] = [
  { id: 'willow', ownerId: demoUser.id, name: 'Willow Creek Farm', level: 18, planted: 148, ready: 24, growing: 124, value: '32,680', visibility: 'private', source: 'demo', lastSyncedAt: '2 min ago' },
  { id: 'sunset', ownerId: demoUser.id, name: 'Sunset Valley', level: 42, planted: 326, ready: 51, growing: 275, value: '78,420', visibility: 'private', source: 'demo', lastSyncedAt: '18 min ago' },
  { id: 'mountain', ownerId: demoUser.id, name: 'Mountain Orchard', level: 9, planted: 67, ready: 8, growing: 59, value: '12,760', visibility: 'local', source: 'demo', lastSyncedAt: 'Yesterday' },
];

export function canViewFarm(user: User | null, farm: Farm) { return Boolean(user && (farm.ownerId === user.id || farm.visibility === 'public')); }
