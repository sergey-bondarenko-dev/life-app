import {useLiveQuery} from "dexie-react-hooks";
import {useEffect,useState} from "react";
import {Music} from "lucide-react";
import {musicDb} from "../storage/music-db";

export function TrackCover({id,large=false,active=false}:{id?:string;large?:boolean;active?:boolean}){
 const blob=useLiveQuery(async()=>id?(await musicDb.covers.get(id))?.blob:undefined,[id]);
 const [preview,setPreview]=useState<{blob:Blob;url:string}|null>(null);
 useEffect(()=>{
  if(!blob)return;
  const url=URL.createObjectURL(blob);
  setPreview({blob,url});
  return()=>URL.revokeObjectURL(url);
 },[blob]);
 const url=preview?.blob===blob?preview?.url:undefined;
 const size=large?"music-full-cover":"size-12 shrink-0";
 return <span className={size+" music-cover-frame flex items-center justify-center overflow-hidden rounded-[4px] border bg-brand-soft text-brand "+(active?"border-primary":"border-border")} aria-hidden="true">
  {url?<img className="block h-full w-full object-cover" alt="" src={url} draggable={false}/> : <Music size={large?80:23}/>}
 </span>;
}
