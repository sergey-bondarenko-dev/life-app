import type { Prescription } from "./program";

export interface Exercise {
  id: string;
  name: string;
  aliases: string[];
}

export type ExerciseMatch =
  | { kind: "known"; id: string }
  | { kind: "unknown" }
  | { kind: "conflict"; ids: string[] };

const normalize = (name: string) => name.normalize("NFKC").trim().toLocaleLowerCase("ru").replace(/\s+/gu, " ");

/** Match only exact IDs or explicitly registered names; never fuzzy merge. */
export function matchExercise(incoming: Pick<Prescription, "exerciseId" | "name" | "aliases">, catalog: Exercise[]): ExerciseMatch {
  const keys = new Set([incoming.name, ...incoming.aliases].map(normalize));
  const matches = catalog.filter(e => e.id === incoming.exerciseId || [e.name, ...e.aliases].some(n => keys.has(normalize(n))));
  if (matches.length === 0) return { kind: "unknown" };
  if (matches.length === 1) return { kind: "known", id: matches[0].id };
  return { kind: "conflict", ids: matches.map(e => e.id) };
}

export interface ExerciseResolution { id: string; create: boolean }
/** Preselect a reviewable default only; collisions still require an explicit choice. */
export function suggestExerciseResolution(incoming: Pick<Prescription, "exerciseId" | "name" | "aliases">, catalog: Exercise[]): ExerciseResolution | undefined {
 const match=matchExercise(incoming,catalog);
 switch(match.kind){case "known":return {id:match.id,create:false};case "unknown":return {id:incoming.exerciseId,create:true};case "conflict":return undefined;}
}
