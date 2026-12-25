import {describe,it,expect} from "vitest";
import {resolveRestSeconds,validateRestSeconds,exerciseRestId} from "./rest";
describe("rest interval",()=>{
  it("uses the imported program by default",()=>expect(resolveRestSeconds([],"curl",120)).toBe(120));
  it("uses the global override if there is no exercise override",()=>expect(resolveRestSeconds([{id:"default",seconds:90}],"curl",120)).toBe(90));
  it("gives exercise override priority, including zero",()=>expect(resolveRestSeconds([{id:"default",seconds:90},{id:exerciseRestId("curl"),seconds:0}],"curl",120)).toBe(0));
  it("rejects invalid intervals",()=>{expect(()=>validateRestSeconds(-1)).toThrow();expect(()=>validateRestSeconds(3601)).toThrow();expect(()=>validateRestSeconds(1.5)).toThrow();});
});
