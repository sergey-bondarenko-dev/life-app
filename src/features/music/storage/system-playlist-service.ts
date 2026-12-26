import {systemPlaylistId,type SystemPlaylist} from "../domain/system-playlists";
import {musicDb,type MusicDatabase} from "./music-db";

export async function setPlaylistPinned(playlist:Pick<SystemPlaylist,"kind"|"catalogId">,pinned:boolean,db:MusicDatabase=musicDb){
 const id=systemPlaylistId(playlist.kind,playlist.catalogId);
 const catalog=playlist.kind==="mood"?db.moods:db.genres;
 await db.transaction("rw",catalog,db.systemPlaylistPins,async()=>{
  if(!pinned){await db.systemPlaylistPins.delete(id);return;}
  if(!await catalog.get(playlist.catalogId))throw new Error("Эта подборка больше не существует.");
  if(!await db.systemPlaylistPins.get(id))await db.systemPlaylistPins.add({id,createdAt:new Date().toISOString()});
 });
}
