import type {Listen,Track} from "./types";
const cell=(v:string|number|undefined)=>'"'+String(v??"").replaceAll('"','""')+'"';
export function listeningCsv(listens:Listen[],tracks:Track[]):string{
 const map=new Map(tracks.map(t=>[t.id,t]));
 return ["id,track_id,started_at,listened_ms,completed,title,artist,album,genres,mood,tags",...listens.map(s=>{const t=map.get(s.trackId);return [s.id,s.trackId,s.startedAt,s.listenedMs,s.completed?1:0,t?.title,t?.artist,t?.album,t?.genres.join("|"),t?.mood,t?.tags.join("|")].map(cell).join(",");})].join("\r\n");
}
export function rankListening(listens:Listen[],tracks:Track[]){
 const map=new Map(tracks.map(t=>[t.id,t]));const totals=new Map<string,number>();
 for(const s of listens){totals.set(s.trackId,(totals.get(s.trackId)??0)+s.listenedMs);}
 return [...totals].sort((a,b)=>b[1]-a[1]).map(([id,ms])=>({id,ms,title:map.get(id)?.title??id,artist:map.get(id)?.artist??""}));
}
