import "fake-indexeddb/auto";
import Dexie from "dexie";
import {expect,it} from "vitest";
import {LifeDatabase} from "./db";
it("creates all required stores for the initial release",async()=>{
 const name="life-initial-"+crypto.randomUUID();
 const db=new LifeDatabase(name);
 try{
  await db.exercises.add({id:"curl",name:"Curl",aliases:[]});
  expect((await db.exercises.get("curl"))?.name).toBe("Curl");
  await db.restSettings.put({id:"default",seconds:75});
  expect((await db.restSettings.get("default"))?.seconds).toBe(75);
  expect(db.tables.map(t=>t.name).sort()).toEqual(["exercises","programs","restSettings","workouts"]);
 }finally{db.close();await Dexie.delete(name);}
});
