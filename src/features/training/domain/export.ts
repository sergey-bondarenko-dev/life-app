import type { Workout } from "./workout";

const csvCell = (value: string | number | null) => '"' + String(value ?? "").replaceAll('"','""') + '"';

export function exportCsv(workouts: Workout[]): string {
  const header = "date,session,exercise,set,reps,weight_kg,rpe,notes,exercise_id,measurement,weight_basis,workout_id";
  const rows = workouts.flatMap(w => w.exercises.flatMap(e => e.sets.map((s,i) => [
    w.date,w.sessionName,e.name,i+1,e.measurement==="reps"?s.count:null,s.weightKg,s.rpe,s.notes,e.exerciseId,e.measurement,e.weightBasis,w.id,
  ].map(csvCell).join(",") + "," + csvCell(s.count))));
  return [header+",count",...rows].join("\r\n");
}

export function exportMarkdown(workouts: Workout[]): string {
  return ["# Тренировки", ...workouts.map(w=>[
    "## "+w.date+" · "+w.sessionName, "Программа: "+w.programName, w.notes,
    ...w.exercises.map(e=>["### "+e.name, "Вес: "+e.weightBasis, ...(e.skipped?["Пропущено"]:e.sets.map(s=>"- "+s.count+" "+(e.measurement==="seconds"?"сек":"повт.")+(s.weightKg===null?"":" × "+s.weightKg+" кг")+(s.rpe===null?"":", RPE "+s.rpe)+(s.notes?" — "+s.notes:""))), e.notes].filter(Boolean).join("\n"))
  ].filter(Boolean).join("\n\n"))].join("\n\n");
}
