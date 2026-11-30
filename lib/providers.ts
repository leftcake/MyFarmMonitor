import { demoFarms, demoUser, Farm, User } from './domain';

export interface FarmDataProvider { getCurrentUser(): Promise<User | null>; getFarmsForUser(userId: string): Promise<Farm[]>; }

export class MockDataProvider implements FarmDataProvider {
  async getCurrentUser() { return demoUser; }
  async getFarmsForUser(userId: string) { return demoFarms.filter(farm => farm.ownerId === userId); }
}

export class JsonDataProvider implements FarmDataProvider {
  async getCurrentUser() { return null; }
  async getFarmsForUser(_userId: string) { return []; }
}

export class SaveFileDataProvider implements FarmDataProvider {
  async getCurrentUser() { return null; }
  async getFarmsForUser(_userId: string) { return []; }
}

export class RemoteApiDataProvider implements FarmDataProvider {
  async getCurrentUser() { return null; }
  async getFarmsForUser(_userId: string) { return []; }
}
