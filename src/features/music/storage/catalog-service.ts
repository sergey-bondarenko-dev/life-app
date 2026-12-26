import type {CatalogKind,Catalogs,MoodEntry,TrackRecord} from "../domain/types";
import type {PaletteId} from "../domain/palettes";
import {paletteById} from "../domain/palettes";
import {buildOverrides,catalogEntry,normalizeName,resolveTrack} from "../domain/catalog";
import {musicDb,type MusicDatabase} from "./music-db";
import {systemPlaylistId} from "../domain/system-playlists";

export async function getCatalogs(db=musicDb):Promise<Catalogs>{
 const [tags,genres,moods]=await Promise.all([db.tags.orderBy("name").toArray(),db.genres.orderBy("name").toArray(),db.moods.orderBy("name").toArray()]);
 return {tags,genres,moods};
}
export async function getLibrary(db=musicDb){
 const [records,catalogs,sources]=await Promise.all([db.tracks.toArray(),getCatalogs(db),db.sources.toArray()]);
 const count=new Map<string,number>();for(const source of sources)count.set(source.trackId,(count.get(source.trackId)??0)+1);
 return records.map(row=>resolveTrack(row,catalogs,count.get(row.id)??0)).sort((a,b)=>a.title.localeCompare(b.title,"ru"));
}
export async function getTrack(id:string,db=musicDb){
 const [row,catalogs,count]=await Promise.all([db.tracks.get(id),getCatalogs(db),db.sources.where("trackId").equals(id).count()]);
 return row?resolveTrack(row,catalogs,count):undefined;
}
function table(db:MusicDatabase,kind:CatalogKind){return kind==="moods"?db.moods:kind==="genres"?db.genres:db.tags;}
/** Call inside the same transaction when importing embedded genres. */
export async function ensureGenre(name:string,db=musicDb){
 const normalized=normalizeName(name);if(!normalized)return undefined;
 const existing=await db.genres.where("normalizedName").equals(normalized).first();if(existing)return existing.id;
 const entry=catalogEntry(name);await db.genres.add(entry);return entry.id;
}
export async function createCatalogEntry(kind:CatalogKind,name:string,paletteId:PaletteId="slate",db=musicDb){
 const entry=catalogEntry(name);const t=table(db,kind);
 return db.transaction("rw",t,async()=>{
  const existing=await t.where("normalizedName").equals(entry.normalizedName).first();if(existing)return existing;
  if(kind==="moods"){
   if(!paletteById(paletteId))throw new Error("Выбери цветовую тему.");
   const mood:MoodEntry={...entry,paletteId};await db.moods.add(mood);return mood;
  }
  await (kind==="genres"?db.genres:db.tags).add(entry);return entry;
 });
}
export async function renameCatalogEntry(kind:CatalogKind,id:string,name:string,paletteId?:PaletteId,db=musicDb){
 const entry=catalogEntry(name,id),t=table(db,kind);
 await db.transaction("rw",t,async()=>{
  const collision=await t.where("normalizedName").equals(entry.normalizedName).first();
  if(collision&&collision.id!==id)throw new Error("Такое название уже есть в справочнике.");
  if(kind==="moods"){
   const old=await db.moods.get(id);if(!old)throw new Error("Настроение не найдено.");
   const palette=paletteId??old.paletteId;if(!paletteById(palette))throw new Error("Выбери цветовую тему.");
   await db.moods.put({...entry,paletteId:palette});
  }else await (kind==="genres"?db.genres:db.tags).put(entry);
 });
}
export async function deleteUnusedCatalogEntry(kind:CatalogKind,id:string,db=musicDb){
 const t=table(db,kind);
 await db.transaction("rw",t,db.tracks,db.systemPlaylistPins,async()=>{
  const used=await db.tracks.filter(row=>kind==="moods"?row.moodId===id:kind==="tags"?row.tagIds.includes(id):row.embeddedGenreIds.includes(id)||!!row.overrides.genreIds?.includes(id)).first();
  if(used)throw new Error("Эта запись используется треками. Сначала сними назначение.");
  await t.delete(id);
  if(kind!=="tags")await db.systemPlaylistPins.delete(systemPlaylistId(kind==="moods"?"mood":"genre",id));
 });
}
export interface MetadataInput {title:string;artist:string;album:string;genreIds:string[];tagIds:string[];moodId:string|null}
export async function saveTrackMetadata(id:string,input:MetadataInput,db=musicDb){
 await db.transaction("rw",db.tracks,db.tags,db.genres,db.moods,async()=>{
  const row=await db.tracks.get(id);if(!row)throw new Error("Трек не найден.");
  const tagIds=[...new Set(input.tagIds)],genreIds=[...new Set(input.genreIds)];
  const [tags,genres,mood]=await Promise.all([db.tags.bulkGet(tagIds),db.genres.bulkGet(genreIds),input.moodId?db.moods.get(input.moodId):undefined]);
  if(tags.some(x=>!x)||genres.some(x=>!x)||(input.moodId&&!mood))throw new Error("Справочник изменился. Открой редактор заново.");
  const patch:Partial<TrackRecord>={overrides:buildOverrides(row,{...input,genreIds}),tagIds,moodId:input.moodId};
  await db.tracks.update(id,patch);
 });
}
