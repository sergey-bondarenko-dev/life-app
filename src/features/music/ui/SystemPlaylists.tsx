import {Button} from "@/components/ui/button";
import {ChevronRight,Heart,Music,Pin,PinOff,Search} from "lucide-react";
import {paletteById} from "../domain/palettes";
import {normalizeName} from "../domain/catalog";
import {trackCountLabel,type SystemPlaylist} from "../domain/system-playlists";

type Toggle=(playlist:SystemPlaylist,pinned:boolean)=>void;
export function SystemPinButton({playlist,pinned,onToggle,showLabel=false}:{playlist:SystemPlaylist;pinned:boolean;onToggle:Toggle;showLabel?:boolean}){
 const label=pinned?"Открепить":"Закрепить";
 return <Button variant={pinned?"secondary":"ghost"} className={showLabel?"min-h-11 rounded-[4px]":"size-11 shrink-0 rounded-[4px]"} aria-label={label+" "+playlist.name} aria-pressed={pinned} title={label+" на главной"} onClick={()=>onToggle(playlist,!pinned)}>{pinned?<PinOff className="size-5"/>:<Pin className="size-5"/>}{showLabel?label:null}</Button>;
}
function SystemRow({playlist,pinned,onOpen,onToggle}:{playlist:SystemPlaylist;pinned:boolean;onOpen:(playlist:SystemPlaylist)=>void;onToggle:Toggle}){
 const palette=paletteById(playlist.paletteId);
 return <div className="flex min-w-0 items-center gap-1 border-b border-border px-3 last:border-b-0">
  <button type="button" aria-label={playlist.name} onClick={()=>onOpen(playlist)} className="flex min-h-[72px] min-w-0 flex-1 items-center gap-3 py-3 text-left">
   <span className="flex size-11 shrink-0 items-center justify-center rounded-[4px] border border-border bg-brand-soft text-brand" style={palette?{backgroundColor:palette.soft,color:palette.accent,borderColor:palette.border}:undefined}>{playlist.kind==="mood"?<Heart size={22}/>:<Music size={22}/>}</span>
   <span className="min-w-0 flex-1"><span className="block truncate font-semibold" title={playlist.name}>{playlist.name}</span><span className="block text-xs text-muted-foreground">{playlist.kind==="mood"?"Настроение":"Жанр"} · {trackCountLabel(playlist.tracks.length)}</span></span>
   <ChevronRight className="shrink-0 text-muted-foreground" size={17}/>
  </button>
  <SystemPinButton playlist={playlist} pinned={pinned} onToggle={onToggle}/>
 </div>;
}
export function PinnedSystemPlaylists({playlists,onOpen,onBrowse,onToggle}:{playlists:SystemPlaylist[];onOpen:(playlist:SystemPlaylist)=>void;onBrowse:()=>void;onToggle:Toggle}){
 return <section aria-label="Закреплённые системные плейлисты" className="space-y-2 border-t border-border pt-4">
  <div className="flex min-w-0 items-center justify-between gap-2"><h2 className="min-w-0 text-lg font-semibold">Системные плейлисты</h2><Button variant="ghost" className="min-h-11 shrink-0" aria-label="Все системные плейлисты" onClick={onBrowse}>Все<ChevronRight size={17}/></Button></div>
  {playlists.length?<div className="overflow-hidden rounded-[4px] border border-border bg-card">{playlists.map(item=><SystemRow key={item.id} playlist={item} pinned onOpen={onOpen} onToggle={onToggle}/>)}</div>:<p className="text-sm text-muted-foreground">Закрепи нужные подборки по настроению или жанру.</p>}
 </section>;
}
export function SystemPlaylistBrowser({playlists,pinnedIds,search,onSearch,onOpen,onToggle}:{playlists:SystemPlaylist[];pinnedIds:Set<string>;search:string;onSearch:(value:string)=>void;onOpen:(playlist:SystemPlaylist)=>void;onToggle:Toggle}){
 const query=normalizeName(search);
 const filtered=playlists.filter(p=>normalizeName(p.name).includes(query));
 return <>
  <p className="text-sm text-muted-foreground">Подборки обновляются автоматически по метаданным треков. Закрепи только те, которые хочешь видеть в коллекции.</p>
  <label className="flex items-center gap-2"><Search size={20} className="shrink-0 text-muted-foreground"/><input aria-label="Поиск системных плейлистов" placeholder="Настроение или жанр" className="min-h-11 min-w-0 w-full rounded-[4px] border border-input bg-card px-3 py-2 text-base" value={search} onChange={e=>onSearch(e.target.value)}/></label>
  {(["mood","genre"] as const).map(kind=>{
   const items=filtered.filter(p=>p.kind===kind);
   const title=kind==="mood"?"По настроению":"По жанру";
   return <section key={kind} aria-label={title} className="space-y-2"><h2 className="text-lg font-semibold">{title}</h2>{items.length?<div className="overflow-hidden rounded-[4px] border border-border bg-card">{items.map(item=><SystemRow key={item.id} playlist={item} pinned={pinnedIds.has(item.id)} onToggle={onToggle} onOpen={onOpen}/>)}</div>:<p className="text-sm text-muted-foreground">{query?"Ничего не найдено.":"Пока нет значений в справочнике."}</p>}</section>;
  })}
 </>;
}
