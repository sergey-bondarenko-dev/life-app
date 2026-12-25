import { useLiveQuery } from "dexie-react-hooks";
import { useEffect,useState,useRef } from "react";
import { Button } from "@/components/ui/button";
import { Pause,Play,SkipBack,SkipForward,Shuffle,Repeat,Repeat1,Music,Maximize2,ChevronDown } from "lucide-react";
import { musicDb } from "../storage/music-db";
import {player,type PlayerState} from "../playback/AudioEngine";
import {usePlayer} from "./usePlayer";
import {Lyrics} from "./Lyrics";

function format(seconds:number){if(!Number.isFinite(seconds))return "0:00";return Math.floor(seconds/60)+":"+String(Math.floor(seconds%60)).padStart(2,"0");}
function Cover({id,big=false}:{id?:string;big?:boolean}){
 const blob=useLiveQuery(async()=>id?(await musicDb.covers.get(id))?.blob:undefined,[id]);const [url,setUrl]=useState("");
 useEffect(()=>{if(!blob)return;const next=URL.createObjectURL(blob);setUrl(next);return()=>URL.revokeObjectURL(next);},[blob]);
 const size=big?"aspect-square w-full max-w-[360px] max-h-[42dvh]":"size-12 shrink-0";
 return <span className={size+" flex items-center justify-center overflow-hidden rounded-[4px] border border-border bg-brand-soft text-brand"}>{blob&&url?<img className="h-full w-full object-contain" alt="Обложка альбома" src={url}/>:<Music size={big?80:23}/>}</span>;
}
function PlayToggle({state,large=false}:{state:PlayerState;large?:boolean}){
 return <Button className={(large?"size-14":"size-11")+" shrink-0 rounded-[4px]"} aria-label={state.playing?"Пауза":"Воспроизвести"} disabled={state.loading} onClick={()=>void player.toggle()}>{state.playing?<Pause size={large?28:21}/>:<Play size={large?28:21}/>}</Button>;
}
function FullControls({state}:{state:PlayerState}){
 const nextRepeat=state.repeat==="off"?"all":state.repeat==="all"?"one":"off";
 return <div className="flex items-center justify-between gap-2">
  <Button variant={state.shuffle?"secondary":"ghost"} className="min-h-11 rounded-[4px]" aria-label="Перемешивание" aria-pressed={state.shuffle} onClick={()=>player.toggleShuffle()}><Shuffle size={22}/></Button>
  <Button variant="ghost" className="min-h-11 rounded-[4px]" aria-label="Предыдущий трек" onClick={()=>void player.previous()}><SkipBack size={25}/></Button>
  <PlayToggle state={state} large/>
  <Button variant="ghost" className="min-h-11 rounded-[4px]" aria-label="Следующий трек" onClick={()=>void player.next()}><SkipForward size={25}/></Button>
  <Button variant={state.repeat==="off"?"ghost":"secondary"} className="min-h-11 rounded-[4px]" aria-label="Режим повтора" title={"Повтор: "+state.repeat} onClick={()=>player.setRepeat(nextRepeat)}>{state.repeat==="one"?<Repeat1 size={22}/>:<Repeat size={22}/>}</Button>
 </div>;
}
export function Player(){
 const state=usePlayer();const track=state.track;
 const saved=useLiveQuery(async()=>track?musicDb.tracks.get(track.id):undefined,[track?.id]);
 const dialog=useRef<HTMLDialogElement>(null);
 if(!track)return null;
 const percentage=state.duration>0?Math.min(100,state.position/state.duration*100):0;
 return <>
  <section aria-label="Плеер" className="fixed inset-x-0 bottom-[calc(65px+env(safe-area-inset-bottom))] z-20 mx-auto max-w-xl border border-border bg-card shadow-[var(--wpds-shadow-surface)]">
   <div className="h-1 w-full bg-muted" role="progressbar" aria-label="Прогресс" aria-valuenow={Math.round(percentage)} aria-valuemin={0} aria-valuemax={100}><div className="h-full bg-primary" style={{width:percentage+"%"}}/></div>
   <div className="flex h-[68px] items-center gap-2 px-3">
    <button className="flex min-w-0 flex-1 items-center gap-2 text-left" aria-label="Развернуть плеер" onClick={()=>dialog.current?.showModal()}><Cover key={track.id} id={track.coverId}/><span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{track.title}</span><span className="block truncate text-xs text-muted-foreground">{track.artist||"Неизвестный исполнитель"}</span><span className="block truncate text-[11px] text-muted-foreground">{state.loading?"Открываю файл…":format(state.position)+" / "+format(state.duration)}</span></span><Maximize2 size={16} className="shrink-0 text-muted-foreground"/></button>
    <PlayToggle state={state}/><Button variant="ghost" className="size-11 shrink-0 rounded-[4px]" aria-label="Следующий трек" onClick={()=>void player.next()}><SkipForward size={21}/></Button>
   </div>
   <p role={state.error?"alert":undefined} className="h-5 truncate px-3 text-xs text-destructive">{state.error||"\u00a0"}</p>
  </section>
  <dialog ref={dialog} aria-label="Полноэкранный плеер" className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto border-0 bg-background text-foreground p-0">
   <div className="mx-auto flex min-h-full max-w-lg flex-col gap-5 px-4 pb-[max(24px,env(safe-area-inset-bottom))] pt-4">
    <header className="flex items-center justify-between"><Button autoFocus variant="ghost" className="min-h-11 rounded-[4px]" aria-label="Свернуть плеер" onClick={()=>dialog.current?.close()}><ChevronDown size={25}/></Button><p className="text-sm font-medium">Сейчас играет</p><span className="w-11"/></header>
    <div className="flex justify-center"><Cover key={"large:"+track.id} id={track.coverId} big/></div>
    <div className="min-h-[65px]"><h2 className="break-words text-2xl font-semibold leading-tight">{track.title}</h2><p className="mt-1 text-sm text-muted-foreground">{track.artist||"Неизвестный исполнитель"}</p><p className="text-xs text-muted-foreground">{track.album||"\u00a0"}</p></div>
    <div className="space-y-2"><input aria-label="Позиция воспроизведения" type="range" min="0" max={state.duration||1} step=".1" value={Math.min(state.position,state.duration||1)} onChange={e=>player.seek(Number(e.target.value))} className="w-full accent-primary"/><div className="flex justify-between text-xs tabular-nums text-muted-foreground"><span>{format(state.position)}</span><span>{format(state.duration)}</span></div></div>
    <FullControls state={state}/>
    {state.error&&<p role="alert" className="text-sm text-destructive">{state.error}</p>}
    <Lyrics key={track.id} track={saved??track} position={state.position}/>
   </div>
  </dialog>
 </>;
}
