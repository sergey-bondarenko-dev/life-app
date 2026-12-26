import { chromium, expect } from "@playwright/test";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { readFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, dirname, basename, resolve } from "node:path";
const remoteUrl=process.env.LIFE_APP_PWA_URL;
const url=remoteUrl??"http://127.0.0.1:4174/";
const server=remoteUrl?null:spawn(process.execPath,["node_modules/vite/bin/vite.js","preview","--host","127.0.0.1","--port","4174","--strictPort"],{stdio:"pipe",windowsHide:true});
let context;
const tempRoot=resolve(tmpdir()); const profile=await mkdtemp(join(tempRoot,"life-pwa-"));
try {
  let ready=false;
  for(let i=0;i<60;i++){
    if(server&&server.exitCode!==null) throw new Error("Vite preview exited");
    try{const response=await fetch(url); if(response.ok){ready=true;break;}}catch{}
    await delay(250);
  }
  if(!ready)throw new Error("Preview server not ready");
  
  context=await chromium.launchPersistentContext(profile,{channel:"msedge",headless:true,viewport:{width:390,height:844},serviceWorkers:"allow",acceptDownloads:true});
  const page=await context.newPage();
  const cdp=await context.newCDPSession(page);
  await page.goto(url);
  await page.getByRole("heading",{name:"Life App",exact:true}).waitFor();
  await page.getByRole("link",{name:"Открыть тренировки",exact:true}).click();
  await page.waitForFunction(async()=>Boolean((await navigator.serviceWorker.getRegistration())?.active),null,{polling:250,timeout:40000});
  await page.goto(new URL("/training",url).href);
  await page.waitForFunction(()=>navigator.serviceWorker.controller!==null,null,{polling:250,timeout:20000});
  const manifest=await cdp.send("Page.getAppManifest");
  const errors=await cdp.send("Page.getInstallabilityErrors");
  console.log("Installability errors:",JSON.stringify(errors.installabilityErrors));
  expect(errors.installabilityErrors).toEqual([]);
  expect(JSON.parse(manifest.data).display).toBe("standalone");
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole("heading",{name:"Тренировки"})).toBeVisible();
  await page.getByRole("button",{name:"Импортировать программу"}).click();
  await page.locator("input[type=file]").setInputFiles({name:"program.json",mimeType:"application/json",buffer:await readFile("examples/program.json")});
  await page.getByRole("button",{name:"Сохранить программу"}).click();
  await page.getByRole("button",{name:"A",exact:true}).click();
  await page.getByRole("button",{name:"Записать подход"}).first().click();
  await expect(page.getByText("1. 10 повт.",{exact:true})).toBeVisible();
  await page.reload();
  await expect(page.getByText("1. 10 повт.",{exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Завершить тренировку"}).click();
  await page.getByRole("button",{name:"История",exact:true}).click();
  const d=page.waitForEvent("download");
  await page.getByRole("button",{name:"CSV",exact:true}).click();
  expect((await d).suggestedFilename()).toMatch(/^workouts-.*\.csv$/);
  console.log("PASS: installable manifest, service-worker control, reload, workout and export offline");
  await page.getByRole("link",{name:"Музыка",exact:true}).click();
  const wav=Buffer.alloc(44+8000*2*6);wav.write("RIFF",0);wav.writeUInt32LE(wav.length-8,4);wav.write("WAVEfmt ",8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(8000,24);wav.writeUInt32LE(16000,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write("data",36);wav.writeUInt32LE(wav.length-44,40);
  await page.locator('input[type=file]').setInputFiles({name:"Offline test.wav",mimeType:"audio/wav",buffer:wav});
  await expect(page.getByText("Обработано треков: 1")).toBeVisible();
  await page.getByRole("button",{name:"Вся музыка",exact:true}).click();
  await page.getByRole("button",{name:"Слушать Offline test",exact:true}).click();
  await expect(page.getByRole("button",{name:"Пауза",exact:true})).toBeVisible();
  await delay(1200);
  await page.getByRole("button",{name:"Пауза",exact:true}).click();
  await page.reload();
  await page.getByRole("button",{name:"Вся музыка",exact:true}).click();
  await expect(page.getByRole("button",{name:"Слушать Offline test",exact:true})).toBeVisible();
  console.log("PASS: offline music import, playback and retained file");

}finally{
  await context?.close();
  if(dirname(resolve(profile))===tempRoot&&basename(profile).startsWith("life-pwa-"))await rm(profile,{recursive:true,force:true}).catch(()=>{});
  server?.kill();
}
