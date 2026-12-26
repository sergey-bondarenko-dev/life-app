import "fake-indexeddb/auto";
import Dexie from "dexie";
import {describe,it,expect} from "vitest";
import {buildSystemPlaylists,pinnedPlaylists,systemPlaylistId} from "../domain/system-playlists";
import {MusicDatabase} from "./music-db";
import {createCatalogEntry,deleteUnusedCatalogEntry,getCatalogs,getLibrary,renameCatalogEntry,saveTrackMetadata} from "./catalog-service";
import {setPlaylistPinned} from "./system-playlist-service";
import type {TrackRecord,TrackSource} from "../domain/types";

describe("system playlists",()=>{
 it("uses catalog ids, effective metadata and live membership without copying tracks",async()=>{
  const db=new MusicDatabase("system-playlists-"+crypto.randomUUID());
  try{
   const genre=await createCatalogEntry("genres","Jazz",undefined,db);
   const otherGenre=await createCatalogEntry("genres","Rock",undefined,db);
   const moods=await db.moods.toArray();const happy=moods.find(m=>m.id==="mood-happy")!,sad=moods.find(m=>m.id==="mood-sad")!;
   const base:TrackRecord={id:"a",embedded:{title:"A",artist:"",album:"",genres:[],duration:20},embeddedGenreIds:[genre.id],overrides:{},tagIds:[],moodId:happy.id,addedAt:"2026-01-01"};
   await db.tracks.bulkPut([base,{...base,id:"b",embedded:{...base.embedded,title:"B"},moodId:sad.id},{...base,id:"unavailable",embedded:{...base.embedded,title:"Missing"}}]);
   const sources:TrackSource[]=[{id:"a-src",trackId:"a",type:"copy",blobId:"a-blob",size:5,modifiedAt:1},{id:"b-src",trackId:"b",type:"copy",blobId:"b-blob",size:5,modifiedAt:1}];
   await db.sources.bulkPut(sources);
   let lists=buildSystemPlaylists(await getLibrary(db),await getCatalogs(db));
   let glad=lists.find(p=>p.catalogId===happy.id)!;const jazz=lists.find(p=>p.catalogId===genre.id)!;
   expect(glad.tracks.map(t=>t.id)).toEqual(["a"]);expect(jazz.tracks.map(t=>t.id)).toEqual(["a","b"]);
   // Empty known values are available in the catalog but never automatically pinned.
   expect(lists.find(p=>p.catalogId===otherGenre.id)?.tracks).toEqual([]);
   expect(await db.systemPlaylistPins.count()).toBe(0);
   await setPlaylistPinned(glad,true,db);await setPlaylistPinned(glad,true,db);await setPlaylistPinned(jazz,true,db);
   expect(await db.systemPlaylistPins.count()).toBe(2);expect(await db.playlists.count()).toBe(0);
   await renameCatalogEntry("moods",happy.id,"Радость","blue",db);
   await saveTrackMetadata("b",{title:"B",artist:"",album:"",genreIds:[otherGenre.id],tagIds:[],moodId:happy.id},db);
   lists=buildSystemPlaylists(await getLibrary(db),await getCatalogs(db));
   glad=lists.find(p=>p.id===systemPlaylistId("mood",happy.id))!;
   expect(glad.name).toBe("Радость");expect(glad.paletteId).toBe("blue");expect(glad.tracks.map(t=>t.id)).toEqual(["a","b"]);
   expect(lists.find(p=>p.id===jazz.id)?.tracks.map(t=>t.id)).toEqual(["a"]);
   expect(pinnedPlaylists(lists,await db.systemPlaylistPins.toArray()).map(p=>p.name)).toEqual(expect.arrayContaining(["Радость","Jazz"]));
   await setPlaylistPinned(glad,false,db);expect(await db.systemPlaylistPins.count()).toBe(1);
   const empty=await createCatalogEntry("moods","Empty","slate",db);
   await setPlaylistPinned({kind:"mood",catalogId:empty.id},true,db);
   await deleteUnusedCatalogEntry("moods",empty.id,db);
   expect(await db.systemPlaylistPins.get(systemPlaylistId("mood",empty.id))).toBeUndefined();
  }finally{await db.delete();}
 });
 it("adds pin storage to the preceding v2 schema without changing existing tracks",async()=>{
  const name="system-v2-"+crypto.randomUUID();const old=new Dexie(name);
  old.version(2).stores({tracks:"id,fingerprint,addedAt",sources:"id,trackId,folderId,fingerprint",tags:"id,&normalizedName,name",genres:"id,&normalizedName,name",moods:"id,&normalizedName,name",folders:"id",blobs:"id",covers:"id",playlists:"id,name",listens:"id,trackId,startedAt"});
  const row:TrackRecord={id:"original",embedded:{title:"Original",artist:"",album:"",genres:[],duration:10},embeddedGenreIds:[],overrides:{title:"Edited"},tagIds:[],moodId:null,addedAt:"2026-01-01"};
  await old.table("tracks").put(row);old.close();
  const db=new MusicDatabase(name);
  try{expect(await db.tracks.get(row.id)).toEqual(row);expect(await db.systemPlaylistPins.count()).toBe(0);}finally{await db.delete();}
 });
});
