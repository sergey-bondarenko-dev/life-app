import {useEffect,useMemo,useRef,useState,type FormEvent} from "react";
import { Button } from "@/components/ui/button";
import { FileText, Pencil } from "lucide-react";
import { parseLrc,activeLyricIndex } from "../domain/lyrics";
import { musicDb } from "../storage/music-db";
import { player } from "../playback/AudioEngine";
import type {Track} from "../domain/types";

export function Lyrics({track,position}:{track:Track;position:number}){
 const [editing,setEditing]=useState(false);
 const [draft,setDraft]=useState(track.lyrics??"");
 const [error,setError]=useState("");
 const lines=useMemo(()=>parseLrc(track.lyrics??""),[track.lyrics]);
 const current=activeLyricIndex(lines,position);
 const scroll=useRef<HTMLDivElement>(null);
 const active=useRef<HTMLButtonElement>(null);
 useEffect(()=>{
  const box=scroll.current,line=active.current;
  if(box&&line&&current>=0){
   const top=line.getBoundingClientRect().top-box.getBoundingClientRect().top+box.scrollTop-box.clientHeight/2+line.clientHeight/2;
   box.scrollTo({top,behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});
  }
 },[current,editing]);
 async function save(e:FormEvent){
  e.preventDefault();setError("");
  if(draft.length>262144){setError("Текст слишком большой (максимум 256 тысяч символов).");return;}
  try{await musicDb.tracks.update(track.id,{lyrics:draft});setEditing(false);}catch(error){setError(String(error));}
 }
 async function loadFile(file:File){
  setError("");if(file.size>512*1024){setError("Файл слишком большой (максимум 512 КБ).");return;}
  try{setDraft(await file.text());}catch(error){setError(String(error));}
 }
 return <section className="space-y-3 rounded-[4px] border border-border bg-card p-4" aria-label="Текст песни">
  <header className="flex items-center justify-between gap-2"><h3 className="flex items-center gap-2 font-semibold"><FileText size={18} className="text-brand"/>Текст песни</h3>{!editing&&<Button variant="outline" className="min-h-11 rounded-[4px]" onClick={()=>{setDraft(track.lyrics??"");setEditing(true);}}><Pencil size={16}/>{track.lyrics?"Редактировать":"Добавить текст"}</Button>}</header>
  {editing?<form onSubmit={save} className="space-y-3">
    <p className="text-sm text-muted-foreground">Вставь обычный текст или LRC с временными отметками, например [00:12.50]. Можно загрузить локальный TXT или LRC.</p>
    <textarea aria-label="Текст песни" rows={6} className="w-full rounded-[4px] border border-input bg-card p-3 text-base" value={draft} onChange={e=>setDraft(e.target.value)}/>
    <label className="block text-sm">Файл TXT/LRC<input className="mt-1 block w-full text-sm" type="file" accept=".txt,.lrc,text/plain" onChange={e=>{const f=e.target.files?.[0];if(f)void loadFile(f);}}/></label>
    <div className="flex gap-2"><Button className="min-h-11 rounded-[4px]" type="submit">Сохранить текст</Button><Button className="min-h-11 rounded-[4px]" variant="outline" type="button" onClick={()=>setEditing(false)}>Отмена</Button></div>
  </form>:track.lyrics?lines.length>0?<><p className="text-xs text-muted-foreground">Синхронизированный текст · нажми на строку для перемотки</p><div ref={scroll} className="relative max-h-[38vh] overflow-y-auto py-2" aria-label="Синхронизированный текст">{lines.map((l,i)=><button type="button" key={i} ref={i===current?active:undefined} aria-current={i===current?"true":undefined} onClick={()=>player.seek(l.time)} className={"block min-h-11 w-full rounded-[4px] px-3 py-2 text-left text-lg leading-relaxed [overflow-wrap:anywhere] "+(i===current?"bg-brand-soft font-semibold text-brand":"text-muted-foreground hover:bg-muted")}>{l.text}</button>)}</div></>:<p className="whitespace-pre-wrap text-base leading-relaxed [overflow-wrap:anywhere]">{track.lyrics}</p>:<p className="text-sm text-muted-foreground">Текст ещё не добавлен. Он будет храниться только на этом устройстве.</p>}
  {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
 </section>;
}
