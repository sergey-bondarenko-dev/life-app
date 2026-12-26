import "fake-indexeddb/auto";
import Dexie from "dexie";
import {describe,it,expect} from "vitest";
import {MusicDatabase} from "./music-db";
import {createCatalogEntry,getLibrary,renameCatalogEntry,saveTrackMetadata} from "./catalog-service";
import {mergeExactTracks,duplicateGroups} from "./duplicates";
import type {LegacyTrack,Listen,Playlist} from "../domain/types";
import {fingerprintBlob} from "../domain/fingerprint";
import {moodPalettes} from "../domain/palettes";

describe("music catalog and identity migration",()=>{
 it("preserves v1 IDs, playlist and listening records, normalizes catalog entries, protects file metadata",async()=>{
  const name="music-migration-"+crypto.randomUUID();
  const old=new Dexie(name);
  old.version(1).stores({tracks:"id,title,artist,album,addedAt",folders:"id",blobs:"id",covers:"id",playlists:"id,name",listens:"id,trackId,startedAt"});
  const legacy:LegacyTrack={id:"old-a",source:{type:"copy",blobId:"blob-a"},title:"Original",artist:"Artist",album:"Album",genres:["Rock"," rock "],tags:["Test"," test "],mood:"Спокойное",lyrics:"Local text",size:5,modifiedAt:1,addedAt:"2026-01-01",duration:20};
  await old.table("tracks").bulkPut([legacy,{...legacy,id:"old-b",source:{type:"copy",blobId:"blob-b"},mood:"Другое"}]);
  await old.table("blobs").bulkPut([{id:"blob-a",blob:new Blob(["exact"])},{id:"blob-b",blob:new Blob(["exact"])}]);
  const list:Playlist={id:"list",name:"Test",trackIds:["old-a","old-b"],createdAt:"2026-01-01"};
  const listen:Listen={id:"listen",trackId:"old-b",startedAt:"2026-01-01",listenedMs:1500,completed:false};
  await old.table("playlists").put(list);await old.table("listens").put(listen);old.close();
  const db=new MusicDatabase(name);
  try{
   const rows=await getLibrary(db);expect(rows.map(t=>t.id).sort()).toEqual(["old-a","old-b"]);
   expect(rows.find(t=>t.id==="old-a")?.lyrics).toBe("Local text");
   expect(rows[0].tags).toEqual(["Test"]);expect(rows[0].genres).toEqual(["Rock"]);
   expect(rows[0].tagIds).toEqual(rows[1].tagIds);
   expect((await db.tags.toArray())).toHaveLength(1);
   expect((await db.genres.toArray())).toHaveLength(1);
   expect(await db.sources.count()).toBe(2);
   expect(await db.playlists.get("list")).toEqual(list);
   expect(await db.listens.get("listen")).toEqual(listen);
   const calm=await db.moods.where("normalizedName").equals("спокойное").first();expect(calm?.paletteId).toBe("blue");
   const tag=await createCatalogEntry("tags"," TEST ",undefined,db);expect(tag.id).toBe(rows[0].tagIds[0]);
   await renameCatalogEntry("tags",tag.id,"Renamed",undefined,db);
   expect((await getLibrary(db)).every(row=>row.tags.join()==="Renamed")).toBe(true);
   const another=await createCatalogEntry("tags","Something",undefined,db);
   await expect(renameCatalogEntry("tags",another.id,"renamed",undefined,db)).rejects.toThrow("уже есть");
   await saveTrackMetadata("old-a",{title:"Edited",artist:"",album:"Album",genreIds:[],tagIds:[tag.id],moodId:calm!.id},db);
   const stored=await db.tracks.get("old-a");expect(stored?.embedded.title).toBe("Original");expect(stored?.overrides).toEqual({title:"Edited",artist:"",genreIds:[]});
   const edited=(await getLibrary(db)).find(t=>t.id==="old-a");expect(edited?.title).toBe("Edited");expect(edited?.genres).toEqual([]);expect(edited?.artist).toBe("");
   const fp=await fingerprintBlob(new Blob(["exact"]));
   await db.tracks.update("old-a",{fingerprint:fp});await db.tracks.update("old-b",{fingerprint:fp});
   expect(duplicateGroups(await db.tracks.toArray())).toHaveLength(1);
   await mergeExactTracks("old-a",["old-b"],db);
   expect(await db.tracks.count()).toBe(1);expect(await db.sources.where("trackId").equals("old-a").count()).toBe(2);
   expect((await db.playlists.get("list"))?.trackIds).toEqual(["old-a"]);
   expect((await db.listens.get("listen"))?.trackId).toBe("old-a");
   expect(await db.blobs.count()).toBe(2);
  }finally{db.close();await Dexie.delete(name);}
 });
 it("hashes exact bytes independent of names, distinguishes different bytes",async()=>{
  const a=new Blob(["same audio"]),b=new Blob(["same audio"]),c=new Blob(["different audio"]);
  expect(await fingerprintBlob(a)).toBe(await fingerprintBlob(b));expect(await fingerprintBlob(a)).not.toBe(await fingerprintBlob(c));
 });
 it("starts a fresh database with only the suggested mood catalog",async()=>{
  const db=new MusicDatabase("music-new-"+crypto.randomUUID());
  try{expect(await db.moods.count()).toBe(6);expect(await db.tracks.count()).toBe(0);expect(await db.tags.count()).toBe(0);}finally{await db.delete();}
 });
});
function linear(hex:string){const c=hex.match(/.{2}/g)!.slice(0,3).map(v=>parseInt(v,16)/255).map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4);return c[0]*.2126+c[1]*.7152+c[2]*.0722;}
function contrast(a:string,b:string){const values=[linear(a.slice(1)),linear(b.slice(1))].sort((a,b)=>b-a);return (values[0]+.05)/(values[1]+.05);}
it("curated mood palettes maintain readable text and buttons",()=>{
 for(const p of moodPalettes){
  expect(contrast(p.text,p.background),p.id).toBeGreaterThanOrEqual(4.5);
  expect(contrast(p.muted,p.background),p.id).toBeGreaterThanOrEqual(4.5);
  expect(contrast("#ffffff",p.accent),p.id).toBeGreaterThanOrEqual(4.5);
 }
});
