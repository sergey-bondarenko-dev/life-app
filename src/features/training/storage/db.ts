import Dexie, { type EntityTable } from "dexie";
import type { Exercise } from "../domain/exercise";
import type { Program } from "../domain/program";
import type { Workout } from "../domain/workout";
import type { RestSetting } from "../domain/rest";

export interface StoredProgram extends Program { id: string; importedAt: string; }

export class LifeDatabase extends Dexie {
  exercises!: EntityTable<Exercise, "id">;
  programs!: EntityTable<StoredProgram, "id">;
  workouts!: EntityTable<Workout, "id">;
  restSettings!: EntityTable<RestSetting, "id">;

  constructor(name = "life-app") {
    super(name);
    // First release schema. Keep the existing development database number to avoid a downgrade.
    this.version(2).stores({exercises:"id",programs:"id,importedAt",workouts:"id,date,status",restSettings:"id"});
  }
}
export const db = new LifeDatabase();
