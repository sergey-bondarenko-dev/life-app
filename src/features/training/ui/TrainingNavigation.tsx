import { House, History, Dumbbell, Settings } from "lucide-react";
export type TrainingTab="today"|"history"|"import"|"settings";
const tabs=[{id:"today",label:"Сегодня",Icon:House},{id:"history",label:"История",Icon:History},{id:"import",label:"Программы",Icon:Dumbbell},{id:"settings",label:"Настройки",Icon:Settings}] as const;
export function TrainingNavigation({page,onChange}:{page:TrainingTab;onChange:(page:TrainingTab)=>void}){
 return <nav aria-label="Разделы" className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card [padding-bottom:env(safe-area-inset-bottom)]"><div className="mx-auto grid max-w-xl grid-cols-4">
 {tabs.map(({id,label,Icon})=><button key={id} type="button" aria-current={page===id?"page":undefined} onClick={()=>onChange(id)} className={"flex min-h-16 flex-col items-center justify-center gap-1 border-t-2 px-1 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-ring "+(page===id?"border-primary bg-brand-soft text-brand":"border-transparent text-muted-foreground hover:bg-muted")}><Icon size={22} strokeWidth={page===id?2.25:1.75} aria-hidden="true"/><span>{label}</span></button>)}</div></nav>;
}
