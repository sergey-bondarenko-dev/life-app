import {test,expect} from "@playwright/test";
let testAudioId=0;
function silenceWav(seconds=12){
 const rate=8000,count=rate*seconds,buffer=Buffer.alloc(44+count*2);
 buffer.write("RIFF",0);buffer.writeUInt32LE(buffer.length-8,4);buffer.write("WAVEfmt ",8);buffer.writeUInt32LE(16,16);buffer.writeUInt16LE(1,20);buffer.writeUInt16LE(1,22);buffer.writeUInt32LE(rate,24);buffer.writeUInt32LE(rate*2,28);buffer.writeUInt16LE(2,32);buffer.writeUInt16LE(16,34);buffer.write("data",36);buffer.writeUInt32LE(count*2,40);buffer.writeInt16LE(++testAudioId,44);return buffer;
}
test("music import, metadata, playlists, playback, compact history, export and module navigation",async({page})=>{
 await page.goto("/");
 await page.getByRole("link",{name:"Музыка",exact:true}).click();
 await page.locator('input[type="file"]').setInputFiles([{name:"Test A.wav",mimeType:"audio/wav",buffer:silenceWav()},{name:"Test B.wav",mimeType:"audio/wav",buffer:silenceWav()}]);
 await expect(page.getByText("Обработано треков: 2")).toBeVisible();
 await expect(page.getByRole("region",{name:"Источники музыки"})).toHaveCount(0);
 await expect(page.getByRole("region",{name:"Плейлисты"}).getByRole("button").first()).toHaveAccessibleName("Вся музыка");
 await page.getByRole("button",{name:"Создать плейлист",exact:true}).click();
 await page.getByLabel("Название плейлиста").fill("Test list");
 await page.getByRole("button",{name:"Создать",exact:true}).click();
 await page.getByRole("button",{name:"Добавить треки",exact:true}).click();
 await page.getByRole("checkbox",{name:/Test A/}).check();
 await page.getByRole("button",{name:"Добавить (1)",exact:true}).click();
 await expect(page.getByRole("button",{name:"Слушать Test A",exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Коллекция",exact:true}).click();
 await page.getByRole("button",{name:"Вся музыка",exact:true}).click();
 await page.getByRole("button",{name:"Метаданные Test A",exact:true}).click();
 const editor=page.getByRole("dialog",{name:"Метаданные трека"});
 await editor.getByRole("textbox",{name:"Поиск или новое значение: Теги"}).fill("тест");
 await editor.getByRole("button",{name:"Создать тег",exact:true}).click();
 await expect(editor.getByRole("button",{name:"Убрать тест"})).toBeVisible();
 await editor.getByRole("combobox",{name:"Настроение",exact:true}).selectOption({label:"Спокойное"});
 await editor.getByRole("button",{name:"Сохранить",exact:true}).click();
 await page.getByRole("button",{name:"Метаданные Test A",exact:true}).click();
 await page.getByRole("combobox",{name:"Плейлист",exact:true}).selectOption({label:"Test list"});
 await editor.getByRole("button",{name:"Добавить в плейлист",exact:true}).click();
 await editor.getByRole("button",{name:"Закрыть редактор"}).click();
 await page.getByRole("button",{name:"Коллекция",exact:true}).click();
 await page.getByRole("button",{name:"Test list",exact:true}).click();
 await expect(page.getByRole("button",{name:"Слушать Test A",exact:true})).toHaveCount(1);
 await page.getByRole("button",{name:"Воспроизвести плейлист"}).click();
 await expect(page.getByRole("button",{name:"Пауза",exact:true})).toBeVisible();
 await page.getByRole("link",{name:"Тренировки",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Тренировки",exact:true})).toBeVisible();
 await page.getByRole("link",{name:"Музыка",exact:true}).click();
 await expect(page.getByRole("button",{name:"Пауза",exact:true})).toBeVisible();
 await page.waitForTimeout(1400);
 await page.getByRole("button",{name:"Пауза",exact:true}).click();
 await page.getByRole("button",{name:"Статистика",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Топ треков по времени"}).locator("..").getByText("Test A",{exact:false})).toBeVisible();
 const d=page.waitForEvent("download");
 await page.getByRole("button",{name:"Экспорт CSV"}).click();
 const download=await d;expect(download.suggestedFilename()).toMatch(/^listening-.*\.csv$/);
 const csv=await (await import("node:fs/promises")).readFile((await download.path())!,"utf8");
 expect(csv.split("\r\n")).toHaveLength(2);
 expect(csv).toContain("Test A");
 expect(Number(csv.split("\r\n")[1].split(",")[3].replaceAll('"',' '))).toBeGreaterThan(0);
});


test("folder handle persists without copying audio and rescans without duplicates",async({page})=>{
 await page.goto("/music");
 const bytes=[...silenceWav(3)];
 await page.evaluate(async data=>{
  const root=await navigator.storage.getDirectory();
  const dir=await root.getDirectoryHandle("Music Test",{create:true});
  const file=await dir.getFileHandle("Folder test.wav",{create:true});
  const writer=await file.createWritable();await writer.write(Uint8Array.from(data));await writer.close();
  Object.defineProperty(window,"showDirectoryPicker",{configurable:true,value:async()=>dir});
 },bytes);
 await page.getByRole("button",{name:"Выбрать папку с музыкой"}).click();
 await expect(page.getByText("Обработано треков: 1")).toBeVisible();
 await page.getByRole("button",{name:"Вся музыка",exact:true}).click();
 await expect(page.getByRole("button",{name:"Слушать Folder test"})).toHaveCount(1);
 await page.reload();
 await expect(page.getByRole("button",{name:"Вся музыка",exact:true})).toBeVisible();
 await expect(page.getByRole("button",{name:"Выбрать папку с музыкой"})).toHaveCount(0);
 await page.getByRole("button",{name:"Настройки",exact:true}).click();
 await page.getByRole("button",{name:"Обновить папку Music Test"}).click();
 await expect(page.getByText("Обработано треков: 1")).toBeVisible();
 await page.getByRole("button",{name:"Коллекция",exact:true}).click();
 await page.getByRole("button",{name:"Вся музыка",exact:true}).click();
 await expect(page.getByRole("button",{name:"Слушать Folder test"})).toHaveCount(1);
 const originalId=await page.evaluate(async()=>{const url="/src/features/music/storage/music-db.ts";const {musicDb}=await import(url);return (await musicDb.tracks.toArray())[0].id;});
 await page.getByRole("button",{name:"Метаданные Folder test",exact:true}).click();
 await page.getByLabel("Название трека",{exact:true}).fill("Renamed manually");
 await page.getByRole("button",{name:"Сохранить",exact:true}).click();
 await page.evaluate(async data=>{
  const root=await navigator.storage.getDirectory();const dir=await root.getDirectoryHandle("Music Test");
  const file=await dir.getFileHandle("New filename.wav",{create:true});const writer=await file.createWritable();await writer.write(Uint8Array.from(data));await writer.close();
  await dir.removeEntry("Folder test.wav");
 },bytes);
 await page.getByRole("button",{name:"Настройки",exact:true}).click();
 await page.getByRole("button",{name:"Обновить папку Music Test"}).click();
 await expect(page.getByText("Обработано треков: 1")).toBeVisible();
 await page.getByRole("button",{name:"Коллекция",exact:true}).click();
 await page.getByRole("button",{name:"Вся музыка",exact:true}).click();
 await expect(page.getByRole("button",{name:"Слушать Renamed manually",exact:true})).toHaveCount(1);
 const result=await page.evaluate(async()=>{const url="/src/features/music/storage/music-db.ts";const {musicDb}=await import(url);return {ids:(await musicDb.tracks.toArray()).map(t=>t.id),sources:await musicDb.sources.count()};});
 expect(result).toEqual({ids:[originalId],sources:1});
 const copies=await page.evaluate(()=>new Promise<number>((resolve,reject)=>{const req=indexedDB.open("life-app-music");req.onerror=()=>reject(req.error);req.onsuccess=()=>{const db=req.result;const count=db.transaction("blobs").objectStore("blobs").count();count.onsuccess=()=>{resolve(count.result);db.close()};count.onerror=()=>reject(count.error);};}));
 expect(copies).toBe(0);
 await page.getByRole("button",{name:"Слушать Renamed manually",exact:true}).click();
 await expect(page.getByRole("button",{name:"Пауза",exact:true})).toBeVisible();
});


test("stable mini player, expanded cover and local LRC lyrics",async({page})=>{
 await page.goto("/music");
 await page.locator('input[type=file]').setInputFiles([{name:"Short.wav",mimeType:"audio/wav",buffer:silenceWav(15)},{name:"A very long title to verify stable layout during track switch.wav",mimeType:"audio/wav",buffer:silenceWav(15)}]);
 await expect(page.getByText("Обработано треков: 2")).toBeVisible();
 await page.getByRole("button",{name:"Вся музыка",exact:true}).click();
 await page.getByRole("button",{name:"Слушать Short",exact:true}).click();
 await expect(page.getByRole("button",{name:"Пауза",exact:true})).toBeVisible();
 const mini=page.getByRole("region",{name:"Плеер",exact:true});const first=await mini.boundingBox();
 await page.getByRole("button",{name:"Слушать A very long title to verify stable layout during track switch",exact:true}).click();
 await expect(page.getByRole("button",{name:"Пауза",exact:true})).toBeVisible();
 const second=await mini.boundingBox();expect(first?.height).toEqual(second?.height);expect(first?.y).toEqual(second?.y);
 await page.getByRole("button",{name:"Развернуть плеер",exact:true}).click();
 const dialog=page.getByRole("dialog",{name:"Полноэкранный плеер"});
 await expect(dialog).toBeVisible();
 await dialog.getByRole("button",{name:"Текст песни",exact:true}).click();
 await dialog.getByRole("button",{name:"Добавить текст",exact:true}).click();
 await dialog.getByRole("textbox",{name:"Текст песни",exact:true}).fill("[00:00.00]Test line one\n[00:03.00]Test line two");
 await dialog.getByRole("button",{name:"Сохранить текст",exact:true}).click();
 await expect(dialog.getByRole("button",{name:"Test line one",exact:true})).toBeVisible();
 await dialog.getByRole("button",{name:"Пауза",exact:true}).click();
 await dialog.getByRole("button",{name:"Test line two",exact:true}).click();
 await expect(dialog.getByRole("button",{name:"Test line two",exact:true})).toHaveAttribute("aria-current","true");
 await dialog.getByRole("button",{name:"Свернуть плеер",exact:true}).click();
 await expect(dialog).not.toBeVisible();
 await page.reload();
 await page.getByRole("button",{name:"Вся музыка",exact:true}).click();
 await page.getByRole("button",{name:"Слушать A very long title to verify stable layout during track switch",exact:true}).click();
 await page.getByRole("button",{name:"Развернуть плеер",exact:true}).click();
 await expect(dialog.getByRole("button",{name:"Test line two",exact:true})).toBeVisible();
});

test("long track names do not overflow mobile listening statistics",async({page})=>{
 await page.setViewportSize({width:320,height:720});
 await page.goto("/music");
 const title="VeryLongTrackName".repeat(12);
 await page.locator('input[type=file]').setInputFiles([{name:title+".wav",mimeType:"audio/wav",buffer:silenceWav()}]);
 await expect(page.getByText("Обработано треков: 1")).toBeVisible();
 await page.getByRole("button",{name:"Вся музыка",exact:true}).click();
 await page.getByRole("button",{name:"Слушать "+title,exact:true}).click();
 await expect(page.getByRole("button",{name:"Пауза",exact:true})).toBeVisible();
 await page.waitForTimeout(1400);
 await page.getByRole("button",{name:"Пауза",exact:true}).click();
 await page.getByRole("button",{name:"Статистика",exact:true}).click();
 const row=page.getByText("1. "+title,{exact:true});
 await expect(row).toBeVisible();
 const layout=await row.evaluate(el=>({width:el.clientWidth,scrollWidth:el.scrollWidth,pageWidth:document.documentElement.clientWidth,pageScroll:document.documentElement.scrollWidth,timeRight:el.nextElementSibling!.getBoundingClientRect().right,cardRight:el.closest("section")!.getBoundingClientRect().right}));
 expect(layout.scrollWidth).toBeGreaterThan(layout.width);
 const overflow=await page.evaluate(()=>Array.from(document.querySelectorAll("body *")).filter(el=>el.getBoundingClientRect().right>document.documentElement.clientWidth+1&&getComputedStyle(el).display!=="none").map(el=>({tag:el.tagName,className:el.getAttribute("class"),right:Math.round(el.getBoundingClientRect().right)})));
 expect(layout.pageScroll,JSON.stringify(overflow)).toBeLessThanOrEqual(layout.pageWidth);
 expect(layout.timeRight).toBeLessThanOrEqual(layout.cardRight);
});



// Use real Chromium touch input so scrolling, gesture arbitration and click suppression are exercised.
test.describe("touch gestures and lyrics layout",()=>{
 test.use({hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
 test("swipe mini and full player, collapse from top and scroll to lyrics",async({page})=>{
  await page.goto("/music");
  await page.locator('input[type=file]').setInputFiles(["A","B","C"].map(name=>({name:name+".wav",mimeType:"audio/wav",buffer:silenceWav(30)})));
  await expect(page.getByText("Обработано треков: 3")).toBeVisible();
  await page.getByRole("button",{name:"Вся музыка",exact:true}).click();
  await page.getByRole("button",{name:"Слушать A",exact:true}).click();
  const mini=page.getByRole("region",{name:"Плеер",exact:true});
  await expect(mini.getByRole("button",{name:"Пауза",exact:true})).toBeVisible();
  await expect(mini.getByRole("button",{name:"Следующий трек"})).toHaveCount(0);
  const cdp=await page.context().newCDPSession(page);
  async function swipe(x:number,y:number,dx:number,dy:number,midpoint?:()=>Promise<void>){
   await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y}]});
   for(let i=1;i<=8;i++){await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:x+dx*i/8,y:y+dy*i/8}]});await page.waitForTimeout(20);if(i===4&&midpoint)await midpoint();}
   await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
  }
  const compact=await mini.getByRole("button",{name:"Развернуть плеер"}).boundingBox();expect(compact).not.toBeNull();
  const cy=compact!.y+compact!.height/2;
  await mini.locator(".swiper").evaluate(async el=>{
   // Inspect the actual shared engine at the beginning of the visual transition.
   const url="/src/features/music/playback/AudioEngine.ts";
   const {player}=await import(url);
   const swiper=(el as HTMLElement & {swiper:{on:(name:string,handler:()=>void)=>void}}).swiper;
   swiper.on("slideChangeTransitionStart",()=>el.setAttribute("data-track-at-transition-start",player.snapshot().track?.title??""));
  });
  await swipe(250,cy,-160,0,async()=>{
   const visible=await mini.locator(".swiper").evaluate(el=>{const frame=el.getBoundingClientRect();const next=el.querySelector(".swiper-slide-next")!.getBoundingClientRect();return Math.min(frame.right,next.right)-Math.max(frame.left,next.left);});
   expect(visible).toBeGreaterThan(0);
   expect(await page.evaluate(()=>navigator.mediaSession.metadata?.title)).toBe("A");
  });
  await expect(mini.locator(".swiper-slide-active").getByText("B",{exact:true})).toBeVisible();
  await expect(mini.locator(".swiper")).toHaveAttribute("data-track-at-transition-start","A");
  await expect.poll(()=>page.evaluate(()=>navigator.mediaSession.metadata?.title)).toBe("B");
  const dialog=page.getByRole("dialog",{name:"Полноэкранный плеер"});
  await expect(dialog).not.toBeVisible();
  await swipe(80,cy,160,0);
  await expect(mini.locator(".swiper-slide-active").getByText("A",{exact:true})).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>navigator.mediaSession.metadata?.title)).toBe("A");
  await mini.getByRole("button",{name:"Развернуть плеер"}).tap();
  await expect(dialog).toBeVisible();
  await expect.poll(async()=>Math.round((await dialog.boundingBox())?.y??-1)).toBe(0);
  const screen=dialog.getByRole("region",{name:"Сейчас играет"});
  const section=dialog.getByRole("region",{name:"Текст песни"});
  await expect(screen).toBeVisible();
  await expect(section).not.toBeInViewport();
  await swipe(310,320,-210,0);
  await expect(screen.getByRole("heading",{name:"B",exact:true})).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>navigator.mediaSession.metadata?.title)).toBe("B");
  await swipe(310,320,-210,0);
  await expect(screen.getByRole("heading",{name:"C",exact:true})).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>navigator.mediaSession.metadata?.title)).toBe("C");
  const slider=screen.getByRole("slider",{name:"Позиция воспроизведения"});
  const range=await slider.boundingBox();expect(range).not.toBeNull();
  await page.touchscreen.tap(range!.x+range!.width*.55,range!.y+range!.height/2);
  await expect.poll(async()=>Number(await slider.inputValue())).toBeGreaterThan(3);
  await swipe(75,320,210,0);
  await expect(screen.getByRole("heading",{name:"B",exact:true})).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>navigator.mediaSession.metadata?.title)).toBe("B");
  await swipe(195,200,0,500,async()=>{expect((await dialog.boundingBox())!.y).toBeGreaterThan(50);});
  await expect(dialog).not.toBeVisible();
  await expect(mini.locator(".swiper-slide-active").getByText("B",{exact:true})).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>navigator.mediaSession.metadata?.title)).toBe("B");
  await mini.getByRole("button",{name:"Развернуть плеер"}).tap();
  await expect(dialog).toBeVisible();
  await expect.poll(async()=>Math.round((await dialog.boundingBox())?.y??-1)).toBe(0);
  await swipe(195,650,0,-410);
  await expect(section).toBeInViewport();
  await expect(dialog).toBeVisible();
  await dialog.evaluate(el=>el.scrollTo(0,0));
  await screen.getByRole("button",{name:"Текст песни",exact:true}).tap();
  await expect(section.getByRole("button",{name:"Добавить текст",exact:true})).toBeInViewport();
  await section.getByRole("button",{name:"Добавить текст",exact:true}).tap();
  await section.getByRole("textbox",{name:"Текст песни",exact:true}).fill("Тестовый текст\nВторая строка");
  await section.getByRole("button",{name:"Сохранить текст",exact:true}).tap();
  await expect(section.getByText("Тестовый текст Вторая строка")).toBeVisible();
  await expect(dialog).toBeVisible();
  await cdp.detach();
 });
});



test("desktop drag and keyboard shortcuts preserve the same player controls",async({page})=>{
 await page.goto("/music");
 await page.locator('input[type=file]').setInputFiles(["A","B"].map(name=>({name:name+".wav",mimeType:"audio/wav",buffer:silenceWav(30)})));
 await expect(page.getByText("Обработано треков: 2")).toBeVisible();
 await page.getByRole("button",{name:"Вся музыка",exact:true}).click();
 await page.getByRole("button",{name:"Слушать A",exact:true}).click();
 const mini=page.getByRole("region",{name:"Плеер",exact:true});
 const expand=mini.getByRole("button",{name:"Развернуть плеер"});
 const box=await expand.boundingBox();expect(box).not.toBeNull();
 await page.mouse.move(box!.x+box!.width*.8,box!.y+box!.height/2);
 await page.mouse.down();
 await page.mouse.move(box!.x+box!.width*.2,box!.y+box!.height/2,{steps:10});
 await page.mouse.up();
 await expect(mini.locator(".swiper-slide-active").getByText("B",{exact:true})).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>navigator.mediaSession.metadata?.title)).toBe("B");
 const dialog=page.getByRole("dialog",{name:"Полноэкранный плеер"});
 await expect(dialog).not.toBeVisible();
 await expand.focus();
 await expand.press("ArrowLeft");
 await expect(mini.locator(".swiper-slide-active").getByText("A",{exact:true})).toBeVisible();
  await expect.poll(()=>page.evaluate(()=>navigator.mediaSession.metadata?.title)).toBe("A");
 await mini.getByRole("progressbar").click();
 await expect(dialog).toBeVisible();
 await page.keyboard.press("Escape");
 await expect(dialog).not.toBeVisible();
});



test("cover size and vertical position do not change between tracks, dock has no gap",async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto("/music");
 const titles=["A","B very long track title ".repeat(7).trim(),"C"];
 await page.locator('input[type=file]').setInputFiles(titles.map(name=>({name:name+".wav",mimeType:"audio/wav",buffer:silenceWav(30)})));
 await expect(page.getByText("Обработано треков: 3")).toBeVisible();
 await page.getByRole("button",{name:"Вся музыка",exact:true}).click();
 await page.evaluate(async()=>{
  const url="/src/features/music/storage/music-db.ts";
  const {musicDb}=await import(url);
  const tracks=(await musicDb.tracks.toArray()).sort((a,b)=>a.embedded.title.localeCompare(b.embedded.title));
  for(let i=0;i<2;i++){
   const canvas=document.createElement("canvas");
   canvas.width=i?90:220;canvas.height=i?220:90;
   const ctx=canvas.getContext("2d")!;ctx.fillStyle=i?"#3858e9":"#9ea9ca";ctx.fillRect(0,0,canvas.width,canvas.height);
   const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error("No test cover"))));
   const id="layout-cover-"+i;
   await musicDb.covers.put({id,blob});
   await musicDb.tracks.update(tracks[i].id,{embedded:{...tracks[i].embedded,coverId:id,artist:i?"Very long artist ".repeat(8):"Artist",album:i?"Long album title":""}});
  }
 });
 const rows=page.locator("article .music-cover-frame");
 await expect(rows).toHaveCount(3);
 await expect(rows.locator("img")).toHaveCount(2);
 await page.getByRole("button",{name:"Слушать A",exact:true}).click();
 const mini=page.getByRole("region",{name:"Плеер",exact:true});
 await expect(mini.getByRole("button",{name:"Пауза",exact:true})).toBeVisible();
 const nav=page.getByRole("navigation",{name:"Музыкальные разделы"});
 const miniBox=await mini.boundingBox(),navBox=await nav.boundingBox();
 expect(Math.abs(miniBox!.y+miniBox!.height-navBox!.y)).toBeLessThan(1);
 await expect(nav.getByRole("button",{name:"Коллекция"})).toHaveText("");
 await expect(nav.getByRole("button",{name:"Настройки"})).toHaveText("");
 await expect(nav.getByRole("button",{name:"Статистика"})).toHaveText("");
 await mini.getByRole("button",{name:"Развернуть плеер"}).click();
 const dialog=page.getByRole("dialog",{name:"Полноэкранный плеер"});
 await expect.poll(async()=>Math.round((await dialog.boundingBox())?.y??-1)).toBe(0);
 const slide=dialog.locator(".swiper-slide-active");
 const art=slide.locator(".music-full-cover");
 const title=slide.getByRole("heading",{level:2});
 async function geometry(){
  const [coverBox,titleBox]=await Promise.all([art.boundingBox(),title.boundingBox()]);
  expect(coverBox).not.toBeNull();expect(titleBox).not.toBeNull();
  expect(Math.abs(coverBox!.width-coverBox!.height)).toBeLessThan(1);
  const img=art.locator("img");
  if(await img.count()){
   await expect.poll(()=>img.evaluate(el=>(el as HTMLImageElement).complete)).toBe(true);
   const imgBox=await img.boundingBox();expect(imgBox!.width).toBeCloseTo(coverBox!.width-2,0);expect(imgBox!.height).toBeCloseTo(coverBox!.height-2,0);
  }
  return {...coverBox!,titleY:titleBox!.y};
 }
 const first=await geometry();
 await dialog.getByRole("button",{name:"Следующий трек"}).click();
 await expect.poll(()=>page.evaluate(()=>navigator.mediaSession.metadata?.title)).toBe(titles[1]);
 await expect(title).toHaveText(titles[1]);
 const second=await geometry();
 await dialog.getByRole("button",{name:"Следующий трек"}).click();
 await expect.poll(()=>page.evaluate(()=>navigator.mediaSession.metadata?.title)).toBe("C");
 await expect(title).toHaveText("C");
 const third=await geometry();
 expect(second).toEqual(first);expect(third).toEqual(first);
 await page.setViewportSize({width:320,height:680});
 await expect.poll(async()=>Math.round((await dialog.getByRole("region",{name:"Сейчас играет"}).boundingBox())!.height)).toBe(680);
 const small=await geometry();expect(small.width).toBeLessThan(first.width);expect(small.width).toBeGreaterThan(200);
 await dialog.getByRole("button",{name:"Предыдущий трек"}).click();
 await expect.poll(()=>page.evaluate(()=>navigator.mediaSession.metadata?.title)).toBe(titles[1]);
 expect(await geometry()).toEqual(small);
});




test("empty connected folder does not trigger first-run setup on reload",async({page})=>{
 await page.goto("/music");
 await expect(page.getByRole("heading",{name:"Начнём с музыки"})).toBeVisible();
 await page.evaluate(async()=>{
  const root=await navigator.storage.getDirectory();
  const dir=await root.getDirectoryHandle("Empty Music",{create:true});
  Object.defineProperty(window,"showDirectoryPicker",{configurable:true,value:async()=>dir});
 });
 await page.getByRole("button",{name:"Выбрать папку с музыкой"}).click();
 await expect(page.getByText("Обработано треков: 0")).toBeVisible();
 await expect(page.getByRole("button",{name:"Вся музыка",exact:true})).toBeVisible();
 await expect(page.getByRole("region",{name:"Источники музыки"})).toHaveCount(0);
 await page.reload();
 await expect(page.getByRole("button",{name:"Вся музыка",exact:true})).toBeVisible();
 await expect(page.getByRole("button",{name:"Выбрать папку с музыкой"})).toHaveCount(0);
 await page.getByRole("button",{name:"Вся музыка",exact:true}).click();
 await expect(page.getByText("В подключённых папках пока нет музыки.")).toBeVisible();
 await page.getByRole("button",{name:"Открыть настройки источников"}).click();
 await expect(page.getByRole("button",{name:"Обновить папку Empty Music"})).toBeVisible();
});




test("exact copies share one track, metadata overrides and catalog colors survive reimport",async({page})=>{
 await page.goto("/music");
 const copy=silenceWav(30),different=silenceWav(30);
 await page.locator('input[type=file]').setInputFiles([{name:"A.wav",mimeType:"audio/wav",buffer:copy},{name:"A renamed.wav",mimeType:"audio/wav",buffer:copy},{name:"B.wav",mimeType:"audio/wav",buffer:different}]);
 await expect(page.getByText("Обработано треков: 3")).toBeVisible();
 await page.getByRole("button",{name:"Вся музыка",exact:true}).click();
 await expect(page.locator("article")).toHaveCount(2);
 await expect(page.getByRole("button",{name:"Слушать A renamed",exact:true})).toHaveCount(0);
 await page.getByRole("button",{name:"Метаданные A",exact:true}).click();
 const edit=page.getByRole("dialog",{name:"Метаданные трека"});
 await expect(edit).toBeVisible();
 await edit.getByLabel("Название трека",{exact:true}).fill("A edited");
 await edit.getByLabel("Исполнитель",{exact:true}).fill("My artist");
 await edit.getByLabel("Альбом",{exact:true}).fill("My album");
 await edit.getByRole("textbox",{name:"Поиск или новое значение: Жанры"}).fill("Jazz");
 await edit.getByRole("button",{name:"Создать жанр",exact:true}).click();
 await expect(edit.getByRole("button",{name:"Убрать Jazz"})).toBeVisible();
 await edit.getByRole("textbox",{name:"Поиск или новое значение: Теги"}).fill("Focus");
 await edit.getByRole("button",{name:"Создать тег",exact:true}).click();
 await expect(edit.getByRole("button",{name:"Убрать Focus"})).toBeVisible();
 await edit.getByRole("combobox",{name:"Настроение",exact:true}).selectOption({label:"Радостное"});
 await edit.getByRole("button",{name:"Сохранить",exact:true}).click();
 await expect(edit).not.toBeVisible();
 await page.getByRole("button",{name:"Слушать A edited",exact:true}).click();
 const mini=page.getByRole("region",{name:"Плеер",exact:true});
 await expect(mini).toHaveAttribute("data-mood-palette","green");
 await expect(mini.getByText("My artist",{exact:true})).toBeVisible();
 await mini.getByRole("button",{name:"Развернуть плеер"}).click();
 const full=page.getByRole("dialog",{name:"Полноэкранный плеер"});
 await expect(full).toHaveAttribute("data-mood-palette","green");
 await full.getByRole("button",{name:"Следующий трек"}).click();
 await expect.poll(()=>page.evaluate(()=>navigator.mediaSession.metadata?.title)).toBe("B");
 await expect(full).toHaveAttribute("data-mood-palette","default");
 await full.getByRole("button",{name:"Свернуть плеер"}).click();
 await page.getByRole("button",{name:"Настройки",exact:true}).click();
 await page.getByRole("button",{name:"Редактировать Focus",exact:true}).click();
 await page.getByRole("textbox",{name:"Название тега",exact:true}).fill("Concentrate");
 await page.getByRole("button",{name:"Сохранить",exact:true}).click();
 await page.getByRole("button",{name:"Редактировать Радостное",exact:true}).click();
 await page.getByRole("combobox",{name:"Цвет настроения",exact:true}).selectOption("violet");
 await page.getByRole("button",{name:"Сохранить",exact:true}).click();
 await page.locator('input[type=file]').setInputFiles({name:"Yet another name.wav",mimeType:"audio/wav",buffer:copy});
 await expect(page.getByText("Обработано треков: 1")).toBeVisible();
 await page.reload();
 await page.getByRole("button",{name:"Вся музыка",exact:true}).click();
 await expect(page.locator("article")).toHaveCount(2);
 const edited=page.locator("article").filter({has:page.getByRole("button",{name:"Слушать A edited",exact:true})});
 await expect(edited.getByText(/Concentrate/)).toBeVisible();
 await expect(edited.getByText(/My artist/)).toBeVisible();
 await edited.getByRole("button",{name:"Слушать A edited"}).click();
 await expect(page.getByRole("region",{name:"Плеер",exact:true})).toHaveAttribute("data-mood-palette","violet");
 const counts=await page.evaluate(async()=>{const url="/src/features/music/storage/music-db.ts";const {musicDb}=await import(url);return {tracks:await musicDb.tracks.count(),blobs:await musicDb.blobs.count(),sources:await musicDb.sources.count()};});
 expect(counts).toEqual({tracks:2,blobs:2,sources:2});
});



test("system mood and genre playlists are dynamic, separate and pinnable",async({page})=>{
 await page.goto("/music");
 await page.locator('input[type=file]').setInputFiles(["A","B"].map(name=>({name:name+".wav",mimeType:"audio/wav",buffer:silenceWav(30)})));
 await expect(page.getByText("Обработано треков: 2")).toBeVisible();
 const pinned=page.getByRole("region",{name:"Закреплённые системные плейлисты"});
 await expect(pinned.getByRole("button",{name:"Радостное",exact:true})).toHaveCount(0);
 await page.getByRole("button",{name:"Вся музыка",exact:true}).click();
 async function assign(name:string,mood:string,genre?:string){
  await page.getByRole("button",{name:"Метаданные "+name,exact:true}).click();
  const editor=page.getByRole("dialog",{name:"Метаданные трека"});
  await editor.getByRole("combobox",{name:"Настроение",exact:true}).selectOption({label:mood});
  if(genre){
   await editor.getByRole("textbox",{name:"Поиск или новое значение: Жанры"}).fill(genre);
   await editor.getByRole("button",{name:"Создать жанр",exact:true}).click();
   await expect(editor.getByRole("button",{name:"Убрать "+genre})).toBeVisible();
  }
  await editor.getByRole("button",{name:"Сохранить",exact:true}).click();
  await expect(editor).not.toBeVisible();
 }
 await assign("A","Радостное","Jazz");await assign("B","Грустное","Rock");
 await page.getByRole("button",{name:"Назад к коллекции",exact:true}).click();
 await page.getByRole("button",{name:"Все системные плейлисты",exact:true}).click();
 const moods=page.getByRole("region",{name:"По настроению"}),genres=page.getByRole("region",{name:"По жанру"});
 await expect(moods.getByRole("button",{name:"Грустное",exact:true})).toBeVisible();
 await moods.getByRole("button",{name:"Закрепить Радостное",exact:true}).click();
 await genres.getByRole("button",{name:"Закрепить Jazz",exact:true}).click();
 await page.getByRole("textbox",{name:"Поиск системных плейлистов"}).fill("Jazz");
 await expect(genres.getByRole("button",{name:"Jazz",exact:true})).toBeVisible();
 await expect(genres.getByRole("button",{name:"Rock",exact:true})).toHaveCount(0);
 await page.getByRole("button",{name:"Назад к коллекции",exact:true}).click();
 await expect(pinned.getByRole("button",{name:"Радостное",exact:true})).toBeVisible();
 await expect(pinned.getByRole("button",{name:"Jazz",exact:true})).toBeVisible();
 await expect(pinned.getByRole("button",{name:"Грустное",exact:true})).toHaveCount(0);
 await expect(pinned.getByRole("button",{name:"Rock",exact:true})).toHaveCount(0);
 await expect(page.getByRole("region",{name:"Плейлисты",exact:true}).getByRole("button")).toHaveCount(1);
 await page.reload();
 await expect(pinned.getByRole("button",{name:"Радостное",exact:true})).toBeVisible();
 await pinned.getByRole("button",{name:"Радостное",exact:true}).click();
 await expect(page.getByRole("button",{name:"Слушать A",exact:true})).toBeVisible();
 await expect(page.getByRole("button",{name:"Слушать B",exact:true})).toHaveCount(0);
 await expect(page.getByRole("button",{name:"Добавить треки",exact:true})).toHaveCount(0);
 await page.getByRole("button",{name:"Назад к коллекции",exact:true}).click();
 await page.getByRole("button",{name:"Вся музыка",exact:true}).click();
 await assign("B","Радостное");
 await page.getByRole("button",{name:"Назад к коллекции",exact:true}).click();
 await pinned.getByRole("button",{name:"Радостное",exact:true}).click();
 await expect(page.getByRole("button",{name:"Слушать A",exact:true})).toBeVisible();
 await expect(page.getByRole("button",{name:"Слушать B",exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Открепить Радостное",exact:true}).click();
 await page.getByRole("button",{name:"Назад к коллекции",exact:true}).click();
 await expect(pinned.getByRole("button",{name:"Радостное",exact:true})).toHaveCount(0);
 await pinned.getByRole("button",{name:"Jazz",exact:true}).click();
 await expect(page.getByRole("button",{name:"Слушать A",exact:true})).toBeVisible();
 await expect(page.getByRole("button",{name:"Слушать B",exact:true})).toHaveCount(0);
 await page.getByRole("button",{name:"Назад к коллекции",exact:true}).click();
 await page.getByRole("button",{name:"Все системные плейлисты",exact:true}).click();
 await expect(moods.getByRole("button",{name:"Радостное",exact:true})).toBeVisible();
 await expect(moods.getByRole("button",{name:"Закрепить Радостное",exact:true})).toBeVisible();
});
