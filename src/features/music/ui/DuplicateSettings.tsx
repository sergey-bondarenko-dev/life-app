import {useState} from "react";
import {Button} from "@/components/ui/button";
import {duplicateGroups,mergeExactTracks} from "../storage/duplicates";
import {useActiveTrackId} from "./usePlayer";
import type {Track} from "../domain/types";

function DuplicateGroup({tracks}:{tracks:Track[]}){
 const [primary,setPrimary]=useState(tracks[0].id),[error,setError]=useState(""),[busy,setBusy]=useState(false);const active=useActiveTrackId();
 const current=tracks.some(t=>t.id===active);
 async function merge(){if(!window.confirm("Объединить точные копии? Название и метаданные выбранного трека сохранятся; источники, теги и история будут объединены. Файлы не удаляются."))return;setBusy(true);setError("");try{await mergeExactTracks(primary,tracks.filter(t=>t.id!==primary).map(t=>t.id));}catch(e){setError(e instanceof Error?e.message:String(e));}finally{setBusy(false);}}
 return <div className="space-y-2 rounded-[4px] border border-border p-3">
  <label className="block text-sm">Оставить метаданные<select aria-label="Основной трек" className="mt-1 min-h-11 w-full min-w-0 rounded-[4px] border border-input bg-card px-2" value={primary} onChange={e=>setPrimary(e.target.value)}>{tracks.map(t=><option key={t.id} value={t.id}>{t.title} · {t.artist||"Без исполнителя"}</option>)}</select></label>
  {current&&<p className="text-xs text-muted-foreground">Выбери другой трек в плеере перед объединением.</p>}
  <Button variant="outline" className="min-h-11 w-full" disabled={busy||current} onClick={()=>void merge()}>Объединить {tracks.length} копии</Button>
  {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
 </div>;
}
export function DuplicateSettings({tracks}:{tracks:Track[]}){
 const byId=new Map(tracks.map(t=>[t.id,t]));
 const groups=duplicateGroups(tracks).map(group=>group.map(row=>byId.get(row.id)!));
 return <section className="space-y-3 rounded-[4px] border border-border bg-card p-4"><h2 className="text-lg font-semibold">Точные дубликаты</h2><p className="text-sm text-muted-foreground">Новые побайтно одинаковые файлы автоматически объединяются в один трек. Уже существовавшие записи можно объединить здесь, сохранив историю и источники.</p>{groups.length?groups.map(group=><DuplicateGroup key={group[0].fingerprint} tracks={group}/>):<p className="text-sm text-muted-foreground">Не найдено точных дубликатов с разными ID.</p>}</section>;
}
