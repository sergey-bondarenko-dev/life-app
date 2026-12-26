import type {Catalogs,Track} from "./types";
import type {PaletteId} from "./palettes";

export type SystemPlaylistKind="mood"|"genre";
export interface SystemPlaylist {id:string;kind:SystemPlaylistKind;catalogId:string;name:string;tracks:Track[];paletteId?:PaletteId}
export interface SystemPlaylistPin {id:string;createdAt:string}
export function systemPlaylistId(kind:SystemPlaylistKind,catalogId:string){return "system:"+kind+":"+catalogId;}

export function buildSystemPlaylists(tracks:Track[],catalogs:Catalogs):SystemPlaylist[]{
 const moods=new Map<string,Track[]>(),genres=new Map<string,Track[]>();
 function add(map:Map<string,Track[]>,id:string,track:Track){const items=map.get(id)??[];items.push(track);map.set(id,items);}
 for(const track of tracks){
  if(track.sourceCount===0)continue;
  if(track.moodId)add(moods,track.moodId,track);
  for(const id of new Set(track.genreIds))add(genres,id,track);
 }
 return [
  ...catalogs.moods.map(m=>({id:systemPlaylistId("mood",m.id),kind:"mood" as const,catalogId:m.id,name:m.name,paletteId:m.paletteId,tracks:moods.get(m.id)??[]})),
  ...catalogs.genres.map(g=>({id:systemPlaylistId("genre",g.id),kind:"genre" as const,catalogId:g.id,name:g.name,tracks:genres.get(g.id)??[]})),
 ];
}
export function pinnedPlaylists(playlists:SystemPlaylist[],pins:SystemPlaylistPin[]){
 const byId=new Map(playlists.map(item=>[item.id,item]));
 return [...pins].sort((a,b)=>a.createdAt.localeCompare(b.createdAt)).flatMap(pin=>{const item=byId.get(pin.id);return item?[item]:[];});
}
const trackPluralRules=new Intl.PluralRules("ru");
export function trackCountLabel(count:number){
 const form=trackPluralRules.select(count);
 return count+" "+(form==="one"?"трек":form==="few"?"трека":"треков");
}
