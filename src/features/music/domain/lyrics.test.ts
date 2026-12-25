import {describe,it,expect} from "vitest";
import {parseLrc,activeLyricIndex} from "./lyrics";
describe("LRC import",()=>{
 it("sorts timestamps, supports multiple timestamps and fractions",()=>{
  expect(parseLrc("[ar:Test]\n[00:03.5][00:01.25]Example A\n[00:02.123]Example B")).toEqual([{time:1.25,text:"Example A"},{time:2.123,text:"Example B"},{time:3.5,text:"Example A"}]);
 });
 it("supports offsets and rejects invalid seconds",()=>expect(parseLrc("[offset:500]\n[00:01]Test\n[00:65]Invalid")).toEqual([{time:1.5,text:"Test"}]));
 it("keeps ordinary lyrics plain",()=>expect(parseLrc("ordinary text\nsecond line")).toEqual([]));
 it("selects the current line after seeking backwards or forwards",()=>{const l=parseLrc("[00:02]A\n[00:04]B");expect(activeLyricIndex(l,1)).toBe(-1);expect(activeLyricIndex(l,4)).toBe(1);expect(activeLyricIndex(l,2.1)).toBe(0);});
});
