import type {Track,MusicFolder,TrackSource} from "../domain/types";
import {musicDb} from "./music-db";
type PermissionHandle=FileSystemHandle & {queryPermission?(o:{mode:"read"}):Promise<PermissionState>;requestPermission?(o:{mode:"read"}):Promise<PermissionState>};
type DirectoryHandle=FileSystemDirectoryHandle & {entries():AsyncIterableIterator<[string,FileSystemHandle]>};
type PickerWindow=Window & {showDirectoryPicker?(options:{mode:"read"}):Promise<FileSystemDirectoryHandle>};
const extensions=/\.(mp3|m4a|m4b|aac|ogg|opus|flac|wav|webm|mp4)$/i;
export const supportsDirectory=()=>typeof (window as PickerWindow).showDirectoryPicker==="function";
export async function ensureReadPermission(handle:FileSystemHandle, interactive:boolean){
 const h=handle as PermissionHandle;
 if(!h.queryPermission)return;
 let state=await h.queryPermission({mode:"read"});
 if(state!=="granted"&&interactive&&h.requestPermission)state=await h.requestPermission({mode:"read"});
 if(state!=="granted")throw new Error("Разреши доступ к музыкальной папке в настройках медиатеки.");
}
async function hash(data:Uint8Array){
 const copy=Uint8Array.from(data);
 const digest=await crypto.subtle.digest("SHA-256",copy);
 return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,"0")).join("");
}
async function metadata(file:File,id:string,source:TrackSource):Promise<Track>{
 const old=await musicDb.tracks.get(id);
 if(old&&old.size===file.size&&old.modifiedAt===file.lastModified)return {...old,source};
 let title=file.name.replace(/\.[^.]+$/,""),artist="",album="",genres:string[]=[],duration:number|null=null,trackNumber:number|undefined,coverId:string|undefined;
 try{
  const {parseBlob}=await import("music-metadata");
  const parsed=await parseBlob(file,{duration:false});
  title=parsed.common.title||title;artist=parsed.common.artist||parsed.common.artists?.join(", ")||"";album=parsed.common.album||"";
  genres=parsed.common.genres??[];duration=parsed.format.duration??null;trackNumber=parsed.common.trackNumber??undefined;
  const picture=parsed.common.picture?.[0];
  if(picture&&picture.data.byteLength<=1024*1024&&/^image\/(jpeg|png|webp)$/i.test(picture.format)){
   coverId=await hash(picture.data);
   await musicDb.covers.put({id:coverId,blob:new Blob([Uint8Array.from(picture.data)],{type:picture.format})});
  }
 }catch{/* malformed or unsupported tags do not prevent importing playable audio */}
 return {id,source,title,artist,album,genres,duration,trackNumber,coverId,tags:old?.tags??[],mood:old?.mood??"",lyrics:old?.lyrics,size:file.size,modifiedAt:file.lastModified,addedAt:old?.addedAt??new Date().toISOString()};
}
async function* walk(directory:FileSystemDirectoryHandle,prefix=""):AsyncGenerator<{file:File;handle:FileSystemFileHandle;path:string}>{
 for await(const [name,handle] of (directory as DirectoryHandle).entries()){
  const path=prefix+name;
  if(handle.kind==="directory")yield* walk(handle as FileSystemDirectoryHandle,path+"/");
  else if(extensions.test(name)) {const fileHandle=handle as FileSystemFileHandle;yield {file:await fileHandle.getFile(),handle:fileHandle,path};}
 }
}
export async function scanFolder(folder:MusicFolder,onProgress:(count:number)=>void){
 await ensureReadPermission(folder.handle,true);
 let count=0;
 for await(const entry of walk(folder.handle)){
  const id="folder:"+folder.id+":"+entry.path;
  const track=await metadata(entry.file,id,{type:"folder",folderId:folder.id,path:entry.path,handle:entry.handle});
  await musicDb.tracks.put(track);onProgress(++count);
 }
 return count;
}
export async function chooseFolder(onProgress:(count:number)=>void){
 const picker=(window as PickerWindow).showDirectoryPicker;
 if(!picker)throw new Error("Браузер не поддерживает выбор папки. Используй импорт файлов.");
 const handle=await picker.call(window,{mode:"read"});
 const folders=await musicDb.folders.toArray();
 let folder:MusicFolder|undefined;
 for(const f of folders){if(await f.handle.isSameEntry(handle)){folder={...f,handle};break;}}
 folder??={id:crypto.randomUUID(),name:handle.name,handle};
 await musicDb.folders.put(folder);
 return scanFolder(folder,onProgress);
}
export async function importCopies(files:File[],onProgress:(count:number)=>void){
 let count=0;
 for(const file of files){
  if(!file.type.startsWith("audio/")&&!extensions.test(file.name))continue;
  const id="copy:"+file.name+":"+file.size+":"+file.lastModified;
  const record=await metadata(file,id,{type:"copy",blobId:id});
  await musicDb.transaction("rw",musicDb.blobs,musicDb.tracks,async()=>{
   await musicDb.blobs.put({id,blob:file});await musicDb.tracks.put(record);
  });
  onProgress(++count);
 }
 return count;
}
export async function readTrack(track:Track,interactive:boolean):Promise<Blob>{
 if(track.source.type==="copy"){
  const row=await musicDb.blobs.get(track.source.blobId);
  if(!row)throw new Error("Локальная копия трека отсутствует");return row.blob;
 }
 const folder=await musicDb.folders.get(track.source.folderId);
 if(!folder)throw new Error("Музыкальная папка недоступна");
 await ensureReadPermission(folder.handle,interactive);
 return track.source.handle.getFile();
}
