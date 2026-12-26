import {useState} from "react";
import {Button} from "@/components/ui/button";
import {Pencil,X} from "lucide-react";
import {player} from "../playback/AudioEngine";
import {TrackCover} from "./TrackCover";
import {TrackMetadataEditor} from "./TrackMetadataEditor";
import {useActiveTrackId} from "./usePlayer";
import {paletteById} from "../domain/palettes";
import type {Track,Playlist} from "../domain/types";

export function TrackRow({track,queue,playlists,onRemove}:{track:Track;queue:Track[];playlists:Playlist[];onRemove?:()=>void}){
 const activeTrackId=useActiveTrackId();const [edit,setEdit]=useState(false);
 const moodColor=paletteById(track.paletteId)?.swatch;
 return <article className="border-b border-border last:border-b-0">
  <div className="flex min-h-16 items-center gap-2">
   <button className="flex min-w-0 flex-1 items-center gap-3 py-3 text-left" aria-label={"Слушать "+track.title} onClick={()=>void player.playTrack(track,queue)}>
    <TrackCover id={track.coverId} active={activeTrackId===track.id}/>
    <span className="min-w-0 flex-1"><span className={"block truncate font-medium "+(activeTrackId===track.id?"text-brand":"")}>{track.title}</span><span className="block truncate text-xs text-muted-foreground">{[track.artist,track.album].filter(Boolean).join(" · ")||"Без метаданных"}</span><span className="flex min-w-0 items-center gap-1 text-xs text-muted-foreground">{moodColor&&<span style={{backgroundColor:moodColor}} className="size-2 shrink-0 rounded-full"/>}<span className="truncate">{[...track.genres,...track.tags,track.mood].filter(Boolean).join(" · ")}</span></span></span>
   </button>
   <Button variant="ghost" className="size-11 shrink-0 rounded-[4px]" aria-label={"Метаданные "+track.title} onClick={()=>setEdit(true)}><Pencil className="size-5"/></Button>
   {onRemove&&<Button variant="ghost" className="size-11 shrink-0 rounded-[4px]" aria-label={"Убрать "+track.title+" из плейлиста"} onClick={onRemove}><X size={18}/></Button>}
  </div>
  {edit&&<TrackMetadataEditor track={track} playlists={playlists} onClose={()=>setEdit(false)}/>}
 </article>;
}
