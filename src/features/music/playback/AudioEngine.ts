import type {Listen,RepeatMode,Track} from "../domain/types";
import {listenedDelta,type PlaybackPoint} from "../domain/listening";
import {musicDb} from "../storage/music-db";
import {readTrack} from "../storage/media-library";

export interface PlayerState {track:Track|null; playing:boolean; position:number; duration:number; rate:number; queue:Track[]; index:number; shuffle:boolean; repeat:RepeatMode; error:string; loading:boolean}
const initial:PlayerState={track:null,playing:false,position:0,duration:0,rate:1,queue:[],index:-1,shuffle:false,repeat:"off",error:"",loading:false};
function shuffled<T>(items:T[]):T[]{const result=[...items];for(let i=result.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}return result;}

export class AudioEngine{
 private audio:HTMLAudioElement|null=null;
 private state=initial;
 private subscribers=new Set<()=>void>();
 private record:Listen|null=null;
 private point:PlaybackPoint|null=null;
 private lastSave=0;
 private objectUrl:string|null=null;
 private generation=0;
 private writes:Promise<unknown>=Promise.resolve();
 subscribe=(fn:()=>void)=>{this.subscribers.add(fn);return()=>this.subscribers.delete(fn);};
 snapshot=()=>this.state;
 private publish(patch:Partial<PlayerState>){this.state={...this.state,...patch};for(const fn of this.subscribers)fn();}
 private init(){
  if(this.audio)return this.audio;
  const a=new Audio();a.preload="metadata";
  this.audio=a;
  a.addEventListener("playing",()=>{
   const track=this.state.track;if(!track)return;
   if(!this.record){this.record={id:crypto.randomUUID(),trackId:track.id,startedAt:new Date().toISOString(),listenedMs:0,completed:false};this.lastSave=0;this.checkpoint();}
   this.point=this.measure();this.publish({playing:true,loading:false,error:""});this.mediaState("playing");
  });
  a.addEventListener("timeupdate",()=>{
   if(!a.paused&&!a.seeking&&this.point)this.sample();
   this.publish({position:a.currentTime});
   if(performance.now()-this.lastSave>=15000)this.checkpoint();
  });
  a.addEventListener("pause",()=>{this.sample();this.point=null;this.checkpoint();this.publish({playing:false});this.mediaState("paused");});
  a.addEventListener("waiting",()=>{this.sample();this.point=null;this.checkpoint();});
  a.addEventListener("seeking",()=>{this.point=null;this.checkpoint();});
  a.addEventListener("seeked",()=>{if(!a.paused)this.point=this.measure();this.publish({position:a.currentTime});});
  a.addEventListener("durationchange",()=>{if(Number.isFinite(a.duration)){this.publish({duration:a.duration});this.updatePosition();}});
  a.addEventListener("ratechange",()=>{this.point=a.paused?null:this.measure();this.publish({rate:a.playbackRate});this.updatePosition();});
  a.addEventListener("ended",()=>{
   this.sample();this.finalize(true);this.point=null;this.publish({playing:false});this.mediaState("paused");void this.advance(false);
  });
  a.addEventListener("error",()=>{if(!this.state.loading){this.finalize(false);this.publish({playing:false,error:"Этот файл не удалось воспроизвести."});}});
  window.addEventListener("pagehide",()=>{this.sample();this.checkpoint();});
  document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden"){this.sample();this.checkpoint();}});
  return a;
 }
 private measure():PlaybackPoint{const a=this.audio!;return {position:a.currentTime,wallMs:performance.now(),rate:a.playbackRate};}
 private sample(){if(!this.record||!this.point||!this.audio||this.audio.seeking)return;const now=this.measure();this.record.listenedMs+=listenedDelta(this.point,now);this.point=now;}
 private checkpoint(){if(!this.record)return;const row={...this.record};this.lastSave=performance.now();this.writes=this.writes.catch(()=>undefined).then(()=>musicDb.listens.put(row)).catch(()=>{this.publish({error:"Не удалось сохранить историю прослушивания."});});}
 private finalize(completed:boolean){if(this.record){this.record.completed=completed;this.record.endedAt=new Date().toISOString();this.checkpoint();this.record=null;}this.point=null;}
 private mediaState(value:MediaSessionPlaybackState){if("mediaSession" in navigator)navigator.mediaSession.playbackState=value;}
 private updatePosition(){
  const a=this.audio;if(!a||!("mediaSession" in navigator)||!Number.isFinite(a.duration)||a.duration<=0)return;
  try{navigator.mediaSession.setPositionState({duration:a.duration,position:Math.min(a.duration,Math.max(0,a.currentTime)),playbackRate:a.playbackRate});}catch{/* optional */}
 }
 private mediaMetadata(track:Track){
  if(!("mediaSession" in navigator))return;
  navigator.mediaSession.metadata=new MediaMetadata({title:track.title,artist:track.artist,album:track.album});
  const actions:Partial<Record<MediaSessionAction,MediaSessionActionHandler>>={
   play:()=>{void this.resume();},pause:()=>this.pause(),nexttrack:()=>{void this.next();},previoustrack:()=>{void this.previous();},
   seekto:(d)=>{if(d.seekTime!==undefined)this.seek(d.seekTime);},
   seekbackward:(d)=>this.seek(this.state.position-(d.seekOffset??10)),
   seekforward:(d)=>this.seek(this.state.position+(d.seekOffset??10)),
  };
  for(const [name,handler] of Object.entries(actions))try{navigator.mediaSession.setActionHandler(name as MediaSessionAction,handler);}catch{/* not supported */}
 }
 syncLibrary(tracks:Track[]){
  const active=this.state.track;if(!active)return;
  const byId=new Map(tracks.map(track=>[track.id,track]));
  const relevant=(before:Track,after:Track)=>before.title!==after.title||before.artist!==after.artist||before.album!==after.album||before.coverId!==after.coverId||before.duration!==after.duration||before.paletteId!==after.paletteId||before.mood!==after.mood||before.sourceCount!==after.sourceCount||before.lyrics!==after.lyrics||before.tags.join("\u0000")!==after.tags.join("\u0000")||before.genres.join("\u0000")!==after.genres.join("\u0000");
  const fresh=byId.get(active.id);
  const updated=fresh&&relevant(active,fresh)?fresh:active;
  const queue=this.state.queue.flatMap(item=>{const current=byId.get(item.id);return item.id===active.id?[updated]:current?.sourceCount?[relevant(item,current)?current:item]:[];});
  if(updated===active&&queue.length===this.state.queue.length&&queue.every((item,i)=>item===this.state.queue[i]))return;
  this.publish({track:updated,queue,index:queue.findIndex(t=>t.id===updated.id)});
  if(active.title!==updated.title||active.artist!==updated.artist||active.album!==updated.album)this.mediaMetadata(updated);
 }
 async playTrack(track:Track,queue:Track[],interactive=true){
  const list=this.state.shuffle?[track,...shuffled(queue.filter(t=>t.id!==track.id))]:queue;
  const index=list.findIndex(t=>t.id===track.id);
  this.publish({queue:index<0?[track,...list]:list,index:index<0?0:index});
  await this.load(track,interactive);
 }
 private async load(track:Track,interactive:boolean){
  const a=this.init();const generation=++this.generation;
  this.sample();this.finalize(false);a.pause();
  this.publish({track,position:0,duration:track.duration??0,playing:false,loading:true,error:""});
  a.removeAttribute("src");a.load();if(this.objectUrl){URL.revokeObjectURL(this.objectUrl);this.objectUrl=null;}
  try{
   const blob=await readTrack(track,interactive);if(generation!==this.generation)return;
   if(this.objectUrl)URL.revokeObjectURL(this.objectUrl);
   this.objectUrl=URL.createObjectURL(blob);a.src=this.objectUrl;a.playbackRate=this.state.rate;
   this.mediaMetadata(this.state.track??track);await a.play();if(generation!==this.generation)return;this.publish({loading:false});
  }catch(e){if(generation===this.generation)this.publish({loading:false,playing:false,error:e instanceof Error?e.message:String(e)});}
 }
 async resume(){
  if(!this.state.track)return;
  const a=this.init();if(!a.src){await this.load(this.state.track,true);return;}
  try{await a.play();this.publish({error:""});}catch(e){this.publish({error:String(e)});}
 }
 pause(){this.audio?.pause();}
 async toggle(){if(this.state.playing)this.pause();else await this.resume();}
 seek(position:number){const a=this.audio;if(!a||!Number.isFinite(a.duration))return;this.sample();this.point=null;this.checkpoint();a.currentTime=Math.max(0,Math.min(position,a.duration));this.updatePosition();}
 setRate(rate:number){if(!Number.isFinite(rate)||rate<0.5||rate>3)return;this.sample();if(this.audio)this.audio.playbackRate=rate;this.publish({rate});}
 setRepeat(repeat:RepeatMode){this.publish({repeat});}
 toggleShuffle(){
  if(this.state.shuffle){this.publish({shuffle:false});return;}
  const played=this.state.queue.slice(0,this.state.index+1);const rest=shuffled(this.state.queue.slice(this.state.index+1));
  this.publish({shuffle:true,queue:[...played,...rest]});
 }
 private async advance(manual:boolean){
  if(!manual&&this.state.repeat==="one"&&this.state.track){await this.load(this.state.track,false);return;}
  let index=this.state.index+1;
  if(index>=this.state.queue.length){if(this.state.repeat==="all")index=0;else return;}
  const track=this.state.queue[index];if(track){this.publish({index});await this.load(track,manual);}
 }
 async playQueueIndex(index:number){
  if(!Number.isInteger(index)||index===this.state.index)return;
  const track=this.state.queue[index];if(track){this.publish({index});await this.load(track,true);}
 }
 async next(){await this.advance(true);}
 async previous(){
  if(this.state.position>3){this.seek(0);return;}
  const index=Math.max(0,this.state.index-1);const track=this.state.queue[index];if(track){this.publish({index});await this.load(track,true);}
 }
}
export const player=new AudioEngine();
