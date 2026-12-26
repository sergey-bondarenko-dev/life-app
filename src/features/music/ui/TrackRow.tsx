import {useState,type FormEvent} from "react";
import {Button} from "@/components/ui/button";
import {Plus,Tag,X} from "lucide-react";
import {musicDb} from "../storage/music-db";
import {player} from "../playback/AudioEngine";
import {TrackCover} from "./TrackCover";
import {useActiveTrackId} from "./usePlayer";
import type {Track,Playlist} from "../domain/types";

const field="min-h-11 w-full rounded-[4px] border border-input bg-card px-3 py-2 text-base";
export function TrackRow({track,queue,playlists,onRemove}:{track:Track;queue:Track[];playlists:Playlist[];onRemove?:()=>void}){
 const activeTrackId=useActiveTrackId();const [edit,setEdit]=useState(false);const [tags,setTags]=useState(track.tags.join(", "));const [mood,setMood]=useState(track.mood);const [addTo,setAddTo]=useState("");
 const [error,setError]=useState("");
 async function save(e:FormEvent){e.preventDefault();try{await musicDb.tracks.update(track.id,{tags:[...new Set(tags.split(",").map(s=>s.trim()).filter(Boolean))],mood:mood.trim()});setEdit(false);}catch(e){setError(String(e));}}
 async function add(){try{await musicDb.transaction("rw",musicDb.playlists,async()=>{const p=await musicDb.playlists.get(addTo);if(p&&!p.trackIds.includes(track.id))await musicDb.playlists.update(p.id,{trackIds:[...p.trackIds,track.id]});});setAddTo("");}catch(e){setError(String(e));}}
 return <article className="border-b border-border last:border-b-0">
  <div className="flex min-h-16 items-center gap-2">
   <button className="flex min-w-0 flex-1 items-center gap-3 py-3 text-left" aria-label={"Слушать "+track.title} onClick={()=>void player.playTrack(track,queue)}>
    <TrackCover id={track.coverId} active={activeTrackId===track.id}/>
    <span className="min-w-0 flex-1"><span className={"block truncate font-medium "+(activeTrackId===track.id?"text-brand":"")}>{track.title}</span><span className="block truncate text-xs text-muted-foreground">{[track.artist,track.album].filter(Boolean).join(" · ")||"Без метаданных"}</span><span className="block truncate text-xs text-muted-foreground">{[...track.genres,...track.tags,track.mood].filter(Boolean).join(" · ")}</span></span>
   </button>
   <Button variant="ghost" className="size-11 shrink-0 rounded-[4px]" aria-label={"Теги "+track.title} onClick={()=>setEdit(!edit)}><Tag size={18}/></Button>
   {onRemove&&<Button variant="ghost" className="size-11 shrink-0 rounded-[4px]" aria-label={"Убрать "+track.title+" из плейлиста"} onClick={onRemove}><X size={18}/></Button>}
  </div>
  {edit&&<div className="mb-3 space-y-3 rounded-[4px] bg-muted p-3"><form onSubmit={save} className="space-y-2"><label className="block text-sm">Теги через запятую<input className={field} value={tags} onChange={e=>setTags(e.target.value)}/></label><label className="block text-sm">Настроение<input className={field} value={mood} onChange={e=>setMood(e.target.value)}/></label><Button type="submit" className="min-h-11 rounded-[4px]">Сохранить</Button></form>
   {playlists.length>0&&<div className="flex gap-2"><select aria-label="Плейлист" className={field+" min-w-0"} value={addTo} onChange={e=>setAddTo(e.target.value)}><option value="">Добавить в плейлист</option>{playlists.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select><Button variant="outline" className="min-h-11 rounded-[4px]" disabled={!addTo} onClick={()=>void add()}><Plus size={18}/></Button></div>}</div>}
  {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
 </article>;
}
