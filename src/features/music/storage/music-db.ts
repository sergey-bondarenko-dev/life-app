import Dexie,{type EntityTable} from "dexie";
import type {Track,MusicFolder,MusicBlob,Playlist,Listen} from "../domain/types";
export class MusicDatabase extends Dexie {
 tracks!:EntityTable<Track,"id">;
 folders!:EntityTable<MusicFolder,"id">;
 blobs!:EntityTable<MusicBlob,"id">;
 covers!:EntityTable<MusicBlob,"id">;
 playlists!:EntityTable<Playlist,"id">;
 listens!:EntityTable<Listen,"id">;
 constructor(name="life-app-music"){
  super(name);
  this.version(1).stores({tracks:"id,title,artist,album,addedAt",folders:"id",blobs:"id",covers:"id",playlists:"id,name",listens:"id,trackId,startedAt"});
 }
}
export const musicDb=new MusicDatabase();
