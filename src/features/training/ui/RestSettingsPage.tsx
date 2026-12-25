import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Timer, Dumbbell, RotateCcw, Check } from "lucide-react";
import { DEFAULT_REST_ID, exerciseRestId, validateRestSeconds, type RestSetting } from "../domain/rest";
import type { Exercise } from "../domain/exercise";
import { db } from "../storage/db";
import { card, input, primary, outline } from "./styles";

function IntervalEditor({id,label,seconds,fallback}:{id:string;label:string;seconds:number|undefined;fallback:string}){
  const [value,setValue]=useState(seconds===undefined?"":String(seconds));
  const [message,setMessage]=useState("");
  async function save(e:FormEvent){
    e.preventDefault();
    try{
      if(value.trim()==="") await db.restSettings.delete(id);
      else await db.restSettings.put({id,seconds:validateRestSeconds(Number(value))});
      setMessage("Сохранено");
    }catch(error){setMessage(error instanceof Error?error.message:String(error))}
  }
  async function reset(){
    try{await db.restSettings.delete(id);setValue("");setMessage("Используется "+fallback.toLowerCase());}
    catch(error){setMessage(String(error));}
  }
  return <form onSubmit={save} className="space-y-2">
    <div className="flex items-center justify-between gap-2"><label className="text-sm font-semibold" htmlFor={id}>{label}</label>{seconds!==undefined&&<span className="text-xs text-brand">Свой интервал</span>}</div>
    <div className="grid grid-cols-[1fr_auto_auto] gap-2 items-end">
      <input id={id} type="number" inputMode="numeric" min="0" max="3600" placeholder={fallback} className={input+" mt-0"} value={value} onChange={e=>{setValue(e.target.value);setMessage("")}}/>
      <Button type="submit" className={primary} aria-label={"Сохранить: "+label}><Check size={18}/><span className="sr-only sm:not-sr-only">Сохранить</span></Button>
      <Button type="button" variant="outline" className={outline} aria-label={"Сбросить: "+label} onClick={()=>void reset()}><RotateCcw size={18}/></Button>
    </div>
    <p className="text-xs text-muted-foreground">{seconds===undefined?fallback:seconds+" сек"} · 0 = без таймера</p>
    {message&&<p role="status" className="text-xs text-muted-foreground">{message}</p>}
  </form>;
}
export function RestSettingsPage({catalog,settings}:{catalog:Exercise[];settings:RestSetting[]}){
  const global=settings.find(s=>s.id===DEFAULT_REST_ID)?.seconds;
  return <div className="space-y-4">
    <section className={card+" space-y-4"}>
      <div className="flex items-center gap-3"><span className="rounded-[4px] bg-brand-soft p-3 text-brand"><Timer size={23}/></span><div><h2 className="text-lg font-semibold">Отдых между подходами</h2><p className="text-sm text-muted-foreground">Все интервалы в секундах.</p></div></div>
      <IntervalEditor key={global??"unset"} id={DEFAULT_REST_ID} label="Время отдыха по умолчанию" seconds={global} fallback="По программе"/>
      <p className="text-sm text-muted-foreground">Если общий интервал не задан, используем время из импортированной программы. У каждого упражнения может быть свой интервал.</p>
    </section>
    <section className={card+" space-y-5"}>
      <div className="flex items-center gap-3"><Dumbbell size={23} className="text-brand"/><h2 className="text-lg font-semibold">По упражнениям</h2></div>
      {catalog.length===0?<p className="text-sm text-muted-foreground">Импортируйте программу, чтобы настроить упражнения.</p>:catalog.map(e=>{
        const id=exerciseRestId(e.id);const seconds=settings.find(s=>s.id===id)?.seconds;
        return <div key={id} className="border-t border-border pt-4"><IntervalEditor key={seconds??"unset"} id={id} label={e.name} seconds={seconds} fallback={global===undefined?"По программе":global+" сек (общий)"}/></div>;
      })}
    </section>
  </div>;
}
