import {useState,type FormEvent} from "react";
import {useLiveQuery} from "dexie-react-hooks";
import {Button} from "@/components/ui/button";
import {FolderOpen,Music,Headphones,LibraryBig,ListMusic,ChartNoAxesColumn,Plus,Download,RefreshCw,Search,Tag} from "lucide-react";
import {musicDb} from "../storage/music-db";
import {chooseFolder,scanFolder,importCopies,supportsDirectory} from "../storage/media-library";
import {player} from "../playback/AudioEngine";
import {Player} from "./Player";
import {useActiveTrackId} from "./usePlayer";
import {listeningCsv,rankListening} from "../domain/stats";
import type {Track,Playlist} from "../domain/types";
import {downloadText} from "../../training/ui/download";
const card="rounded-[4px] border border-border bg-card p-4";
const field="min-h-11 w-full rounded-[4px] border border-input bg-card px-3 py-2 text-base";
type Tab="library"|"playlists"|"stats";
const tabs=[{key:"library",label:"Медиатека",Icon:LibraryBig},{key:"playlists",label:"Плейлисты",Icon:ListMusic},{key:"stats",label:"Статистика",Icon:ChartNoAxesColumn}] as const;

function TrackRow({track,queue,playlists}:{track:Track;queue:Track[];playlists:Playlist[]}){
 const activeTrackId=useActiveTrackId();const [edit,setEdit]=useState(false);const [tags,setTags]=useState(track.tags.join(", "));const [mood,setMood]=useState(track.mood);const [addTo,setAddTo]=useState("");
 const [error,setError]=useState("");
 async function save(e:FormEvent){e.preventDefault();try{await musicDb.tracks.update(track.id,{tags:[...new Set(tags.split(",").map(s=>s.trim()).filter(Boolean))],mood:mood.trim()});setEdit(false);}catch(e){setError(String(e));}}
 async function add(){try{await musicDb.transaction("rw",musicDb.playlists,async()=>{const p=await musicDb.playlists.get(addTo);if(p&&!p.trackIds.includes(track.id))await musicDb.playlists.update(p.id,{trackIds:[...p.trackIds,track.id]});});setAddTo("");}catch(e){setError(String(e));}}
 return <article className="border-b border-border last:border-b-0">
 <div className="flex min-h-16 items-center gap-3"><button className="flex min-w-0 flex-1 items-center gap-3 py-3 text-left" aria-label={"Слушать "+track.title} onClick={()=>void player.playTrack(track,queue)}><span className={"flex size-10 shrink-0 items-center justify-center rounded-[4px] "+(activeTrackId===track.id?"bg-primary text-primary-foreground":"bg-muted text-muted-foreground")}><Music size={20}/></span><span className="min-w-0"><span className="block truncate font-medium">{track.title}</span><span className="block truncate text-xs text-muted-foreground">{[track.artist,track.album].filter(Boolean).join(" · ")||"Без метаданных"}</span><span className="block truncate text-xs text-muted-foreground">{[...track.genres,...track.tags,track.mood].filter(Boolean).join(" · ")}</span></span></button><Button variant="ghost" className="size-11 rounded-[4px]" aria-label={"Теги "+track.title} onClick={()=>setEdit(!edit)}><Tag size={18}/></Button></div>
 {edit&&<div className="mb-3 space-y-3 rounded-[4px] bg-muted p-3"><form onSubmit={save} className="space-y-2"><label className="block text-sm">Теги через запятую<input className={field} value={tags} onChange={e=>setTags(e.target.value)}/></label><label className="block text-sm">Настроение<input className={field} value={mood} onChange={e=>setMood(e.target.value)}/></label><Button type="submit" className="min-h-11 rounded-[4px]">Сохранить</Button></form>
 {playlists.length>0&&<div className="flex gap-2"><select aria-label="Плейлист" className={field} value={addTo} onChange={e=>setAddTo(e.target.value)}><option value="">Добавить в плейлист</option>{playlists.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select><Button variant="outline" className="min-h-11 rounded-[4px]" disabled={!addTo} onClick={()=>void add()}><Plus size={18}/></Button></div>}</div>}
 {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
 </article>;
}
export function MusicPage(){
 const tracks=useLiveQuery(()=>musicDb.tracks.orderBy("title").toArray(),[],[]);
 const folders=useLiveQuery(()=>musicDb.folders.toArray(),[],[]);
 const playlists=useLiveQuery(()=>musicDb.playlists.orderBy("name").toArray(),[],[]);
 const listens=useLiveQuery(()=>musicDb.listens.orderBy("startedAt").toArray(),[],[]);
 const [tab,setTab]=useState<Tab>("library");const [search,setSearch]=useState("");const [name,setName]=useState("");const [selectedPlaylist,setSelectedPlaylist]=useState("");
 const [year,setYear]=useState(()=>String(new Date().getFullYear()));const [busy,setBusy]=useState(false);const [progress,setProgress]=useState(0);const [message,setMessage]=useState("");const [error,setError]=useState("");
 const filtered=tracks.filter(t=>[t.title,t.artist,t.album,...t.genres,...t.tags,t.mood].join(" ").toLocaleLowerCase().includes(search.toLocaleLowerCase().trim()));
 const pl=playlists.find(p=>p.id===selectedPlaylist);
 const playlistTracks=pl?.trackIds.flatMap(id=>tracks.filter(t=>t.id===id))??[];
 const yearListens=listens.filter(s=>s.startedAt.startsWith(year));
 const rankings=rankListening(yearListens,tracks).slice(0,10);
 const minutes=Math.floor(yearListens.reduce((n,s)=>n+s.listenedMs,0)/60000);
 async function scan(action:(cb:(n:number)=>void)=>Promise<number>){setBusy(true);setError("");setMessage("");setProgress(0);try{const count=await action(setProgress);setMessage("Обработано треков: "+count);}catch(e){if(!(e instanceof DOMException&&e.name==="AbortError"))setError(e instanceof Error?e.message:String(e));}finally{setBusy(false);}}
 async function createPlaylist(e:FormEvent){e.preventDefault();if(!name.trim())return;const id=crypto.randomUUID();await musicDb.playlists.add({id,name:name.trim(),trackIds:[],createdAt:new Date().toISOString()});setName("");setSelectedPlaylist(id);}
 return <main className="mx-auto max-w-xl space-y-4 px-4 pb-48 pt-5">
 <header className="flex items-center gap-3"><span className="flex size-11 items-center justify-center rounded-[4px] bg-primary text-primary-foreground"><Headphones size={25}/></span><div><p className="text-[11px] uppercase tracking-widest text-muted-foreground">Life · Music</p><h1 className="text-2xl font-semibold">Музыка</h1></div></header>
 {error&&<p role="alert" className="rounded-[4px] border border-destructive bg-error-soft p-3 text-sm text-error-content">{error}</p>}
 {tab==="library"&&<>
 <section className={card+" space-y-3"}><h2 className="text-lg font-semibold">Локальная медиатека</h2><p className="text-sm text-muted-foreground">{tracks.length} треков · файлы остаются на устройстве</p>
  <Button className="min-h-11 w-full rounded-[4px]" disabled={busy||!supportsDirectory()} onClick={()=>void scan(chooseFolder)}><FolderOpen size={19}/>Выбрать папку с музыкой</Button>
  {!supportsDirectory()&&<p className="text-xs text-muted-foreground">Этот браузер не поддерживает выбор папки.</p>}
  <label className="block text-sm font-medium">Импорт файлов (локальные копии)<input type="file" accept="audio/*,.mp3,.m4a,.m4b,.flac,.opus,.ogg,.wav" multiple disabled={busy} className={field+" mt-1"} onChange={e=>{const files=Array.from(e.target.files??[]);if(files.length)void scan(cb=>importCopies(files,cb));}}/></label>
  {folders.map(f=><div key={f.id} className="flex items-center justify-between gap-3 border-t border-border pt-3"><span className="text-sm">{f.name}</span><Button variant="outline" className="min-h-10 rounded-[4px]" disabled={busy} aria-label={"Обновить папку "+f.name} onClick={()=>void scan(cb=>scanFolder(f,cb))}><RefreshCw size={17}/>Обновить</Button></div>)}
  {busy&&<p role="status" className="text-sm">Чтение файлов: {progress}</p>}{message&&<p role="status" className="text-sm text-success">{message}</p>}
 </section>
 <div className="flex items-center gap-2"><Search size={20} className="text-muted-foreground"/><input className={field} aria-label="Поиск музыки" placeholder="Трек, исполнитель, жанр, настроение" value={search} onChange={e=>setSearch(e.target.value)}/></div>
 <section className={card}>{filtered.length===0?<p className="text-sm text-muted-foreground">{tracks.length?"Ничего не найдено":"Добавь папку или файлы, чтобы начать слушать."}</p>:filtered.map(t=><TrackRow key={t.id} track={t} queue={filtered} playlists={playlists}/>)}</section>
 </>}
 {tab==="playlists"&&<>
 <form className={card+" space-y-2"} onSubmit={createPlaylist}><h2 className="text-lg font-semibold">Новый плейлист</h2><div className="flex gap-2"><input className={field} aria-label="Название плейлиста" placeholder="Название" required value={name} onChange={e=>setName(e.target.value)}/><Button className="min-h-11 rounded-[4px]" type="submit"><Plus size={18}/>Создать</Button></div></form>
 <section className={card+" space-y-2"}>{playlists.map(p=><Button variant={selectedPlaylist===p.id?"secondary":"outline"} className="min-h-11 rounded-[4px] w-full justify-start" key={p.id} onClick={()=>setSelectedPlaylist(p.id)}><ListMusic size={18}/>{p.name} · {p.trackIds.length}</Button>)}{playlists.length===0&&<p className="text-sm text-muted-foreground">Создай плейлист. Треки добавляются через кнопку тегов.</p>}</section>
 {pl&&<section className={card}><h2 className="mb-3 font-semibold">{pl.name}</h2>{playlistTracks.length>0&&<Button className="min-h-11 w-full rounded-[4px]" onClick={()=>void player.playTrack(playlistTracks[0],playlistTracks)}>Воспроизвести плейлист</Button>}{playlistTracks.map(t=><div className="flex items-center gap-2" key={t.id}><button className="min-h-12 flex-1 text-left" onClick={()=>void player.playTrack(t,playlistTracks)}>{t.title}</button><Button variant="ghost" aria-label={"Убрать "+t.title+" из плейлиста"} onClick={()=>void musicDb.playlists.update(pl.id,{trackIds:pl.trackIds.filter(id=>id!==t.id)})}>×</Button></div>)}</section>}
 </>}
 {tab==="stats"&&<><section className={card+" space-y-3"}><h2 className="text-lg font-semibold">История прослушиваний</h2><label className="block text-sm">Год<input type="number" min="2000" max="2100" className={field} value={year} onChange={e=>setYear(e.target.value)}/></label><div className="grid grid-cols-2 divide-x divide-border"><div><p className="text-2xl font-semibold">{minutes}</p><p className="text-xs text-muted-foreground">Минут</p></div><div className="pl-4"><p className="text-2xl font-semibold">{yearListens.filter(s=>s.listenedMs>0).length}</p><p className="text-xs text-muted-foreground">Прослушиваний</p></div></div><Button variant="outline" className="min-h-11 w-full rounded-[4px]" onClick={()=>downloadText("listening-"+year+".csv",listeningCsv(yearListens,tracks),"text/csv;charset=utf-8")}><Download size={18}/>Экспорт CSV</Button></section><section className={card}><h2 className="font-semibold">Топ треков по времени</h2>{rankings.length===0?<p className="mt-2 text-sm text-muted-foreground">Пока нет прослушиваний.</p>:rankings.map((r,i)=><div className="flex justify-between gap-2 border-b border-border py-3 text-sm" key={r.id}><span>{i+1}. {r.title} <small className="text-muted-foreground">{r.artist}</small></span><span>{Math.round(r.ms/1000)} с</span></div>)}</section></>}
 <Player/>
 <nav aria-label="Музыкальные разделы" className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card [padding-bottom:env(safe-area-inset-bottom)]"><div className="mx-auto grid max-w-xl grid-cols-3">{tabs.map(({key,label,Icon})=><button key={key} type="button" aria-current={tab===key?"page":undefined} className={"flex min-h-16 flex-col items-center justify-center gap-1 border-t-2 text-xs "+(tab===key?"border-primary bg-brand-soft text-brand":"border-transparent text-muted-foreground")} onClick={()=>setTab(key)}><Icon size={22}/>{label}</button>)}</div></nav>
 </main>;
}
