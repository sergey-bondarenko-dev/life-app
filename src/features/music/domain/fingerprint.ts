import {sha256} from "@noble/hashes/sha2.js";
import {bytesToHex} from "@noble/hashes/utils.js";

/** Incremental hash: no complete audio file is loaded into memory just to identify it. */
export async function fingerprintBlob(blob:Blob){
 const hash=sha256.create();
 const reader=blob.stream().getReader();
 try{for(;;){const {done,value}=await reader.read();if(done)break;hash.update(value);}}
 finally{reader.releaseLock();}
 return bytesToHex(hash.digest());
}
export function fingerprintBytes(bytes:Uint8Array){return bytesToHex(sha256(bytes));}
