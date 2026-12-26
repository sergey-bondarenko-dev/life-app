import Dexie,{type EntityTable,type Transaction} from "dexie";
import type {TrackRecord,TrackSource,LegacyTrack,MusicFolder,MusicBlob,Playlist,Listen,CatalogEntry,MoodEntry} from "../domain/types";
import {catalogEntry,normalizeName} from "../domain/catalog";
import {starterMoods} from "../domain/palettes";
import type {SystemPlaylistPin} from "../domain/system-playlists";

const initialMoods=()=>starterMoods.map(m=>({...m,normalizedName:normalizeName(m.name)}));
async function migrateCatalogs(tx:Transaction){
 const tags=new Map<string,CatalogEntry>(),genres=new Map<string,CatalogEntry>();
 const moods=new Map(initialMoods().map(m=>[m.normalizedName,m] as [string,MoodEntry]));
 function resolve(entries:Map<string,CatalogEntry>,names:string[]){
  return [...new Set(names.flatMap(name=>{
   const normalized=normalizeName(name);if(!normalized)return [];
   let entry=entries.get(normalized);
   if(!entry){entry=catalogEntry(name);entries.set(normalized,entry);}
   return [entry.id];
  }))];
 }
 const old=await tx.table<LegacyTrack>("tracks").toArray();
 for(const track of old){
  const normalized=normalizeName(track.mood??"");let mood=moods.get(normalized);
  if(normalized&&!mood){mood={...catalogEntry(track.mood),paletteId:"slate"};moods.set(normalized,mood);}
  const embedded={title:track.title,artist:track.artist,album:track.album,genres:track.genres??[],duration:track.duration,trackNumber:track.trackNumber,coverId:track.coverId};
  const record:TrackRecord={id:track.id,embedded,overrides:{},embeddedGenreIds:resolve(genres,embedded.genres),tagIds:resolve(tags,track.tags??[]),moodId:mood?.id??null,lyrics:track.lyrics,addedAt:track.addedAt};
  await tx.table<TrackRecord>("tracks").put(record);
  const source:TrackSource={...track.source,id:track.id,trackId:track.id,size:track.size,modifiedAt:track.modifiedAt};
  await tx.table<TrackSource>("sources").put(source);
 }
 await tx.table<CatalogEntry>("tags").bulkPut([...tags.values()]);
 await tx.table<CatalogEntry>("genres").bulkPut([...genres.values()]);
 await tx.table<MoodEntry>("moods").bulkPut([...moods.values()]);
}
export class MusicDatabase extends Dexie {
 tracks!:EntityTable<TrackRecord,"id">;
 sources!:EntityTable<TrackSource,"id">;
 tags!:EntityTable<CatalogEntry,"id">;
 genres!:EntityTable<CatalogEntry,"id">;
 moods!:EntityTable<MoodEntry,"id">;
 folders!:EntityTable<MusicFolder,"id">;
 blobs!:EntityTable<MusicBlob,"id">;
 covers!:EntityTable<MusicBlob,"id">;
 playlists!:EntityTable<Playlist,"id">;
 systemPlaylistPins!:EntityTable<SystemPlaylistPin,"id">;
 listens!:EntityTable<Listen,"id">;
 constructor(name="life-app-music"){
  super(name);
  this.version(1).stores({tracks:"id,title,artist,album,addedAt",folders:"id",blobs:"id",covers:"id",playlists:"id,name",listens:"id,trackId,startedAt"});
  this.version(2).stores({tracks:"id,fingerprint,addedAt",sources:"id,trackId,folderId,fingerprint",tags:"id,&normalizedName,name",genres:"id,&normalizedName,name",moods:"id,&normalizedName,name",folders:"id",blobs:"id",covers:"id",playlists:"id,name",listens:"id,trackId,startedAt"}).upgrade(migrateCatalogs);
  this.version(3).stores({systemPlaylistPins:"id,createdAt"});
  this.on("populate",tx=>tx.table<MoodEntry>("moods").bulkPut(initialMoods()));
 }
}
export const musicDb=new MusicDatabase();
