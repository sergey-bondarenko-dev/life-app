import {test,expect} from "@playwright/test";
test("dashboard is the home and opens actual modules",async({page})=>{
 await page.goto("/");
 await expect(page.getByRole("heading",{name:"Life App",exact:true})).toBeVisible();
 await expect(page.getByLabel("Аудиокниги и подкасты: скоро")).toBeVisible();
 await page.getByRole("link",{name:"Открыть тренировки",exact:true}).click();
 await expect(page).toHaveURL(/\/training$/);
 await expect(page.getByRole("heading",{name:"Тренировки",exact:true})).toBeVisible();
 await page.getByRole("link",{name:"Главная",exact:true}).click();
 await page.getByRole("link",{name:"Открыть музыку",exact:true}).click();
 await expect(page).toHaveURL(/\/music$/);
 await expect(page.getByRole("heading",{name:"Коллекция",exact:true})).toBeVisible();
 await page.reload();
 await expect(page.getByRole("heading",{name:"Коллекция",exact:true})).toBeVisible();
});
