import type { Measurement, WeightBasis, Prescription } from "./program";

export interface CompletedSet {
  id: string;
  count: number;
  weightKg: number | null;
  rpe: number | null;
  notes: string;
}

export interface WorkoutExercise {
  id: string;
  exerciseId: string;
  name: string;
  measurement: Measurement;
  weightBasis: WeightBasis;
  planned: Prescription;
  sets: CompletedSet[];
  notes: string;
  skipped: boolean;
}

export interface Workout {
  id: string;
  date: string;
  programName: string;
  programInstructions?: string;
  sessionInstructions?: string;
  sessionName: string;
  status: "active" | "finished";
  exercises: WorkoutExercise[];
  notes: string;
  startedAt: string;
  finishedAt?: string;
}
