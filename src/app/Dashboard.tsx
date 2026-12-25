import { Link } from "@tanstack/react-router";
import { useLiveQuery } from "dexie-react-hooks";
import { Dumbbell, Headphones, AudioLines, BookOpen, ChevronRight } from "lucide-react";
import { db } from "@/features/training/storage/db";
import { musicDb } from "@/features/music/storage/music-db";

const tile="group flex min-h-36 flex-col items-start gap-2 rounded-[4px] border border-border bg-card p-4 text-left";
export function Dashboard(){
 const active=useLiveQuery(()=>db.workouts.where("status").equals("active").first(),[]);
 const completed=useLiveQuery(()=>db.workouts.where("status").equals("finished").count(),[],0);
 const tracks=useLiveQuery(()=>musicDb.tracks.count(),[],0);
 return <main className="mx-auto max-w-xl px-4 py-8">
  <header className="mb-6"><p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Личное пространство</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">Life App</h1><p className="mt-2 text-sm text-muted-foreground">Выбери, чем хочешь заняться.</p></header>
  <div className="grid grid-cols-2 gap-3">
   <Link to="/training" aria-label="Открыть тренировки" className={tile+" hover:border-primary focus-visible:border-primary"}>
    <Dumbbell size={29} className="text-brand"/>
    <h2 className="text-base font-semibold">Тренировки</h2>
    <p className="text-xs text-muted-foreground">{active?"Тренировка в процессе":completed+" завершено"}</p>
    <span className="mt-auto flex items-center gap-1 text-xs font-medium text-brand">{active?"Продолжить":"Открыть"}<ChevronRight size={14}/></span>
   </Link>
   <Link to="/music" aria-label="Открыть музыку" className={tile+" hover:border-primary focus-visible:border-primary"}>
    <Headphones size={29} className="text-brand"/>
    <h2 className="text-base font-semibold">Музыка</h2>
    <p className="text-xs text-muted-foreground">{tracks} треков в медиатеке</p>
    <span className="mt-auto flex items-center gap-1 text-xs font-medium text-brand">Открыть<ChevronRight size={14}/></span>
   </Link>
   <section aria-label="Аудиокниги и подкасты: скоро" className={tile}>
    <AudioLines size={29} className="text-muted-foreground"/><h2 className="text-base font-semibold">Аудиокниги</h2><p className="text-xs text-muted-foreground">И подкасты</p><span className="mt-auto rounded-[2px] bg-muted px-2 py-1 text-xs text-muted-foreground">Скоро</span>
   </section>
   <section aria-label="Электронные книги: скоро" className={tile}>
    <BookOpen size={29} className="text-muted-foreground"/><h2 className="text-base font-semibold">Книги</h2><p className="text-xs text-muted-foreground">Читалка</p><span className="mt-auto rounded-[2px] bg-muted px-2 py-1 text-xs text-muted-foreground">Скоро</span>
   </section>
  </div>
 </main>;
}
