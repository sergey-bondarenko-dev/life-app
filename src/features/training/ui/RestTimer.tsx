import { Timer, Minus, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
export function RestTimer({remaining,onAdjust,onReset}:{remaining:number;onAdjust:(seconds:number)=>void;onReset:()=>void}){
 return <div className="sticky bottom-24 z-20 rounded-[4px] border border-primary bg-card p-4 shadow-[var(--wpds-shadow-surface)]">
  <div className="flex items-center justify-between gap-2"><span className="flex items-center gap-2 text-sm text-muted-foreground"><Timer size={18} className="text-brand"/> Отдых</span><span role="timer" className="font-mono text-3xl font-semibold tabular-nums text-foreground">{Math.floor(remaining/60)}:{String(remaining%60).padStart(2,"0")}</span><Button variant="ghost" className="min-h-11 rounded-[4px]" aria-label="Сбросить" onClick={onReset}><X size={20}/></Button></div>
  <div className="mt-2 grid grid-cols-2 gap-2"><Button variant="outline" className="min-h-10 rounded-[4px] border-input" onClick={()=>onAdjust(-15)}><Minus size={16}/>15 сек</Button><Button variant="outline" className="min-h-10 rounded-[4px] border-input" onClick={()=>onAdjust(15)}><Plus size={16}/>15 сек</Button></div>
 </div>;
}
