import { useEffect,useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Activity, CalendarDays, ChevronRight, Dumbbell, Download, FileUp, Check, CirclePlay, History } from "lucide-react";
import { Button } from "@/components/ui/button";
import { parseProgram,type Program } from "../domain/program";
import { suggestExerciseResolution } from "../domain/exercise";
import { exportCsv,exportMarkdown } from "../domain/export";
import { resolveRestSeconds } from "../domain/rest";
import { db } from "../storage/db";
import { saveProgram,startWorkout,finishWorkout,cancelWorkout,type ImportResolution } from "../storage/training-service";
import { downloadText } from "./download";
import { TrainingNavigation,type TrainingTab } from "./TrainingNavigation";
import { RestSettingsPage } from "./RestSettingsPage";
import { SetEntry } from "./SetEntry";
import { RestTimer } from "./RestTimer";
import { card,input,outline,primary } from "./styles";

export function TrainingPage(){
  const programs=useLiveQuery(()=>db.programs.orderBy("importedAt").reverse().toArray(),[],[]);
  const catalog=useLiveQuery(()=>db.exercises.toArray(),[],[]);
  const workouts=useLiveQuery(()=>db.workouts.orderBy("date").reverse().toArray(),[],[]);
  const settings=useLiveQuery(()=>db.restSettings.toArray(),[],[]);
  const active=workouts.find(w=>w.status==="active");
  const history=workouts.filter(w=>w.status==="finished").sort((a,b)=>b.startedAt.localeCompare(a.startedAt));
  const [page,setPage]=useState<TrainingTab>("today");
  const [preview,setPreview]=useState<Program|null>(null);
  const [resolutions,setResolutions]=useState<ImportResolution>({});
  const [error,setError]=useState("");
  const [deadline,setDeadline]=useState(()=>Number(sessionStorage.getItem("rest-deadline")??0));
  const [now,setNow]=useState(Date.now);
  const [month,setMonth]=useState(()=>new Date().toLocaleDateString("sv-SE").slice(0,7));
  useEffect(()=>{if(!deadline)return;const interval=setInterval(()=>setNow(Date.now()),500);return()=>clearInterval(interval);},[deadline]);
  const remaining=Math.max(0,Math.ceil((deadline-now)/1000));
  const startRest=(seconds:number)=>{const end=Date.now()+seconds*1000;sessionStorage.setItem("rest-deadline",String(end));setDeadline(end);setNow(Date.now());};
  const resetRest=()=>{setDeadline(0);sessionStorage.removeItem("rest-deadline");};
  const run=async(action:()=>Promise<unknown>)=>{setError("");try{await action();}catch(e){setError(e instanceof Error?e.message:String(e));}};
  async function readProgram(file:File){
    const p=parseProgram(await file.text()); const next:ImportResolution={};
    for(const row of p.sessions.flatMap(s=>s.exercises)){const suggested=suggestExerciseResolution(row,catalog);if(suggested)next[row.exerciseId]=suggested;}
    setResolutions(next);setPreview(p);
  }
  const uniqueRows=preview?[...new Map(preview.sessions.flatMap(s=>s.exercises).map(e=>[e.exerciseId,e])).values()]:[];
  const selectedHistory=history.filter(w=>w.date.startsWith(month));
  const title={today:"Тренировки",history:"История",import:"Программы",settings:"Настройки"}[page];
  return <main className="mx-auto max-w-xl space-y-5 px-4 pb-32 pt-5">
    <header className="flex items-center justify-between"><div className="flex items-center gap-2.5"><span className="flex size-11 items-center justify-center rounded-[4px] bg-primary text-primary-foreground"><Activity size={25}/></span><div><p className="text-[11px] font-semibold uppercase tracking-[.18em] text-muted-foreground">Life · Training</p><h1 className="text-2xl font-semibold tracking-tight">{title}</h1></div></div><span className="rounded-[2px] bg-muted px-2 py-1 text-xs font-medium text-muted-foreground">Локально</span></header>
    {error&&<p role="alert" className="rounded-[4px] border border-destructive bg-error-soft p-4 text-sm text-error-content">{error}</p>}
    {page==="today"&&(active?<><section className="rounded-[4px] border border-border bg-card p-4 text-foreground"><p className="mb-2 flex items-center gap-2 text-sm text-brand"><span className="size-2 rounded-full bg-primary"/> В процессе · {active.date}</p><h2 className="text-2xl font-semibold">{active.sessionName} · {active.programName}</h2><p className="mt-2 text-sm text-muted-foreground">{active.exercises.length} упражнений · {active.exercises.reduce((n,e)=>n+e.sets.length,0)} подходов записано</p></section>
      {(active.programInstructions||active.sessionInstructions)&&<details className={card}><summary className="cursor-pointer font-semibold">Условия программы</summary><p className="mt-2 text-sm text-muted-foreground">{active.programInstructions}</p><p className="mt-2 text-sm text-muted-foreground">{active.sessionInstructions}</p></details>}{active.exercises.map(row=><SetEntry key={row.id} workout={active} row={row} previous={history.flatMap(w=>w.exercises).find(e=>e.exerciseId===row.exerciseId&&e.weightBasis===row.weightBasis&&e.measurement===row.measurement&&e.sets.length>0)} restSeconds={resolveRestSeconds(settings,row.exerciseId,row.planned.restSeconds)} onRest={startRest}/>)}
      <Button className={primary+" w-full"} onClick={()=>void run(async()=>{await finishWorkout(active.id);resetRest();})}><Check size={19}/>Завершить тренировку</Button>
      <Button variant="outline" className={outline+" w-full text-destructive hover:text-destructive"} onClick={()=>void run(async()=>{const hasSets=active.exercises.some(e=>e.sets.length>0);if(hasSets&&!window.confirm("Отменить тренировку и удалить уже записанные подходы?"))return;await cancelWorkout(active.id,hasSets);resetRest();})}>Отменить тренировку</Button>
      {remaining>0&&<RestTimer remaining={remaining} onAdjust={s=>startRest(Math.max(0,remaining+s))} onReset={resetRest}/>}
    </>:<>
      <section className="rounded-[4px] border border-border bg-card p-4"><p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand"><CalendarDays size={16}/> Сегодня</p><h2 className="relative mt-3 text-xl font-semibold leading-tight">Сводка тренировок</h2><div className="mt-4 grid grid-cols-2 divide-x divide-border"><div><span className="block text-2xl font-semibold text-foreground">{history.length}</span><span className="text-xs text-muted-foreground">Тренировок</span></div><div className="pl-4"><span className="block text-2xl font-semibold text-foreground">{history.reduce((n,w)=>n+w.exercises.reduce((s,e)=>s+e.sets.length,0),0)}</span><span className="text-xs text-muted-foreground">Подходов</span></div></div></section>
      <section className="space-y-3"><h2 className="text-lg font-semibold">Начать тренировку</h2>
      {programs.length===0?<div className={card+" text-center"}><div className="mx-auto flex size-14 items-center justify-center rounded-[4px] bg-brand-soft text-brand"><FileUp size={26}/></div><h3 className="mt-3 font-semibold">Добавь свою программу</h3><p className="mt-2 text-sm text-muted-foreground">Загрузи JSON от своего агента. Данные останутся на этом устройстве.</p><Button className={primary+" mt-4 w-full"} onClick={()=>setPage("import")}>Импортировать программу</Button></div>:programs.map(p=><div key={p.id} className={card}><div className="flex items-center gap-3"><span className="rounded-[4px] bg-brand-soft p-2.5 text-brand"><Dumbbell size={22}/></span><div><h3 className="font-semibold">{p.name}</h3><p className="text-xs text-muted-foreground">{p.sessions.length} вариантов</p></div></div><div className="mt-4 divide-y divide-border">{p.sessions.map(s=><button key={s.id} aria-label={s.name} className="flex w-full min-h-16 items-center gap-3 py-3 text-left" onClick={()=>void run(()=>startWorkout(p,s.id))}><CirclePlay size={23} className="text-brand"/><span className="flex-1"><span className="block font-semibold">{s.name}</span><span className="block text-xs text-muted-foreground">{s.exercises.length} упражнений</span></span><ChevronRight size={20} className="text-muted-foreground"/></button>)}</div></div>)}
      </section>
    </>)}
    {page==="import"&&<><section className={card+" space-y-4"}><div className="flex items-center gap-3"><span className="rounded-[4px] bg-brand-soft p-3 text-brand"><FileUp size={24}/></span><div><h2 className="text-lg font-semibold">Импорт программы</h2><p className="text-sm text-muted-foreground">JSON-файл от агента</p></div></div><label className="block text-sm font-medium">Файл JSON<input className={input} type="file" accept=".json,application/json" onChange={e=>{const f=e.target.files?.[0];if(f)void run(()=>readProgram(f));}}/></label>
      {preview&&<><h3 className="font-semibold">{preview.name}</h3><p className="text-sm text-muted-foreground">Проверь предложенные варианты. Можно изменить любое сопоставление.</p><Button variant="outline" className={outline+" w-full"} onClick={()=>setResolutions(prev=>{const next={...prev};for(const row of uniqueRows){if(!next[row.exerciseId]){const suggested=suggestExerciseResolution(row,catalog);if(suggested)next[row.exerciseId]=suggested;}}return next;})}>Заполнить пропуски автоматически</Button>{uniqueRows.map(row=><label key={row.exerciseId} className="block text-sm font-medium">{row.name}<select className={input} value={resolutions[row.exerciseId]?(resolutions[row.exerciseId].create?"new:":"existing:")+resolutions[row.exerciseId].id:""} onChange={e=>{const [kind,...parts]=e.target.value.split(":");setResolutions(prev=>({...prev,[row.exerciseId]:{id:parts.join(":"),create:kind==="new"}}));}}><option value="" disabled>Выбрать</option>{!catalog.some(c=>c.id===row.exerciseId)&&<option value={"new:"+row.exerciseId}>Создать новое</option>}{catalog.map(c=><option key={c.id} value={"existing:"+c.id}>{c.name}</option>)}</select></label>)}
      <Button className={primary+" w-full"} disabled={uniqueRows.some(r=>!resolutions[r.exerciseId]?.id)} onClick={()=>void run(async()=>{await saveProgram(preview,{...resolutions});setPreview(null);setPage("today");})}>Сохранить программу</Button></>}
      </section>
      <section className={card+" space-y-3"}><h2 className="text-lg font-semibold">Справочник упражнений</h2><p className="text-sm text-muted-foreground">Передай агенту этот JSON вместе с задачей на составление программы. Он содержит только названия, ID и синонимы.</p><Button variant="outline" className={outline+" w-full"} disabled={catalog.length===0} onClick={()=>downloadText("exercise-catalog.json",JSON.stringify({schemaVersion:1,exercises:catalog},null,2),"application/json")}>Скачать справочник упражнений</Button></section>{programs.length>0&&<section className={card+" space-y-3"}><h2 className="text-lg font-semibold">Мои программы</h2>{programs.map(p=><div key={p.id} className="flex items-center gap-3 border-t border-border pt-3"><Dumbbell size={20} className="text-brand"/><div><p className="font-semibold">{p.name}</p><p className="text-xs text-muted-foreground">{p.sessions.map(s=>s.name).join(" · ")}</p></div></div>)}</section>}
    </>}
    {page==="history"&&<><section className={card+" space-y-3"}><div className="flex items-center gap-3"><span className="rounded-[4px] bg-brand-soft p-3 text-brand"><Download size={23}/></span><div><h2 className="text-lg font-semibold">Экспорт журнала</h2><p className="text-sm text-muted-foreground">Для анализа агентом</p></div></div><label className="block text-sm font-medium">Месяц<input type="month" className={input} value={month} onChange={e=>setMonth(e.target.value)}/></label><div className="grid grid-cols-2 gap-2"><Button variant="outline" className={outline} onClick={()=>downloadText("workouts-"+month+".md",exportMarkdown(selectedHistory))}>Markdown</Button><Button variant="outline" className={outline} onClick={()=>downloadText("workouts-"+month+".csv",exportCsv(selectedHistory),"text/csv;charset=utf-8")}>CSV</Button></div><Button variant="outline" className={outline+" w-full"} onClick={()=>downloadText("life-backup.json",JSON.stringify({schemaVersion:2,programs,exercises:catalog,workouts,restSettings:settings},null,2),"application/json")}>Скачать резервную копию</Button></section>
      <h2 className="flex items-center gap-2 text-lg font-semibold"><History size={21} className="text-brand"/> За месяц · {selectedHistory.length}</h2>{selectedHistory.length===0&&<div className={card+" text-sm text-muted-foreground"}>Нет завершённых тренировок за этот месяц.</div>}
      {selectedHistory.map(w=><section className={card} key={w.id}><div className="flex items-center justify-between gap-2"><h3 className="font-semibold">{w.date} · {w.sessionName}</h3><Check size={18} className="text-success"/></div>{w.exercises.filter(e=>e.sets.length).map(e=><p className="mt-3 text-sm" key={e.id}><span className="font-semibold">{e.name}</span><br/><span className="text-muted-foreground">{e.sets.map(s=>s.count+(s.weightKg!==null?" × "+s.weightKg+" кг":"")).join(" / ")}</span></p>)}</section>)}</>}
    {page==="settings"&&<RestSettingsPage catalog={catalog} settings={settings}/>}
    <TrainingNavigation page={page} onChange={setPage}/>
  </main>;
}
