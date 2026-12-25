import {describe,it,expect} from "vitest";
import {listenedDelta} from "./listening";
describe("listening statistics",()=>{
 it("counts actual time",()=>expect(listenedDelta({position:0,wallMs:1000,rate:1},{position:10,wallMs:11000,rate:1})).toBe(10000));
 it("does not count forward seeks",()=>expect(listenedDelta({position:0,wallMs:1000,rate:1},{position:120,wallMs:2000,rate:1})).toBe(0));
 it("does not count backwards seeks or stalled audio",()=>{expect(listenedDelta({position:10,wallMs:0,rate:1},{position:2,wallMs:1000,rate:1})).toBe(0);expect(listenedDelta({position:10,wallMs:0,rate:1},{position:10,wallMs:1000,rate:1})).toBe(0)});
 it("counts real time at double speed",()=>expect(listenedDelta({position:0,wallMs:0,rate:2},{position:20,wallMs:10000,rate:2})).toBe(10000));
});
