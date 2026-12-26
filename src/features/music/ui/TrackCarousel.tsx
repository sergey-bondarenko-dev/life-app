import {memo,useImperativeHandle,useLayoutEffect,useRef,useState,type ReactNode,type Ref} from "react";
import {Swiper,SwiperSlide} from "swiper/react";
import {Virtual} from "swiper/modules";
import type {Swiper as SwiperInstance} from "swiper";
import type {Track} from "../domain/types";
import {player} from "../playback/AudioEngine";
import "swiper/css";
import "swiper/css/virtual";

const modules=[Virtual];
const virtual={enabled:true,addSlidesBefore:1,addSlidesAfter:1};
function transitionSpeed(){return window.matchMedia("(prefers-reduced-motion: reduce)").matches?0:300;}
export type CarouselNavigation={navigate:(direction:"next"|"previous")=>void};

export const TrackCarousel=memo(function TrackCarousel({queue,index,rewind,children,className="",ref}:{queue:Track[];index:number;rewind:boolean;children:(track:Track,active:boolean)=>ReactNode;className?:string;ref?:Ref<CarouselNavigation>}){
 const [swiper,setSwiper]=useState<SwiperInstance|null>(null);
 const dragging=useRef(false);
 const touching=useRef(false);
 const navigating=useRef(false);
 const pendingIndex=useRef<number|null>(null);
 function commit(instance:SwiperInstance){
  const target=pendingIndex.current;
  if(target===null||touching.current||instance.animating||instance.activeIndex!==target)return;
  pendingIndex.current=null;
  void player.playQueueIndex(target);
 }
 useLayoutEffect(()=>{
  if(!swiper||swiper.destroyed||index<0)return;
  // Playback is the source of truth for external changes (autoplay, media controls, library).
  // Do not feed the resulting synchronization back into the playback engine.
  pendingIndex.current=null;dragging.current=false;navigating.current=false;
  if(swiper.activeIndex!==index)swiper.slideTo(index,transitionSpeed(),false);
 },[swiper,index,queue]);
 useImperativeHandle(ref,()=>({navigate(direction){
  if(!swiper||swiper.destroyed)return;
  navigating.current=true;
  if(direction==="next")swiper.slideNext();else swiper.slidePrev();
  navigating.current=false;
 }}),[swiper]);
 return <Swiper className={"music-track-carousel min-w-0 w-full "+className}
  modules={modules} virtual={virtual} initialSlide={Math.max(0,index)} slidesPerView={1}
  speed={transitionSpeed()} rewind={rewind} spaceBetween={12} threshold={6} longSwipesRatio={0.3}
  runCallbacksOnInit={false}
  onSwiper={setSwiper}
  onTouchStart={()=>{touching.current=true;}}
  onSliderFirstMove={()=>{dragging.current=true;}}
  onTouchEnd={instance=>{
   touching.current=false;
   queueMicrotask(()=>{dragging.current=false;commit(instance);});
  }}
  onSlideChange={instance=>{
   if(dragging.current||navigating.current)pendingIndex.current=instance.activeIndex;
  }}
  onTransitionEnd={commit}
  data-base-ui-swipe-ignore="x"
 >
  {queue.map((track,i)=><SwiperSlide key={track.id} virtualIndex={i}>{({isActive})=><div aria-hidden={!isActive} className="flex h-full min-w-0 flex-col justify-center">{children(track,isActive)}</div>}</SwiperSlide>)}
 </Swiper>;
});
