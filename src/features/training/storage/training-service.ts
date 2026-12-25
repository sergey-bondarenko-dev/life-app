import type { Exercise } from "../domain/exercise";
import type { Program } from "../domain/program";
import type { CompletedSet, Workout } from "../domain/workout";
import { db, type StoredProgram } from "./db";

export type ImportResolution = Record<string,{ id: string; create: boolean }>;

export async function saveProgram(program: Program, resolution: ImportResolution): Promise<void> {
  await db.transaction("rw", db.exercises, db.programs, async () => {
    const sessions = [];
    for (const session of program.sessions) {
      const exercises = [];
      for (const row of session.exercises) {
        const chosen = resolution[row.exerciseId];
        if (!chosen) throw new Error("Не выбрано упражнение: " + row.name);
        const existing = await db.exercises.get(chosen.id);
        if (!existing && !chosen.create) throw new Error("Не найдено упражнение: " + row.name);
        if (existing && chosen.create) throw new Error("Идентификатор уже занят: " + chosen.id);
        const record: Exercise = existing ?? { id: chosen.id, name: row.name, aliases: [] };
        await db.exercises.put({...record, aliases: [...new Set([...record.aliases,row.name,...row.aliases])].filter(n => n !== record.name)});
        exercises.push({...row, exerciseId: chosen.id});
        if (chosen.create) resolution[row.exerciseId] = {...chosen, create: false};
      }
      sessions.push({...session, exercises});
    }
    await db.programs.add({...program, sessions, id: crypto.randomUUID(), importedAt: new Date().toISOString()});
  });
}

function localDate(): string {
  const d = new Date();
  return [d.getFullYear(), String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
}

export async function startWorkout(program: StoredProgram, sessionId: string): Promise<string> {
  return db.transaction("rw", db.workouts, async () => {
    const active = await db.workouts.where("status").equals("active").first();
    if (active) throw new Error("Сначала завершите текущую тренировку");
    const session = program.sessions.find(s=>s.id===sessionId);
    if (!session) throw new Error("Тренировка не найдена");
    const workout: Workout = {
      id: crypto.randomUUID(), date: localDate(), programName: program.name, sessionName: session.name,
      programInstructions: program.instructions, sessionInstructions: session.instructions, status: "active", startedAt: new Date().toISOString(), notes: "",
      exercises: session.exercises.map(p=>({id:crypto.randomUUID(), exerciseId:p.exerciseId,name:p.name,measurement:p.measurement,weightBasis:p.weightBasis,planned:p,sets:[],notes:"",skipped:false})),
    };
    await db.workouts.add(workout);
    return workout.id;
  });
}

export async function addSet(workoutId: string, exerciseId: string, set: Omit<CompletedSet,"id">) {
  if (!Number.isInteger(set.count) || set.count <= 0 || (set.weightKg !== null && (!Number.isFinite(set.weightKg) || set.weightKg < 0)) ||
    (set.rpe !== null && (!Number.isFinite(set.rpe) || set.rpe < 1 || set.rpe > 10))) throw new Error("Проверьте значения подхода");
  await db.transaction("rw", db.workouts, async () => {
    const w=await db.workouts.get(workoutId);
    if(!w || w.status!=="active") throw new Error("Нет активной тренировки");
    const row=w.exercises.find(e=>e.id===exerciseId);
    if(!row || row.skipped) throw new Error("Упражнение недоступно");
    row.sets.push({...set,id:crypto.randomUUID()});
    await db.workouts.put(w);
  });
}

export async function removeSet(workoutId: string, exerciseId: string, setId: string) {
  await db.transaction("rw",db.workouts,async()=>{
    const w=await db.workouts.get(workoutId);
    if(!w || w.status!=="active") return;
    const e=w.exercises.find(e=>e.id===exerciseId);
    if(e){ e.sets=e.sets.filter(s=>s.id!==setId); await db.workouts.put(w); }
  });
}

export async function finishWorkout(id:string) {
  await db.transaction("rw", db.workouts,async()=>{
    const w=await db.workouts.get(id);
    if(!w || w.status!=="active") return;
    if(!w.exercises.some(e=>e.sets.length)) throw new Error("Запишите хотя бы один подход");
    await db.workouts.update(id,{status:"finished",finishedAt:new Date().toISOString()});
  });
}

/** Discard only an active workout, never a finished record. */
export async function cancelWorkout(id:string,allowDiscardSets=false) {
  await db.transaction("rw",db.workouts,async()=>{
    const w=await db.workouts.get(id);
    if(!w||w.status!=="active") return;
    if(w.exercises.some(e=>e.sets.length>0)&&!allowDiscardSets) throw new Error("Подтвердите удаление записанных подходов");
    await db.workouts.delete(id);
  });
}
