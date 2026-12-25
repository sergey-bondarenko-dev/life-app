import { test, expect } from "@playwright/test";
test("import, record, reload, finish and export", async ({page})=>{
  await page.goto("/training");
  await page.getByRole("button",{name:"Импортировать программу"}).click();
  await page.locator('input[type="file"]').setInputFiles({
    name:"training.json", mimeType:"application/json", buffer:Buffer.from(JSON.stringify({
      schemaVersion:1,name:"Проверочная программа",sessions:[{id:"a",name:"A",exercises:[{exerciseId:"curl",name:"Подъём на бицепс",aliases:[],sets:2,minReps:10,maxReps:15,measurement:"reps",weightBasis:"per-hand",restSeconds:120,optional:false}]}],
    }))
  });
  await page.getByRole("combobox").selectOption("new:curl");
  await page.getByRole("button",{name:"Сохранить программу"}).click();
  await page.getByRole("button",{name:"A",exact:true}).click();
  await page.getByLabel("Вес, кг").fill("15");
  await page.getByLabel("Повторы").fill("10");
  await page.getByLabel("RPE").fill("8");
  await page.getByRole("button",{name:"Записать подход"}).click();
  await expect(page.getByText("1. 10 повт. · 15 кг · RPE 8")).toBeVisible();
  await page.reload();
  await expect(page.getByText("1. 10 повт. · 15 кг · RPE 8")).toBeVisible();
  await page.getByRole("button",{name:"Завершить тренировку"}).click();
  await page.getByRole("button",{name:"История",exact:true}).click();
  const download=page.waitForEvent("download");
  await page.getByRole("button",{name:"CSV",exact:true}).click();
  expect((await download).suggestedFilename()).toMatch(/^workouts-.*\.csv$/);
});


test("rest settings persist and override the imported interval",async({page})=>{
  await page.goto("/training");
  await page.getByRole("button",{name:"Импортировать программу"}).click();
  await page.locator('input[type="file"]').setInputFiles({
    name:"training.json", mimeType:"application/json", buffer:Buffer.from(JSON.stringify({
      schemaVersion:1,name:"Проверочная программа",sessions:[{id:"a",name:"A",exercises:[{exerciseId:"curl",name:"Подъём на бицепс",aliases:[],sets:2,minReps:10,maxReps:15,measurement:"reps",weightBasis:"per-hand",restSeconds:120,optional:false}]}],
    }))
  });
  await page.getByRole("combobox").selectOption("new:curl");
  await page.getByRole("button",{name:"Сохранить программу"}).click();
  await page.getByRole("button",{name:"Настройки",exact:true}).click();
  await page.getByLabel("Время отдыха по умолчанию",{exact:true}).fill("75");
  await page.getByRole("button",{name:"Сохранить: Время отдыха по умолчанию"}).click();
  await page.getByLabel("Подъём на бицепс",{exact:true}).fill("45");
  await page.getByRole("button",{name:"Сохранить: Подъём на бицепс"}).click();
  await page.reload();
  await page.getByRole("button",{name:"Настройки",exact:true}).click();
  await expect(page.getByLabel("Время отдыха по умолчанию",{exact:true})).toHaveValue("75");
  await expect(page.getByLabel("Подъём на бицепс",{exact:true})).toHaveValue("45");
  await page.getByRole("button",{name:"Сегодня",exact:true}).click();
  await page.getByRole("button",{name:"A",exact:true}).click();
  await expect(page.getByRole("button",{name:"Запустить таймер отдыха"})).toContainText("45с");
  await page.getByRole("button",{name:"Записать подход"}).click();
  await expect(page.getByRole("timer")).toBeVisible();
  await page.getByRole("button",{name:"Сбросить",exact:true}).click();
  await expect(page.getByRole("timer")).toHaveCount(0);
});


test("cancel empty workout immediately and protect recorded sets",async({page})=>{
 await page.goto("/training");
 await page.getByRole("button",{name:"Импортировать программу"}).click();
 await page.locator('input[type=file]').setInputFiles({name:"training.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify({schemaVersion:1,name:"Проверочная программа",sessions:[{id:"a",name:"A",exercises:[{exerciseId:"curl",name:"Подъём на бицепс",aliases:[],sets:2,minReps:10,maxReps:15,measurement:"reps",weightBasis:"per-hand",restSeconds:120,optional:false}]}]}))});
 await page.getByRole("combobox").selectOption("new:curl");
 await page.getByRole("button",{name:"Сохранить программу"}).click();
 await page.getByRole("button",{name:"A",exact:true}).click();
 await page.getByRole("button",{name:"Отменить тренировку"}).click();
 await expect(page.getByRole("button",{name:"A",exact:true})).toBeVisible();
 await page.getByRole("button",{name:"A",exact:true}).click();
 await page.getByRole("button",{name:"Записать подход"}).click();
 await expect(page.getByText("1. 10 повт.",{exact:true})).toBeVisible();
 page.once("dialog",dialog=>dialog.dismiss());
 await page.getByRole("button",{name:"Отменить тренировку"}).click();
 await expect(page.getByText("1. 10 повт.",{exact:true})).toBeVisible();
 page.once("dialog",dialog=>dialog.accept());
 await page.getByRole("button",{name:"Отменить тренировку"}).click();
 await expect(page.getByRole("button",{name:"A",exact:true})).toBeVisible();
 await page.reload();
 await expect(page.getByRole("button",{name:"A",exact:true})).toBeVisible();
});


test("autoselects every new exercise and exports stable exercise catalog",async({page})=>{
 await page.goto("/training");
 await page.getByRole("button",{name:"Импортировать программу"}).click();
 await page.locator('input[type=file]').setInputFiles("examples/import-fixture.json");
 const selects=page.getByRole("combobox");
 await expect(selects).toHaveCount(16);
 for(const select of await selects.all())await expect(select).toHaveValue(/^new:/);
 await page.getByRole("button",{name:"Сохранить программу"}).click();
 await expect(page.getByRole("button",{name:"C — пятница дома",exact:true})).toBeVisible();
 await page.getByRole("button",{name:"Программы",exact:true}).click();
 const d=page.waitForEvent("download");
 await page.getByRole("button",{name:"Скачать справочник упражнений"}).click();
 expect((await d).suggestedFilename()).toBe("exercise-catalog.json");
});
