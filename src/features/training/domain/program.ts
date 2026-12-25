import { z } from "zod";

export const weightBasisSchema = z.enum(["total", "per-hand", "added", "bodyweight"]);
export const measurementSchema = z.enum(["reps", "seconds"]);

const exerciseSchema = z.object({
  exerciseId: z.string().trim().min(1),
  name: z.string().trim().min(1),
  aliases: z.array(z.string().trim().min(1)).default([]),
  sets: z.number().int().positive(),
  minSets: z.number().int().positive().optional(),
  instructions: z.string().optional(),
  minReps: z.number().int().positive(),
  maxReps: z.number().int().positive(),
  measurement: measurementSchema,
  weightBasis: weightBasisSchema,
  restSeconds: z.number().int().nonnegative(),
  optional: z.boolean().default(false),
}).strict().refine(e => (e.minSets ?? e.sets) <= e.sets, { message: "Invalid set range", path: ["minSets"] }).refine(e => e.minReps <= e.maxReps, { message: "Invalid target range", path: ["maxReps"] });

const sessionSchema = z.object({
  id: z.string().trim().min(1),
  name: z.string().trim().min(1),
  exercises: z.array(exerciseSchema).min(1),
  instructions: z.string().optional(),
}).strict();

export const programSchema = z.object({
  schemaVersion: z.literal(1),
  name: z.string().trim().min(1),
  sessions: z.array(sessionSchema).min(1),
  instructions: z.string().optional(),
}).strict().refine(p => new Set(p.sessions.map(s => s.id)).size === p.sessions.length, {
  message: "Duplicate session IDs", path: ["sessions"],
});

export type Program = z.infer<typeof programSchema>;
export type Prescription = z.infer<typeof exerciseSchema>;
export type WeightBasis = z.infer<typeof weightBasisSchema>;
export type Measurement = z.infer<typeof measurementSchema>;

export function parseProgram(text: string): Program {
  return programSchema.parse(JSON.parse(text));
}
