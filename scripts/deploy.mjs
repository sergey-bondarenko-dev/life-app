// Builds and deploys only public assets; no source or local training records are uploaded.
import {spawnSync} from "node:child_process";
import {cp, mkdir, rm, writeFile, readdir} from "node:fs/promises";
import {resolve,dirname,join} from "node:path";
const root=resolve(import.meta.dirname,"..");
const output=resolve(root,".vercel","output");
if(dirname(output)!==join(root,".vercel"))throw new Error("Unexpected output directory");
const run=(args)=>{const r=spawnSync("npm",args,{cwd:root,stdio:"inherit",shell:process.platform==="win32"});if(r.status!==0)throw new Error("Command failed: "+args.join(" "));};
run(["run","build"]);
await rm(output,{recursive:true,force:true});
await mkdir(output,{recursive:true});
await cp(join(root,"dist"),join(output,"static"),{recursive:true});
const files=await readdir(join(output,"static"),{recursive:true});
if(files.some(f=>/phase-4-november|backup|\.env|\.csv$/i.test(f)))throw new Error("Private training data detected");
await writeFile(join(output,"config.json"),JSON.stringify({version:3,routes:[{src:"^/(music|training)/?$",dest:"/index.html"},{handle:"filesystem"}]}));
run(["exec","--yes","--package","vercel@69.10.0","--","vercel","deploy","--prebuilt","--prod","--yes"]);
