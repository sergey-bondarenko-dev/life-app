import {Button} from "@/components/ui/button";
import {FolderOpen,RefreshCw} from "lucide-react";
import {chooseFolder,scanFolder,importCopies,supportsDirectory} from "../storage/media-library";
import type {MusicFolder} from "../domain/types";

export type ScanAction=(onProgress:(count:number)=>void)=>Promise<number>;
export function MusicSources({folders,busy,initial=false,onScan}:{folders:MusicFolder[];busy:boolean;initial?:boolean;onScan:(action:ScanAction)=>void}){
 return <section className="space-y-4 rounded-[4px] border border-border bg-card p-4" aria-label="Источники музыки">
  {initial?<><h2 className="text-xl font-semibold">Начнём с музыки</h2><p className="text-sm text-muted-foreground">Выбери папку с треками. Они появятся в коллекции, а файлы останутся на устройстве.</p></>:<><h2 className="text-lg font-semibold">Музыкальные папки</h2><p className="text-sm text-muted-foreground">Подключай папки или обновляй их содержимое. Аудиофайлы не копируются при выборе папки.</p></>}
  {folders.map(folder=><div key={folder.id} className="flex items-center justify-between gap-3 border-b border-border pb-3"><span className="flex min-w-0 items-center gap-2 text-sm"><FolderOpen size={19} className="shrink-0 text-brand"/><span className="truncate" title={folder.name}>{folder.name}</span></span><Button variant="outline" className="min-h-10 shrink-0 rounded-[4px]" disabled={busy} aria-label={"Обновить папку "+folder.name} onClick={()=>onScan(cb=>scanFolder(folder,cb))}><RefreshCw size={17}/>Обновить</Button></div>)}
  <Button className="min-h-11 w-full rounded-[4px]" disabled={busy||!supportsDirectory()} onClick={()=>onScan(chooseFolder)}><FolderOpen size={19}/>{folders.length?"Добавить папку":"Выбрать папку с музыкой"}</Button>
  {!supportsDirectory()&&<p className="text-xs text-muted-foreground">Этот браузер не поддерживает выбор папки.</p>}
  <label className="block border-t border-border pt-3 text-sm font-medium">Импорт файлов (локальные копии)<input type="file" accept="audio/*,.mp3,.m4a,.m4b,.flac,.opus,.ogg,.wav" multiple disabled={busy} className="mt-1 min-h-11 w-full rounded-[4px] border border-input bg-card px-3 py-2 text-base" onChange={e=>{const files=Array.from(e.target.files??[]);if(files.length)onScan(cb=>importCopies(files,cb));}}/></label>
 </section>;
}
