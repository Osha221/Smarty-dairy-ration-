import Dexie, { Table } from 'dexie';
import { FarmRecord, FarmSettings } from '../types';

export class FarmMemoryDB extends Dexie {
  records!: Table<FarmRecord, number>;
  settings!: Table<FarmSettings, string>;

  constructor() {
    super('FarmMemoryDB');
    this.version(1).stores({
      records: '++id, farmId, date', // Primary key and indexed props
      settings: 'farmId' // Primary key
    });
  }
}

export const db = new FarmMemoryDB();
