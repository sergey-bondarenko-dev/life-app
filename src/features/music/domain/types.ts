export type TrackSource = { type: "folder"; folderId: string; path: string; handle: FileSystemFileHandle } | { type: "copy"; blobId: string };
export interface Track {
 id:string; source:TrackSource; title:string; artist:string; album:string;
 genres:string[]; tags:string[]; mood:string; lyrics?:string; trackNumber?:number; duration:number|null;
 coverId?:string; size:number; modifiedAt:number; addedAt:string;
}
export interface MusicFolder {id:string;name:string;handle:FileSystemDirectoryHandle}
export interface MusicBlob {id:string;blob:Blob}
export interface Playlist {id:string;name:string;trackIds:string[];createdAt:string}
export interface Listen {id:string;trackId:string;startedAt:string;listenedMs:number;completed:boolean;endedAt?:string}
export type RepeatMode="off"|"all"|"one";
