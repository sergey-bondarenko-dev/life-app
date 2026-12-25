export interface LyricLine { time: number; text: string }
export function parseLrc(source:string):LyricLine[]{
 const offsetMatch=source.match(/^\s*\[offset\s*:\s*([+-]?\d+)\s*\]/im);
 const offset=offsetMatch?Number(offsetMatch[1])/1000:0;
 const lines:LyricLine[]=[];
 for(const raw of source.split(/\r?\n/)){
  const stamps=[...raw.matchAll(/\[(\d{1,4}):(\d{2})(?:[.:](\d{1,3}))?\]/g)];
  const text=raw.replace(/\[\d{1,4}:\d{2}(?:[.:]\d{1,3})?\]/g,"").trim();
  if(!text)continue;
  for(const stamp of stamps){
   const seconds=Number(stamp[2]);if(seconds>=60)continue;
   const fraction=stamp[3]?Number("0."+stamp[3]):0;
   lines.push({time:Math.max(0,Number(stamp[1])*60+seconds+fraction+offset),text});
  }
 }
 return lines.sort((a,b)=>a.time-b.time);
}
export function activeLyricIndex(lines:LyricLine[],position:number):number{
 let lo=0,hi=lines.length-1,answer=-1;
 while(lo<=hi){const mid=(lo+hi)>>1;if(lines[mid].time<=position){answer=mid;lo=mid+1;}else hi=mid-1;}
 return answer;
}
