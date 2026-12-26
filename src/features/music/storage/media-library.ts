import type {Track,TrackRecord,MusicFolder,TrackSource,SourceLocation,EmbeddedMetadata} from "../domain/types";
import {fingerprintBlob,fingerprintBytes} from "../domain/fingerprint";
import {musicDb} from "./music-db";
import {ensureGenre} from "./catalog-service";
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
 if(state!=="granted")throw new Error("Разреши доступ к музыкальной папке в настройках музыки.");
}
async function embeddedMetadata(file:File):Promise<{metadata:EmbeddedMetadata;cover?:Blob}>{
 let title=file.name.replace(/\.[^.]+$/,""),artist="",album="",genres:string[]=[],duration:number|null=null,trackNumber:number|undefined,coverId:string|undefined,cover:Blob|undefined;
 try{
  const {parseBlob}=await import("music-metadata");
  const parsed=await parseBlob(file,{duration:false});
  title=parsed.common.title||title;artist=parsed.common.artist||parsed.common.artists?.join(", ")||"";album=parsed.common.album||"";
  genres=parsed.common.genres??[];duration=parsed.format.duration??null;trackNumber=parsed.common.trackNumber??undefined;
  const picture=parsed.common.picture?.[0];
  if(picture&&picture.data.byteLength<=1024*1024&&/^image\/(jpeg|png|webp)$/i.test(picture.format)){
   coverId=fingerprintBytes(picture.data);
   cover=new Blob([Uint8Array.from(picture.data)],{type:picture.format});
  }
 }catch{/* malformed or unsupported tags do not prevent importing playable audio */}
 return {metadata:{title,artist,album,genres,duration,trackNumber,coverId},cover};
}
async function readSource(source:TrackSource,interactive:boolean):Promise<Blob>{
 if(source.type==="copy"){
  const row=await musicDb.blobs.get(source.blobId);
  if(!row)throw new Error("Локальная копия трека отсутствует.");return row.blob;
 }
 const folder=await musicDb.folders.get(source.folderId);
 if(!folder)throw new Error("Музыкальная папка недоступна.");
 await ensureReadPermission(folder.handle,interactive);
 const file=await source.handle.getFile();
 if(file.size!==source.size||file.lastModified!==source.modifiedAt)throw new Error("Файл изменился. Обнови папку в настройках музыки.");
 return file;
}
/** Legacy records retain their IDs. Index accessible sources without requesting permissions. */
let indexing:Promise<void>|undefined;
export function indexLegacySources():Promise<void>{
 if(indexing)return indexing;
 indexing=(async()=>{
  for(const source of await musicDb.sources.toArray()){
   if(source.fingerprint)continue;
   try{
    const blob=await readSource(source,false);
    const fingerprint=await fingerprintBlob(blob);
    await musicDb.transaction("rw",musicDb.sources,musicDb.tracks,async()=>{
     const current=await musicDb.sources.get(source.id);if(!current||current.fingerprint||current.trackId!==source.trackId)return;
     const record=await musicDb.tracks.get(source.trackId);
     if(!record||record.fingerprint&&record.fingerprint!==fingerprint)return;
     await musicDb.tracks.update(record.id,{fingerprint});
     await musicDb.sources.update(source.id,{fingerprint});
    });
   }catch{/* Unavailable folders are indexed during an explicit refresh after permission is granted. */}
  }
 })().finally(()=>{indexing=undefined;});
 return indexing;
}
async function existingTrack(fingerprint:string){
 const matches=await musicDb.tracks.where("fingerprint").equals(fingerprint).toArray();
 return matches.sort((a,b)=>a.addedAt.localeCompare(b.addedAt)||a.id.localeCompare(b.id))[0];
}
async function registerFile(file:File,sourceId:string,location:SourceLocation,knownHash?:string){
 const prior=await musicDb.sources.get(sourceId);
 if(prior?.fingerprint&&prior.size===file.size&&prior.modifiedAt===file.lastModified&&await musicDb.tracks.get(prior.trackId)){
  await musicDb.sources.put({...prior,...location});return;
 }
 const fingerprint=knownHash??await fingerprintBlob(file);
 const previous=prior?await musicDb.tracks.get(prior.trackId):undefined;
 // An unchanged legacy location may be the only known source of an older track.
 const keepPrevious=!!previous&&(!previous.fingerprint&&prior!.size===file.size&&prior!.modifiedAt===file.lastModified||previous.fingerprint===fingerprint);
 const matching=keepPrevious?previous:await existingTrack(fingerprint);
 const parsed=matching?undefined:await embeddedMetadata(file);
 await musicDb.transaction("rw",[musicDb.tracks,musicDb.sources,musicDb.genres,musicDb.blobs,musicDb.covers],async()=>{
  let track=keepPrevious?await musicDb.tracks.get(previous!.id):await existingTrack(fingerprint);
  if(track&&!track.fingerprint){await musicDb.tracks.update(track.id,{fingerprint});track={...track,fingerprint};}
  if(!track){
   if(!parsed)throw new Error("Медиатека изменилась. Повтори импорт.");
   const embeddedGenreIds:string[]=[];
   for(const name of parsed.metadata.genres){const id=await ensureGenre(name);if(id&&!embeddedGenreIds.includes(id))embeddedGenreIds.push(id);}
   if(parsed.cover&&parsed.metadata.coverId)await musicDb.covers.put({id:parsed.metadata.coverId,blob:parsed.cover});
   const record:TrackRecord={id:crypto.randomUUID(),fingerprint,embedded:parsed.metadata,embeddedGenreIds,overrides:{},tagIds:[],moodId:null,addedAt:new Date().toISOString()};
   await musicDb.tracks.add(record);track=record;
  }
  if(location.type==="copy"&&!await musicDb.blobs.get(location.blobId))await musicDb.blobs.put({id:location.blobId,blob:file});
  await musicDb.sources.put({...location,id:sourceId,trackId:track.id,fingerprint,size:file.size,modifiedAt:file.lastModified});
 });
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
 await indexLegacySources();
 let count=0;const seen=new Set<string>();
 for await(const entry of walk(folder.handle)){
  const id="folder:"+folder.id+":"+entry.path;seen.add(id);
  await registerFile(entry.file,id,{type:"folder",folderId:folder.id,path:entry.path,handle:entry.handle});onProgress(++count);
 }
 // Remove obsolete source references only after a complete successful scan; never remove track/history rows or files.
 const obsolete=(await musicDb.sources.where("folderId").equals(folder.id).toArray()).filter(s=>!seen.has(s.id));
 await musicDb.sources.bulkDelete(obsolete.map(s=>s.id));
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
 await indexLegacySources();let count=0;
 for(const file of files){
  if(!file.type.startsWith("audio/")&&!extensions.test(file.name))continue;
  const fingerprint=await fingerprintBlob(file);
  const copies=(await musicDb.sources.where("fingerprint").equals(fingerprint).toArray()).filter(s=>s.type==="copy");
  // Renamed copies of the same file need only one locally stored Blob.
  let present=false;
  for(const source of copies){if(source.type==="copy"&&await musicDb.blobs.get(source.blobId)){present=true;break;}}
  if(!present){
   const id="copy:"+fingerprint;
   await registerFile(file,id,{type:"copy",blobId:id},fingerprint);
  }
  onProgress(++count);
 }
 return count;
}
export async function readTrack(track:Track,interactive:boolean):Promise<Blob>{
 const sources=await musicDb.sources.where("trackId").equals(track.id).toArray();
 const ordered=[...sources.filter(s=>s.type==="copy"),...sources.filter(s=>s.type==="folder")];
 let lastError:unknown=new Error("Источник трека отсутствует. Обнови музыкальную папку.");
 for(const source of ordered){try{return await readSource(source,false);}catch(e){lastError=e;}}
 if(interactive)for(const source of ordered.filter(s=>s.type==="folder")){try{return await readSource(source,true);}catch(e){lastError=e;}}
 throw lastError;
}
