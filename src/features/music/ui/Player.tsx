import {useLiveQuery} from "dexie-react-hooks";
import {useCallback,useState,useRef,type CSSProperties} from "react";
import {Drawer} from "@base-ui/react/drawer";
import {Button} from "@/components/ui/button";
import {Pause,Play,SkipBack,SkipForward,Shuffle,Repeat,Repeat1,ChevronDown,FileText} from "lucide-react";
import {getTrack} from "../storage/catalog-service";
import {paletteById,type PaletteId} from "../domain/palettes";
import {player,type PlayerState} from "../playback/AudioEngine";
import {usePlayer} from "./usePlayer";
import {Lyrics} from "./Lyrics";
import {TrackCarousel,type CarouselNavigation} from "./TrackCarousel";
import {TrackCover} from "./TrackCover";
import type {Track} from "../domain/types";
import "./player.css";

function moodStyle(id:PaletteId|undefined,mini=false):CSSProperties|undefined{
 const p=paletteById(id);if(!p)return undefined;
 return {"--background":p.background,"--card":mini?p.background:p.surface,"--foreground":p.text,"--card-foreground":p.text,"--popover":p.surface,"--popover-foreground":p.text,"--muted":p.soft,"--muted-foreground":p.muted,"--primary":p.accent,"--primary-foreground":"#ffffff","--secondary":p.soft,"--secondary-foreground":p.text,"--accent":p.soft,"--accent-foreground":p.text,"--border":p.border,"--input":p.border,"--ring":p.accent,"--wpds-color-foreground-content-brand":p.accent,"--wpds-color-background-surface-brand-weak":p.soft} as CSSProperties;
}
function format(seconds:number){if(!Number.isFinite(seconds))return "0:00";return Math.floor(seconds/60)+":"+String(Math.floor(seconds%60)).padStart(2,"0");}
function reducedMotion(){return window.matchMedia("(prefers-reduced-motion: reduce)").matches;}
function PlayToggle({state,large=false}:{state:PlayerState;large?:boolean}){
 return <Button data-base-ui-swipe-ignore className={(large?"size-16":"size-11")+" shrink-0 rounded-[4px]"} aria-label={state.playing?"Пауза":"Воспроизвести"} disabled={state.loading} onClick={()=>void player.toggle()}>{state.playing?<Pause className={large?"size-8":"size-5"}/>:<Play className={large?"size-8":"size-5"}/>}</Button>;
}
function PrimaryControls({state,onNavigate}:{state:PlayerState;onNavigate:(direction:"next"|"previous")=>void}){
 return <div data-base-ui-swipe-ignore className="mx-auto grid w-full max-w-[280px] grid-cols-3 items-center justify-items-center">
  <Button variant="ghost" className="size-14 rounded-[4px]" aria-label="Предыдущий трек" onClick={()=>onNavigate("previous")}><SkipBack className="size-7"/></Button>
  <PlayToggle state={state} large/>
  <Button variant="ghost" className="size-14 rounded-[4px]" aria-label="Следующий трек" onClick={()=>onNavigate("next")}><SkipForward className="size-7"/></Button>
 </div>;
}
function SecondaryControls({state,onLyrics}:{state:PlayerState;onLyrics:()=>void}){
 const nextRepeat=state.repeat==="off"?"all":state.repeat==="all"?"one":"off";
 return <div data-base-ui-swipe-ignore className="grid grid-cols-3 gap-3">
  <Button variant={state.shuffle?"secondary":"outline"} className="min-h-11 rounded-[4px]" aria-label="Перемешивание" title="Перемешивание" aria-pressed={state.shuffle} onClick={()=>player.toggleShuffle()}><Shuffle className="size-5"/></Button>
  <Button variant="outline" className="min-h-11 rounded-[4px]" aria-label="Текст песни" title="Текст песни" onClick={onLyrics}><FileText className="size-5"/></Button>
  <Button variant={state.repeat==="off"?"outline":"secondary"} className="min-h-11 rounded-[4px]" aria-label="Режим повтора" title={"Повтор: "+state.repeat} onClick={()=>player.setRepeat(nextRepeat)}>{state.repeat==="one"?<Repeat1 className="size-5"/>:<Repeat className="size-5"/>}</Button>
 </div>;
}
function renderFullTrack(item:Track){
 return <div className="music-full-track">
  <div className="music-cover-slot"><TrackCover id={item.coverId} large/></div>
  <div className="min-w-0 overflow-hidden">
   <h2 className="music-full-title text-xl font-semibold" title={item.title}>{item.title}</h2>
   <p className="mt-1 truncate text-sm text-muted-foreground" title={item.artist}>{item.artist||"Неизвестный исполнитель"}</p>
   <p className="truncate text-xs text-muted-foreground" title={item.album}>{item.album||"\u00a0"}</p>
  </div>
 </div>;
}
export function Player(){
 const state=usePlayer();const track=state.track;
 const saved=useLiveQuery(async()=>track?getTrack(track.id):undefined,[track?.id]);
 const mini=useRef<HTMLElement>(null);
 const miniCarousel=useRef<CarouselNavigation>(null);
 const fullCarousel=useRef<CarouselNavigation>(null);
 const lyrics=useRef<HTMLDivElement>(null);
 const [expanded,setExpanded]=useState(false);
 const error=state.error;
 const renderMiniTrack=useCallback((item:Track,active:boolean)=><button className="flex min-w-0 w-full h-full items-center gap-3 text-left" aria-label="Развернуть плеер" aria-keyshortcuts="ArrowLeft ArrowRight" tabIndex={active?0:-1} onClick={()=>{if(active)setExpanded(true);}}>
  <TrackCover id={item.coverId}/>
  <span className="min-w-0 flex-1">
   <span className="block truncate text-sm font-medium">{item.title}</span>
   {active&&error?<span role="alert" className="block truncate text-xs text-destructive" title={error}>{error}</span>:<span className="block truncate text-xs text-muted-foreground">{item.artist||"Неизвестный исполнитель"}</span>}
  </span>
 </button>,[error]);
 function keyboard(e:React.KeyboardEvent<HTMLElement>,carousel:CarouselNavigation|null){
  if(e.target instanceof Element&&e.target.closest("input,textarea,select,[data-base-ui-swipe-ignore]:not([data-base-ui-swipe-ignore=x])"))return;
  if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();carousel?.navigate(e.key==="ArrowLeft"?"previous":"next");}
 }
 if(!track)return null;
 const percentage=state.duration>0?Math.min(100,state.position/state.duration*100):0;
 const carouselProps={queue:state.queue,index:state.index,rewind:state.repeat==="all"};
 return <Drawer.Root open={expanded} onOpenChange={setExpanded} swipeDirection="down">
  <section ref={mini} aria-label="Плеер" data-mood-palette={track.paletteId??"default"} style={moodStyle(track.paletteId,true)} className="music-mini-theme overflow-hidden border-t border-border bg-card select-none" onKeyDown={e=>keyboard(e,miniCarousel.current)} onClick={e=>{if(!e.defaultPrevented&&e.target instanceof Element&&!e.target.closest("button,.swiper"))setExpanded(true);}}>
   <div className="h-[2px] w-full bg-muted" role="progressbar" aria-label="Прогресс" aria-valuenow={Math.round(percentage)} aria-valuemin={0} aria-valuemax={100}><div className="h-full bg-primary" style={{width:percentage+"%"}}/></div>
   <div className="flex h-[64px] items-center gap-2 px-3">
    <TrackCarousel ref={miniCarousel} {...carouselProps} className="h-full flex-1">{renderMiniTrack}</TrackCarousel>
    <PlayToggle state={state}/>
   </div>
  </section>
  <Drawer.Portal>
   <Drawer.Backdrop className="music-player-backdrop"/>
   <Drawer.Viewport className="music-player-viewport">
    <Drawer.Popup data-mood-palette={track.paletteId??"default"} style={moodStyle(track.paletteId)} className="music-player-dialog bg-background text-foreground" finalFocus={()=>mini.current?.querySelector<HTMLButtonElement>(".swiper-slide-active button")??true}>
     <Drawer.Title className="sr-only">Полноэкранный плеер</Drawer.Title>
     <Drawer.Content className="mx-auto max-w-lg">
      <section aria-label="Сейчас играет" className="music-player-screen px-5 pt-[max(16px,env(safe-area-inset-top))] pb-[max(16px,env(safe-area-inset-bottom))] select-none" onKeyDown={e=>keyboard(e,fullCarousel.current)}>
       <header className="flex h-11 items-center justify-between"><Drawer.Close render={<Button variant="ghost" className="size-11 rounded-[4px]" aria-label="Свернуть плеер"><ChevronDown className="size-6"/></Button>}/><p className="text-sm font-medium">Сейчас играет</p><span className="w-11"/></header>
       <TrackCarousel ref={fullCarousel} {...carouselProps} className="music-full-track-carousel">{renderFullTrack}</TrackCarousel>
       <div data-base-ui-swipe-ignore className="flex flex-col justify-center gap-1">
        <input aria-label="Позиция воспроизведения" type="range" min="0" max={state.duration||1} step=".1" value={Math.min(state.position,state.duration||1)} onChange={e=>player.seek(Number(e.target.value))} className="w-full accent-primary"/>
        <div className="flex justify-between text-xs tabular-nums text-muted-foreground"><span>{format(state.position)}</span><span>{format(state.duration)}</span></div>
       </div>
       <PrimaryControls state={state} onNavigate={direction=>fullCarousel.current?.navigate(direction)}/>
       <SecondaryControls state={state} onLyrics={()=>lyrics.current?.scrollIntoView({block:"start",behavior:reducedMotion()?"instant":"smooth"})}/>
      </section>
      {state.error&&<p role="alert" className="mx-5 break-words text-sm text-destructive">{state.error}</p>}
      <div ref={lyrics} className="min-w-0 px-5 pb-[max(24px,env(safe-area-inset-bottom))] pt-4">
       <Lyrics key={track.id} track={saved??track} position={state.position}/>
      </div>
     </Drawer.Content>
    </Drawer.Popup>
   </Drawer.Viewport>
  </Drawer.Portal>
 </Drawer.Root>;
}
