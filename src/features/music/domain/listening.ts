export interface PlaybackPoint {position:number;wallMs:number;rate:number}
/** Track actual playback time, excluding seeks and time while not playing. */
export function listenedDelta(previous:PlaybackPoint,current:PlaybackPoint):number{
 const mediaMs=(current.position-previous.position)*1000;
 const wallMs=current.wallMs-previous.wallMs;
 if(wallMs<=0||mediaMs<=0||previous.rate<=0)return 0;
 const mediaWall=mediaMs/previous.rate;
 // Large jumps are seeks, not playback. Small timer jitter is bounded by the wall clock.
 if(mediaWall>wallMs+1500)return 0;
 return Math.round(Math.min(wallMs,mediaWall));
}
