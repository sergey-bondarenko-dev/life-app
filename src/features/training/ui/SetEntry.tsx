import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Timer, Plus, Trash2, Check, History } from "lucide-react";
import { addSet,removeSet } from "../storage/training-service";
import type { Workout,WorkoutExercise } from "../domain/workout";
import { card,input,primary } from "./styles";

export function SetEntry({workout,row,previous,restSeconds,onRest}:{workout:Workout;row:WorkoutExercise;previous?:WorkoutExercise;restSeconds:number;onRest:(seconds:number)=>void}){
  const last=row.sets.at(-1)??previous?.sets.at(-1);
  const [count,setCount]=useState(String(last?.count??row.planned.minReps));
  const [weight,setWeight]=useState(last?.weightKg==null?"":String(last.weightKg));
  const [rpe,setRpe]=useState("");
  const [note,setNote]=useState("");
  const [error,setError]=useState("");
  const [saving,setSaving]=useState(false);
  async function submit(e:FormEvent){
    e.preventDefault();setError("");setSaving(true);
    try{await addSet(workout.id,row.id,{count:Number(count),weightKg:weight===""?null:Number(weight),rpe:rpe===""?null:Number(rpe),notes:note});setNote("");setRpe("");onRest(restSeconds);}
    catch(err){setError(String(err));}finally{setSaving(false);}
  }
  const done=row.sets.length>=row.planned.sets;
  const weightLabel={total:"общий вес", "per-hand":"вес одной гантели",added:"добавочный вес",bodyweight:"свой вес"}[row.weightBasis];
  return <section className={card+" space-y-4"} aria-label={row.name}>
    <div className="flex items-start justify-between gap-3"><div><h3 className="text-lg font-semibold leading-tight">{row.name}</h3><p className="mt-1 text-sm text-muted-foreground">{row.planned.minSets && row.planned.minSets !== row.planned.sets ? row.planned.minSets + "–" + row.planned.sets : row.planned.sets} × {row.planned.minReps}–{row.planned.maxReps} · {weightLabel}</p></div><span className={"shrink-0 rounded-[2px] px-2 py-1 text-xs font-semibold "+(done?"bg-success-soft text-success":"bg-muted text-muted-foreground")}>{done&&<Check size={12} className="inline mr-1"/>}{row.sets.length}/{row.planned.sets}</span></div>
    {row.planned.optional&&<p className="text-xs font-medium text-brand">Необязательно</p>}{row.planned.instructions&&<p className="text-sm text-muted-foreground">{row.planned.instructions}</p>}
<div className="h-1.5 rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-all" style={{width:Math.min(100,row.sets.length/row.planned.sets*100)+"%"}}/></div>
    {previous&&<div className="rounded-[4px] border border-border bg-muted p-3 text-sm text-foreground"><span className="flex items-center gap-1.5 font-semibold text-brand"><History size={15}/> Прошлый раз</span><p className="mt-1">{previous.sets.map(s=>s.count+(s.weightKg===null?"":" × "+s.weightKg+" кг")+(s.rpe===null?"":" · RPE "+s.rpe)).join(" / ")}</p></div>}
    {row.sets.length>0&&<ul className="divide-y divide-border rounded-[4px] border border-border bg-background px-3">{row.sets.map((s,i)=><li className="flex items-center justify-between gap-2 py-2 text-sm" key={s.id}><span>{i+1}. {s.count} {row.measurement==="seconds"?"сек":"повт."}{s.weightKg!==null?" · "+s.weightKg+" кг":""}{s.rpe!==null?" · RPE "+s.rpe:""}</span><button aria-label={"Удалить подход "+(i+1)} className="flex min-h-11 min-w-11 items-center justify-center text-muted-foreground hover:text-destructive" onClick={()=>void removeSet(workout.id,row.id,s.id)}><Trash2 size={17}/></button></li>)}</ul>}
    <form onSubmit={submit} className="space-y-3">
      <div className="grid grid-cols-3 gap-2"><label className="text-xs font-semibold">{row.measurement==="seconds"?"Секунды":"Повторы"}<input className={input} type="number" inputMode="numeric" min="1" required value={count} onChange={e=>setCount(e.target.value)}/></label>
      <label className="text-xs font-semibold">Вес, кг<input className={input} type="number" inputMode="decimal" min="0" step="any" value={weight} onChange={e=>setWeight(e.target.value)}/></label>
      <label className="text-xs font-semibold">RPE<input className={input} type="number" inputMode="decimal" min="1" max="10" step=".5" value={rpe} onChange={e=>setRpe(e.target.value)}/></label></div>
      <input className={input+" mt-0 text-sm"} aria-label="Комментарий к подходу" placeholder="Комментарий (необязательно)" value={note} onChange={e=>setNote(e.target.value)}/>
      <div className="flex gap-2"><Button type="submit" disabled={saving} className={primary+" flex-1"}><Plus size={18}/>Записать подход</Button><Button type="button" variant="outline" aria-label="Запустить таймер отдыха" title="Запустить таймер отдыха" disabled={restSeconds===0} className="min-h-12 rounded-[4px] px-4" onClick={()=>onRest(restSeconds)}><Timer size={19}/>{restSeconds}с</Button></div>
      {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
    </form>
  </section>;
}
