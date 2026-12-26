import type {TrackRecord} from "../domain/types";
import {musicDb,type MusicDatabase} from "./music-db";

export function duplicateGroups(records:TrackRecord[]){
 const groups=new Map<string,TrackRecord[]>();
 for(const record of records)if(record.fingerprint){
  const group=groups.get(record.fingerprint)??[];group.push(record);groups.set(record.fingerprint,group);
 }
 return [...groups.values()].filter(group=>group.length>1);
}
/** Only call after user chooses which metadata to retain; preserve all play histories and source handles. */
export async function mergeExactTracks(primaryId:string,otherIds:string[],db:MusicDatabase=musicDb){
 const ids=[...new Set(otherIds.filter(id=>id!==primaryId))];if(!ids.length)return;
 await db.transaction("rw",[db.tracks,db.sources,db.playlists,db.listens],async()=>{
  const primary=await db.tracks.get(primaryId),others=await db.tracks.bulkGet(ids);
  if(!primary?.fingerprint||others.some(row=>!row||row.fingerprint!==primary.fingerprint))throw new Error("Объединять можно только точные копии.");
  const rows=others.filter((row):row is TrackRecord=>!!row);
  await db.tracks.update(primaryId,{tagIds:[...new Set([...primary.tagIds,...rows.flatMap(row=>row.tagIds)])],moodId:primary.moodId??rows.find(row=>row.moodId)?.moodId??null,lyrics:primary.lyrics??rows.find(row=>row.lyrics)?.lyrics});
  const old=new Set(ids);
  await db.sources.where("trackId").anyOf(ids).modify({trackId:primaryId});
  await db.listens.where("trackId").anyOf(ids).modify({trackId:primaryId});
  for(const list of await db.playlists.toArray()){
   if(list.trackIds.some(id=>old.has(id)))await db.playlists.update(list.id,{trackIds:[...new Set(list.trackIds.map(id=>old.has(id)?primaryId:id))]});
  }
  await db.tracks.bulkDelete(ids);
 });
}
