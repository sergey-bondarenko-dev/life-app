import {useState,type FormEvent} from "react";
import {useLiveQuery} from "dexie-react-hooks";
import {Button} from "@/components/ui/button";
import {Pencil,Plus,X,Trash2} from "lucide-react";
import {normalizeName} from "../domain/catalog";
import {moodPalettes,paletteById,type PaletteId} from "../domain/palettes";
import type {CatalogEntry,CatalogKind,MoodEntry} from "../domain/types";
import {createCatalogEntry,deleteUnusedCatalogEntry,getCatalogs,renameCatalogEntry} from "../storage/catalog-service";

const field="min-h-11 w-full min-w-0 rounded-[4px] border border-input bg-card px-3 py-2 text-base";
const empty={tags:[],genres:[],moods:[]};
export function useCatalogs(){return useLiveQuery(()=>getCatalogs(),[],empty);}
export function PalettePicker({value,onChange,label="Цвет настроения"}:{value:PaletteId;onChange:(id:PaletteId)=>void;label?:string}){
 const palette=paletteById(value);
 return <label className="block text-sm font-medium">{label}<span className="mt-1 flex items-center gap-2"><span className="size-8 shrink-0 rounded-[4px] border border-border" style={{backgroundColor:palette?.swatch}}/><select aria-label={label} className={field} value={value} onChange={e=>onChange(e.target.value as PaletteId)}>{moodPalettes.map(p=><option key={p.id} value={p.id}>{p.label}</option>)}</select></span></label>;
}
export function TermPicker({kind,label,entries,selected,onChange}:{kind:"tags"|"genres";label:string;entries:CatalogEntry[];selected:string[];onChange:(ids:string[])=>void}){
 const [query,setQuery]=useState("");const [error,setError]=useState("");
 const match=normalizeName(query);
 const filtered=entries.filter(item=>item.normalizedName.includes(match));
 const exact=entries.some(item=>item.normalizedName===match);
 function toggle(id:string){onChange(selected.includes(id)?selected.filter(v=>v!==id):[...selected,id]);}
 async function create(){try{setError("");const item=await createCatalogEntry(kind,query);if(!selected.includes(item.id))onChange([...selected,item.id]);setQuery("");}catch(e){setError(e instanceof Error?e.message:String(e));}}
 return <fieldset className="space-y-2"><legend className="font-semibold">{label}</legend>
  {!!selected.length&&<div className="flex flex-wrap gap-1">{selected.map(id=>{const entry=entries.find(x=>x.id===id);return entry?<button key={id} type="button" className="flex min-h-9 max-w-full items-center gap-1 rounded-[4px] border border-border bg-brand-soft px-2 text-sm text-brand" aria-label={"Убрать "+entry.name} onClick={()=>toggle(id)}><span className="truncate">{entry.name}</span><X size={14} className="shrink-0"/></button>:null;})}</div>}
  <div className="flex gap-2"><input className={field} aria-label={"Поиск или новое значение: "+label} placeholder="Найти или создать" value={query} onChange={e=>setQuery(e.target.value)}/><Button type="button" variant="outline" aria-label={"Создать "+(kind==="tags"?"тег":"жанр")} disabled={!match||exact} className="size-11 shrink-0" onClick={()=>void create()}><Plus size={18}/></Button></div>
  {filtered.length>0&&<div className="max-h-36 overflow-y-auto rounded-[4px] border border-border">{filtered.map(entry=><label key={entry.id} className="flex min-h-11 items-center gap-2 border-b border-border px-3 py-2 last:border-b-0"><input type="checkbox" className="size-4 shrink-0 accent-primary" checked={selected.includes(entry.id)} onChange={()=>toggle(entry.id)}/><span className="min-w-0 break-words">{entry.name}</span></label>)}</div>}
  {match&&!filtered.length&&<p className="text-xs text-muted-foreground">Нет совпадений. Можно создать новое значение.</p>}
  {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
 </fieldset>;
}
export function MoodPicker({entries,value,onChange}:{entries:MoodEntry[];value:string|null;onChange:(id:string|null)=>void}){
 const [creating,setCreating]=useState(false);const [name,setName]=useState("");const [palette,setPalette]=useState<PaletteId>("slate");const [error,setError]=useState("");
 const active=entries.find(m=>m.id===value);
 async function create(){try{setError("");const row=await createCatalogEntry("moods",name,palette);onChange(row.id);setCreating(false);setName("");}catch(e){setError(e instanceof Error?e.message:String(e));}}
 return <fieldset className="space-y-2"><legend className="font-semibold">Настроение</legend><div className="flex items-center gap-2">{active&&<span className="size-8 shrink-0 rounded-[4px] border border-border" style={{backgroundColor:paletteById(active.paletteId)?.swatch}}/>}<select aria-label="Настроение" className={field} value={value??""} onChange={e=>onChange(e.target.value||null)}><option value="">Без настроения</option>{entries.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select><Button type="button" className="size-11 shrink-0" variant="outline" aria-label="Новое настроение" onClick={()=>setCreating(!creating)}><Plus size={18}/></Button></div>
  {creating&&<div className="space-y-2 rounded-[4px] border border-border p-3"><label className="block text-sm">Название настроения<input className={field} aria-label="Название настроения" value={name} onChange={e=>setName(e.target.value)}/></label><PalettePicker value={palette} onChange={setPalette}/><Button type="button" disabled={!normalizeName(name)} onClick={()=>void create()}>Создать настроение</Button></div>}
  {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
 </fieldset>;
}
function CatalogForm({kind,item,onDone}:{kind:CatalogKind;item?:CatalogEntry|MoodEntry;onDone:()=>void}){
 const [name,setName]=useState(item?.name??"");
 const [palette,setPalette]=useState<PaletteId>(item&&"paletteId" in item?item.paletteId:"slate");
 const [error,setError]=useState("");const [busy,setBusy]=useState(false);
 const label=kind==="tags"?"Название тега":kind==="genres"?"Название жанра":"Название настроения";
 async function save(e:FormEvent){e.preventDefault();setError("");setBusy(true);try{if(item)await renameCatalogEntry(kind,item.id,name,kind==="moods"?palette:undefined);else await createCatalogEntry(kind,name,palette);onDone();}catch(e){setError(e instanceof Error?e.message:String(e));}finally{setBusy(false);}}
 return <form className="space-y-3 rounded-[4px] border border-border bg-background p-3" onSubmit={save}>
  <label className="block text-sm font-medium">{label}<input className={field+" mt-1"} aria-label={label} required value={name} onChange={e=>setName(e.target.value)}/></label>
  {kind==="moods"&&<PalettePicker value={palette} onChange={setPalette}/>}
  <div className="flex gap-2"><Button type="submit" className="min-h-11" disabled={busy||!normalizeName(name)}>{item?"Сохранить":"Создать"}</Button><Button type="button" variant="outline" className="min-h-11" onClick={onDone}>Отмена</Button></div>
  {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
 </form>;
}
export function CatalogSettings(){
 const catalogs=useCatalogs();const [edit,setEdit]=useState<{kind:CatalogKind;id?:string}|null>(null);const [error,setError]=useState("");
 async function remove(kind:CatalogKind,id:string){try{setError("");await deleteUnusedCatalogEntry(kind,id);}catch(e){setError(e instanceof Error?e.message:String(e));}}
 const groups=[{kind:"moods",label:"Настроения"},{kind:"tags",label:"Теги"},{kind:"genres",label:"Жанры"}] as const;
 return <section aria-label="Справочники" className="space-y-4 rounded-[4px] border border-border bg-card p-4">
  <h2 className="text-lg font-semibold">Справочники</h2><p className="text-sm text-muted-foreground">Изменение названия или цвета применяется ко всем связанным трекам.</p>
  {groups.map(({kind,label})=><section key={kind} aria-label={label} className="space-y-2 border-t border-border pt-3">
   <div className="flex items-center justify-between"><h3 className="font-semibold">{label}</h3><Button variant="outline" aria-label={"Добавить: "+label} className="size-11" onClick={()=>{setError("");setEdit({kind});}}><Plus size={18}/></Button></div>
   {edit?.kind===kind&&!edit.id&&<CatalogForm key={kind} kind={kind} onDone={()=>setEdit(null)}/>}
   {catalogs[kind].map(item=><div key={item.id}>
    <div className="flex min-w-0 items-center gap-2"><span className="flex min-w-0 flex-1 items-center gap-2">{"paletteId" in item&&<span className="size-5 shrink-0 rounded-[4px]" style={{backgroundColor:paletteById((item as MoodEntry).paletteId)?.swatch}}/>}<span className="truncate">{item.name}</span></span><Button variant="ghost" className="size-11 shrink-0" aria-label={"Редактировать "+item.name} onClick={()=>{setError("");setEdit({kind,id:item.id});}}><Pencil size={16}/></Button><Button variant="ghost" className="size-11 shrink-0" aria-label={"Удалить "+item.name} onClick={()=>void remove(kind,item.id)}><Trash2 size={16}/></Button></div>
    {edit?.kind===kind&&edit.id===item.id&&<CatalogForm key={item.id} kind={kind} item={item} onDone={()=>setEdit(null)}/>}
   </div>)}
   {!catalogs[kind].length&&<p className="text-sm text-muted-foreground">Пока пусто.</p>}
  </section>)}
  {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
 </section>;
}
