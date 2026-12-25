import {test,expect} from "@playwright/test";
function silenceWav(seconds=12){
 const rate=8000,count=rate*seconds,buffer=Buffer.alloc(44+count*2);
 buffer.write("RIFF",0);buffer.writeUInt32LE(buffer.length-8,4);buffer.write("WAVEfmt ",8);buffer.writeUInt32LE(16,16);buffer.writeUInt16LE(1,20);buffer.writeUInt16LE(1,22);buffer.writeUInt32LE(rate,24);buffer.writeUInt32LE(rate*2,28);buffer.writeUInt16LE(2,32);buffer.writeUInt16LE(16,34);buffer.write("data",36);buffer.writeUInt32LE(count*2,40);return buffer;
}
test("music import, metadata, playlists, playback, compact history, export and module navigation",async({page})=>{
 await page.goto("/");
 await page.getByRole("link",{name:"Музыка",exact:true}).click();
 await page.locator('input[type="file"]').setInputFiles([{name:"Test A.wav",mimeType:"audio/wav",buffer:silenceWav()},{name:"Test B.wav",mimeType:"audio/wav",buffer:silenceWav()}]);
 await expect(page.getByText("Обработано треков: 2")).toBeVisible();
 await page.getByRole("button",{name:"Плейлисты",exact:true}).click();
 await page.getByLabel("Название плейлиста").fill("Test list");
 await page.getByRole("button",{name:"Создать",exact:true}).click();
 await page.getByRole("button",{name:"Медиатека",exact:true}).click();
 await page.getByRole("button",{name:"Теги Test A"}).click();
 await page.getByLabel("Теги через запятую").fill("тест, спокойствие");
 await page.getByLabel("Настроение").fill("спокойное");
 await page.getByRole("button",{name:"Сохранить",exact:true}).click();
 await page.getByRole("button",{name:"Теги Test A"}).click();
 await page.getByRole("combobox",{name:"Плейлист",exact:true}).selectOption({label:"Test list"});
 await page.getByRole("combobox",{name:"Плейлист",exact:true}).locator("..").getByRole("button").click();
 await page.getByRole("button",{name:"Плейлисты",exact:true}).click();
 await page.getByRole("button",{name:"Test list · 1"}).click();
 await expect(page.getByRole("button",{name:"Test A",exact:true})).toBeVisible();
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
 await expect(page.getByRole("button",{name:"Слушать Folder test"})).toHaveCount(1);
 await page.reload();
 await page.getByRole("button",{name:"Обновить папку Music Test"}).click();
 await expect(page.getByText("Обработано треков: 1")).toBeVisible();
 await expect(page.getByRole("button",{name:"Слушать Folder test"})).toHaveCount(1);
 const copies=await page.evaluate(()=>new Promise<number>((resolve,reject)=>{const req=indexedDB.open("life-app-music");req.onerror=()=>reject(req.error);req.onsuccess=()=>{const db=req.result;const count=db.transaction("blobs").objectStore("blobs").count();count.onsuccess=()=>{resolve(count.result);db.close()};count.onerror=()=>reject(count.error);};}));
 expect(copies).toBe(0);
 await page.getByRole("button",{name:"Слушать Folder test"}).click();
 await expect(page.getByRole("button",{name:"Пауза",exact:true})).toBeVisible();
});


test("stable mini player, expanded cover and local LRC lyrics",async({page})=>{
 await page.goto("/music");
 await page.locator('input[type=file]').setInputFiles([{name:"Short.wav",mimeType:"audio/wav",buffer:silenceWav(15)},{name:"A very long title to verify stable layout during track switch.wav",mimeType:"audio/wav",buffer:silenceWav(15)}]);
 await expect(page.getByText("Обработано треков: 2")).toBeVisible();
 await page.getByRole("button",{name:"Слушать Short",exact:true}).click();
 await expect(page.getByRole("button",{name:"Пауза",exact:true})).toBeVisible();
 const mini=page.getByRole("region",{name:"Плеер",exact:true});const first=await mini.boundingBox();
 await page.getByRole("button",{name:"Слушать A very long title to verify stable layout during track switch",exact:true}).click();
 await expect(page.getByRole("button",{name:"Пауза",exact:true})).toBeVisible();
 const second=await mini.boundingBox();expect(first?.height).toEqual(second?.height);expect(first?.y).toEqual(second?.y);
 await page.getByRole("button",{name:"Развернуть плеер",exact:true}).click();
 const dialog=page.getByRole("dialog",{name:"Полноэкранный плеер"});
 await expect(dialog).toBeVisible();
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
 await page.getByRole("button",{name:"Слушать A very long title to verify stable layout during track switch",exact:true}).click();
 await page.getByRole("button",{name:"Развернуть плеер",exact:true}).click();
 await expect(dialog.getByRole("button",{name:"Test line two",exact:true})).toBeVisible();
});
