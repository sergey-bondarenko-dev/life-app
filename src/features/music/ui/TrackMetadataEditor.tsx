import {useEffect,useRef,useState,type FormEvent} from "react";
import {Button} from "@/components/ui/button";
import {Plus,X} from "lucide-react";
import {musicDb} from "../storage/music-db";
import {saveTrackMetadata} from "../storage/catalog-service";
import {MoodPicker,TermPicker,useCatalogs} from "./Catalogs";
import type {Track,Playlist} from "../domain/types";

const field="mt-1 min-h-11 w-full min-w-0 rounded-[4px] border border-input bg-card px-3 py-2 text-base";
export function TrackMetadataEditor({track,playlists,onClose}:{track:Track;playlists:Playlist[];onClose:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null);
 const catalogs=useCatalogs();
 const [title,setTitle]=useState(track.title),[artist,setArtist]=useState(track.artist),[album,setAlbum]=useState(track.album);
 const [genres,setGenres]=useState(track.genreIds),[tags,setTags]=useState(track.tagIds),[mood,setMood]=useState(track.moodId);
 const [addTo,setAddTo]=useState("");const [error,setError]=useState("");const [busy,setBusy]=useState(false);
 useEffect(()=>{const el=dialog.current;if(el&&!el.open)el.showModal();},[]);
 async function save(e:FormEvent){e.preventDefault();setError("");setBusy(true);try{await saveTrackMetadata(track.id,{title,artist,album,genreIds:genres,tagIds:tags,moodId:mood});dialog.current?.close();}catch(e){setError(e instanceof Error?e.message:String(e));}finally{setBusy(false);}}
 async function add(){try{await musicDb.transaction("rw",musicDb.playlists,async()=>{const p=await musicDb.playlists.get(addTo);if(p&&!p.trackIds.includes(track.id))await musicDb.playlists.update(p.id,{trackIds:[...p.trackIds,track.id]});});setAddTo("");}catch(e){setError(String(e));}}
 function reset(){setTitle(track.embedded.title);setArtist(track.embedded.artist);setAlbum(track.embedded.album);setGenres(track.embeddedGenreIds);}
 return <dialog ref={dialog} onClose={onClose} aria-label="Метаданные трека" className="m-auto max-h-[92dvh] w-[calc(100%-24px)] max-w-lg overflow-y-auto rounded-[4px] border border-border bg-card p-0 text-foreground backdrop:bg-black/40">
  <header className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-card px-4 py-2"><h2 className="text-lg font-semibold">Метаданные трека</h2><Button type="button" variant="ghost" className="size-11" aria-label="Закрыть редактор" onClick={()=>dialog.current?.close()}><X size={20}/></Button></header>
  <form className="space-y-4 p-4" onSubmit={save}>
   <p className="text-xs text-muted-foreground">Правки сохраняются только в приложении. Исходный аудиофайл не меняется.</p>
   <label className="block text-sm font-medium">Название трека<input className={field} value={title} required onChange={e=>setTitle(e.target.value)}/></label>
   <label className="block text-sm font-medium">Исполнитель<input className={field} value={artist} onChange={e=>setArtist(e.target.value)}/></label>
   <label className="block text-sm font-medium">Альбом<input className={field} value={album} onChange={e=>setAlbum(e.target.value)}/></label>
   <TermPicker kind="genres" label="Жанры" entries={catalogs.genres} selected={genres} onChange={setGenres}/>
   <Button type="button" variant="ghost" className="min-h-11 w-full text-sm" onClick={reset}>Восстановить метаданные из файла</Button>
   <div className="border-t border-border pt-4"><TermPicker kind="tags" label="Теги" entries={catalogs.tags} selected={tags} onChange={setTags}/></div>
   <MoodPicker entries={catalogs.moods} value={mood} onChange={setMood}/>
   {playlists.length>0&&<div className="flex items-end gap-2 border-t border-border pt-3"><label className="min-w-0 flex-1 text-sm">Плейлист<select aria-label="Плейлист" className={field} value={addTo} onChange={e=>setAddTo(e.target.value)}><option value="">Добавить в плейлист</option>{playlists.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label><Button type="button" variant="outline" className="size-11 shrink-0" aria-label="Добавить в плейлист" disabled={!addTo} onClick={()=>void add()}><Plus size={18}/></Button></div>}
   {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
   <div className="sticky bottom-0 flex gap-2 border-t border-border bg-card pt-3"><Button className="min-h-11 flex-1" type="submit" disabled={busy||!title.trim()}>Сохранить</Button><Button type="button" variant="outline" className="min-h-11" onClick={()=>dialog.current?.close()}>Отмена</Button></div>
  </form>
 </dialog>;
}
