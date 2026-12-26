import {useEffect,useState,type FormEvent} from "react";
import {useLiveQuery} from "dexie-react-hooks";
import {Button} from "@/components/ui/button";
import {Headphones,LibraryBig,ListMusic,ChartNoAxesColumn,Settings,Plus,Download,Search,ChevronRight,ArrowLeft,Play,Music} from "lucide-react";
import {musicDb} from "../storage/music-db";
import {player} from "../playback/AudioEngine";
import {Player} from "./Player";
import {TrackCover} from "./TrackCover";
import {TrackRow} from "./TrackRow";
import {MusicSources,type ScanAction} from "./MusicSources";
import {getLibrary,getCatalogs} from "../storage/catalog-service";
import {buildSystemPlaylists,pinnedPlaylists,trackCountLabel,type SystemPlaylist} from "../domain/system-playlists";
import {setPlaylistPinned} from "../storage/system-playlist-service";
import {PinnedSystemPlaylists,SystemPlaylistBrowser,SystemPinButton} from "./SystemPlaylists";
import {indexLegacySources} from "../storage/media-library";
import {CatalogSettings} from "./Catalogs";
import {DuplicateSettings} from "./DuplicateSettings";
import {useActiveTrackId} from "./usePlayer";
import {listeningCsv,rankListening} from "../domain/stats";
import type {Track,Playlist} from "../domain/types";
import {downloadText} from "../../training/ui/download";

const card="rounded-[4px] border border-border bg-card p-4";
const field="min-h-11 w-full rounded-[4px] border border-input bg-card px-3 py-2 text-base";
type Tab="collection"|"stats"|"settings";
const tabs=[{key:"collection",label:"Коллекция",Icon:LibraryBig},{key:"stats",label:"Статистика",Icon:ChartNoAxesColumn},{key:"settings",label:"Настройки",Icon:Settings}] as const;
const ALL_TRACKS="all";
function matchesTrack(track:Track,search:string){return [track.title,track.artist,track.album,...track.genres,...track.tags,track.mood].join(" ").toLocaleLowerCase().includes(search.toLocaleLowerCase().trim());}
function PlaylistTile({name,count,coverId,all=false,onOpen}:{name:string;count:number;coverId?:string;all?:boolean;onOpen:()=>void}){
 return <button aria-label={name} onClick={onOpen} className="flex min-h-[76px] w-full min-w-0 items-center gap-3 border-b border-border px-3 py-3 text-left last:border-b-0 hover:bg-muted">
  {all?<span className="flex size-12 shrink-0 items-center justify-center rounded-[4px] bg-primary text-primary-foreground"><Music size={25}/></span>:coverId?<TrackCover id={coverId}/>:<span className="flex size-12 shrink-0 items-center justify-center rounded-[4px] border border-border bg-brand-soft text-brand"><ListMusic size={23}/></span>}
  <span className="min-w-0 flex-1"><span className="block truncate font-semibold" title={name}>{name}</span><span className="block text-sm text-muted-foreground">{trackCountLabel(count)}</span></span>
  <ChevronRight className="shrink-0 text-muted-foreground" size={20}/>
 </button>;
}
function SearchField({search,onSearch}:{search:string;onSearch:(value:string)=>void}){
 return <div className="flex items-center gap-2"><Search size={20} className="shrink-0 text-muted-foreground"/><input className={field+" min-w-0"} aria-label="Поиск музыки" placeholder="Трек, исполнитель, жанр, настроение" value={search} onChange={e=>onSearch(e.target.value)}/></div>;
}
export function MusicPage(){
 const hasActiveTrack=!!useActiveTrackId();
 const loadedTracks=useLiveQuery(()=>getLibrary(),[]);
 const loadedFolders=useLiveQuery(()=>musicDb.folders.toArray(),[]);
 const loadedPlaylists=useLiveQuery(()=>musicDb.playlists.orderBy("name").toArray(),[]);
 const loadedCatalogs=useLiveQuery(()=>getCatalogs(),[]);
 const loadedPins=useLiveQuery(()=>musicDb.systemPlaylistPins.toArray(),[]);
 const listens=useLiveQuery(()=>musicDb.listens.orderBy("startedAt").toArray(),[],[]);
 const allTracks=loadedTracks??[];
 const tracks=allTracks.filter(t=>t.sourceCount>0),folders=loadedFolders??[],playlists=loadedPlaylists??[];
 useEffect(()=>{void indexLegacySources().catch(()=>undefined);},[]);
 useEffect(()=>{if(loadedTracks)player.syncLibrary(loadedTracks);},[loadedTracks]);
 const ready=loadedTracks!==undefined&&loadedFolders!==undefined&&loadedPlaylists!==undefined&&loadedCatalogs!==undefined&&loadedPins!==undefined;
 const hasSource=folders.length>0||tracks.length>0;
 const [tab,setTab]=useState<Tab>("collection");
 const [selected,setSelected]=useState<string|null>(null);
 const [browseSystem,setBrowseSystem]=useState(false);
 const [systemSearch,setSystemSearch]=useState("");
 const [search,setSearch]=useState("");
 const [creating,setCreating]=useState(false);
 const [name,setName]=useState("");
 const [adding,setAdding]=useState(false);
 const [picked,setPicked]=useState<string[]>([]);
 const [year,setYear]=useState(()=>String(new Date().getFullYear()));
 const [busy,setBusy]=useState(false);const [progress,setProgress]=useState(0);const [message,setMessage]=useState("");const [error,setError]=useState("");
 const trackById=new Map(tracks.map(track=>[track.id,track]));
 const listTracks=(playlist:Playlist)=>playlist.trackIds.flatMap(id=>{const item=trackById.get(id);return item?[item]:[];});
 const systemLists=buildSystemPlaylists(tracks,loadedCatalogs??{moods:[],genres:[],tags:[]});
 const pins=loadedPins??[];const pinned=pinnedPlaylists(systemLists,pins);const pinnedIds=new Set(pins.map(pin=>pin.id));
 const selectedSystem=systemLists.find(item=>item.id===selected);
 const playlist=playlists.find(p=>p.id===selected);
 const selectedTracks=selected===ALL_TRACKS?tracks:playlist?listTracks(playlist):selectedSystem?.tracks??[];
 const filtered=selectedTracks.filter(t=>matchesTrack(t,search));
 const available=playlist?tracks.filter(t=>!playlist.trackIds.includes(t.id)&&matchesTrack(t,search)):[];
 const yearListens=listens.filter(s=>s.startedAt.startsWith(year));
 const rankings=rankListening(yearListens,allTracks).slice(0,10);
 const minutes=Math.floor(yearListens.reduce((n,s)=>n+s.listenedMs,0)/60000);
 const title=tab==="settings"?"Настройки музыки":tab==="stats"?"Статистика":selected===ALL_TRACKS?"Вся музыка":playlist?.name??selectedSystem?.name??(browseSystem?"Системные плейлисты":"Коллекция");
 function openList(id:string|null){setSelected(id);setSearch("");setAdding(false);setPicked([]);setCreating(false);window.scrollTo(0,0);}
 function changeTab(next:Tab){setTab(next);setMessage("");setError("");setBrowseSystem(false);setSystemSearch("");openList(null);}
 function goBack(){if(selected!==null){openList(null);return;}setBrowseSystem(false);setSystemSearch("");window.scrollTo(0,0);}
 function openSystemBrowser(){openList(null);setBrowseSystem(true);}
 async function togglePin(item:SystemPlaylist,next:boolean){try{setError("");await setPlaylistPinned(item,next);}catch(e){setError(String(e));}}
 async function scan(action:ScanAction){
  setBusy(true);setError("");setMessage("");setProgress(0);
  try{const count=await action(setProgress);setMessage("Обработано треков: "+count);}
  catch(e){if(!(e instanceof DOMException&&e.name==="AbortError"))setError(e instanceof Error?e.message:String(e));}
  finally{setBusy(false);}
 }
 async function createPlaylist(e:FormEvent){
  e.preventDefault();if(!name.trim())return;
  try{const id=crypto.randomUUID();await musicDb.playlists.add({id,name:name.trim(),trackIds:[],createdAt:new Date().toISOString()});setName("");openList(id);}catch(e){setError(String(e));}
 }
 async function updatePlaylist(id:string,update:(ids:string[])=>string[]){
  try{await musicDb.transaction("rw",musicDb.playlists,async()=>{const p=await musicDb.playlists.get(id);if(p)await musicDb.playlists.update(id,{trackIds:update(p.trackIds)});});return true;}catch(e){setError(String(e));return false;}
 }
 async function addPicked(){
  if(!playlist||!picked.length)return;
  if(await updatePlaylist(playlist.id,ids=>[...new Set([...ids,...picked])])){setAdding(false);setPicked([]);setSearch("");}
 }
 return <main className={"mx-auto max-w-xl space-y-4 px-4 pt-5 "+(hasActiveTrack?"pb-[calc(140px+env(safe-area-inset-bottom))]":"pb-[calc(64px+env(safe-area-inset-bottom))]")}>
  <header className="flex min-w-0 items-center gap-3">
   {tab==="collection"&&(selected!==null||browseSystem)?<Button variant="ghost" aria-label={selected!==null&&browseSystem?"Назад к системным плейлистам":"Назад к коллекции"} className="size-11 shrink-0 rounded-[4px]" onClick={goBack}><ArrowLeft className="size-6"/></Button>:<span className="flex size-11 shrink-0 items-center justify-center rounded-[4px] bg-primary text-primary-foreground"><Headphones size={25}/></span>}
   <div className="min-w-0 flex-1"><p className="text-[11px] uppercase tracking-widest text-muted-foreground">Life · Music</p><h1 className="truncate text-2xl font-semibold" title={title}>{title}</h1></div>
  </header>
  {error&&<p role="alert" className="rounded-[4px] border border-destructive bg-error-soft p-3 text-sm text-error-content">{error}</p>}
  {busy&&<p role="status" className="text-sm text-muted-foreground">Чтение файлов: {progress}</p>}
  {message&&<p role="status" className="text-sm text-success">{message}</p>}
  {tab==="collection"&&(!ready?<p role="status" className="py-4 text-sm text-muted-foreground">Загрузка коллекции…</p>:!hasSource?<MusicSources folders={folders} busy={busy} initial onScan={action=>void scan(action)}/>:selected===null&&browseSystem?<SystemPlaylistBrowser playlists={systemLists} pinnedIds={pinnedIds} search={systemSearch} onSearch={setSystemSearch} onOpen={item=>openList(item.id)} onToggle={(item,next)=>void togglePin(item,next)}/>:selected===null?<>
   <section aria-label="Плейлисты" className="overflow-hidden rounded-[4px] border border-border bg-card">
    <PlaylistTile name="Вся музыка" count={tracks.length} all onOpen={()=>openList(ALL_TRACKS)}/>
    {playlists.map(p=><PlaylistTile key={p.id} name={p.name} count={listTracks(p).length} coverId={listTracks(p).find(t=>t.coverId)?.coverId} onOpen={()=>openList(p.id)}/>)}
   </section>
   {creating?<form className={card+" space-y-3"} onSubmit={createPlaylist}>
    <h2 className="font-semibold">Новый плейлист</h2><input className={field} aria-label="Название плейлиста" placeholder="Название" required autoFocus value={name} onChange={e=>setName(e.target.value)}/>
    <div className="flex gap-2"><Button className="min-h-11 flex-1 rounded-[4px]" type="submit">Создать</Button><Button variant="outline" className="min-h-11 rounded-[4px]" type="button" onClick={()=>{setCreating(false);setName("");}}>Отмена</Button></div>
   </form>:<Button variant="outline" className="min-h-12 w-full rounded-[4px]" onClick={()=>setCreating(true)}><Plus className="size-5"/>Создать плейлист</Button>}
   <PinnedSystemPlaylists playlists={pinned} onOpen={item=>openList(item.id)} onBrowse={openSystemBrowser} onToggle={(item,next)=>void togglePin(item,next)}/>
  </>:selected===ALL_TRACKS||playlist||selectedSystem?<>
   {adding&&playlist?<section className="space-y-3" aria-label="Добавление треков">
    <div className="flex items-center justify-between gap-2"><h2 className="font-semibold">Выбери треки</h2><Button variant="ghost" className="min-h-11" onClick={()=>{setAdding(false);setPicked([]);setSearch("");}}>Отмена</Button></div>
    <SearchField search={search} onSearch={setSearch}/>
    <section className={card}>{available.length?available.map(t=><label key={t.id} className="flex min-h-16 items-center gap-3 border-b border-border py-2 last:border-b-0"><input type="checkbox" className="size-5 shrink-0 accent-primary" checked={picked.includes(t.id)} onChange={e=>setPicked(old=>e.target.checked?[...old,t.id]:old.filter(id=>id!==t.id))}/><TrackCover id={t.coverId}/><span className="min-w-0 flex-1"><span className="block truncate font-medium">{t.title}</span><span className="block truncate text-xs text-muted-foreground">{t.artist||"Без метаданных"}</span></span></label>):<p className="text-sm text-muted-foreground">Нет треков для добавления.</p>}</section>
    <Button className="min-h-11 w-full rounded-[4px]" disabled={!picked.length} onClick={()=>void addPicked()}>Добавить ({picked.length})</Button>
   </section>:<>
    <div className="flex min-w-0 flex-wrap items-center justify-between gap-2"><p className="text-sm text-muted-foreground">{selectedSystem?(selectedSystem.kind==="mood"?"Настроение · ":"Жанр · "):""}{trackCountLabel(selectedTracks.length)}</p>{selectedSystem&&<SystemPinButton playlist={selectedSystem} pinned={pinnedIds.has(selectedSystem.id)} showLabel onToggle={(item,next)=>void togglePin(item,next)}/>}{playlist&&<Button variant="outline" className="min-h-11 rounded-[4px]" onClick={()=>{setAdding(true);setPicked([]);setSearch("");}}><Plus size={18}/>Добавить треки</Button>}</div>
    {!!selectedTracks.length&&<Button className="min-h-11 w-full rounded-[4px]" onClick={()=>void player.playTrack(selectedTracks[0],selectedTracks)}><Play className="size-5"/>Воспроизвести плейлист</Button>}
    {!!selectedTracks.length&&<SearchField search={search} onSearch={setSearch}/>}
    <section className={card}>{filtered.length===0?<p className="text-sm text-muted-foreground">{search?"Ничего не найдено":playlist?"В этом плейлисте пока нет треков.":selectedSystem?"Пока нет треков с этим "+(selectedSystem.kind==="mood"?"настроением.":"жанром."):"В подключённых папках пока нет музыки."}</p>:filtered.map(t=><TrackRow key={t.id} track={t} queue={filtered} playlists={playlists} onRemove={playlist?()=>void updatePlaylist(playlist.id,ids=>ids.filter(id=>id!==t.id)):undefined}/>)}</section>
    {selected===ALL_TRACKS&&!selectedTracks.length&&<Button variant="outline" className="min-h-11 w-full rounded-[4px]" onClick={()=>changeTab("settings")}>Открыть настройки источников</Button>}
   </>}
  </>:<Button variant="outline" onClick={()=>openList(null)}>Назад к коллекции</Button>)}
  {tab==="settings"&&<><MusicSources folders={folders} busy={busy} onScan={action=>void scan(action)}/><CatalogSettings/><DuplicateSettings tracks={allTracks}/></>}
  {tab==="stats"&&<><section className={card+" space-y-3"}><h2 className="text-lg font-semibold">История прослушиваний</h2><label className="block text-sm">Год<input type="number" min="2000" max="2100" className={field} value={year} onChange={e=>setYear(e.target.value)}/></label><div className="grid grid-cols-2 divide-x divide-border"><div><p className="text-2xl font-semibold">{minutes}</p><p className="text-xs text-muted-foreground">Минут</p></div><div className="pl-4"><p className="text-2xl font-semibold">{yearListens.filter(s=>s.listenedMs>0).length}</p><p className="text-xs text-muted-foreground">Прослушиваний</p></div></div><Button variant="outline" className="min-h-11 w-full rounded-[4px]" onClick={()=>downloadText("listening-"+year+".csv",listeningCsv(yearListens,allTracks),"text/csv;charset=utf-8")}><Download size={18}/>Экспорт CSV</Button></section><section className={card}><h2 className="font-semibold">Топ треков по времени</h2>{rankings.length===0?<p className="mt-2 text-sm text-muted-foreground">Пока нет прослушиваний.</p>:rankings.map((r,i)=><div className="flex min-w-0 items-start justify-between gap-2 border-b border-border py-3 text-sm" key={r.id}><span className="min-w-0 flex-1 truncate" title={[r.title,r.artist].filter(Boolean).join(" · ")}>{i+1}. {r.title} <small className="text-muted-foreground">{r.artist}</small></span><span className="shrink-0 whitespace-nowrap tabular-nums">{Math.round(r.ms/1000)} с</span></div>)}</section></>}
  <div className="music-dock bg-card shadow-[var(--wpds-shadow-surface)]">
   <div className="mx-auto max-w-xl">
    <Player/>
    <nav aria-label="Музыкальные разделы" className="grid grid-cols-3 border-t border-border">{tabs.map(({key,label,Icon})=><button key={key} type="button" aria-label={label} title={label} aria-current={tab===key?"page":undefined} className={"flex min-h-14 items-center justify-center border-t-2 "+(tab===key?"border-primary bg-brand-soft text-brand":"border-transparent text-muted-foreground")} onClick={()=>changeTab(key)}><Icon size={25}/></button>)}</nav>
   </div>
  </div>
 </main>;
}
