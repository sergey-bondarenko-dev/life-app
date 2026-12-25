import { describe, expect, it } from "vitest";
import { parseProgram } from "./program";
import { matchExercise } from "./exercise";

const demo = {
  schemaVersion: 1,
  name: "Дом",
  sessions: [{ id: "a", name: "A", exercises: [{
    exerciseId: "curl", name: "Сгибания на бицепс", aliases: [], sets: 2,
    minReps: 10, maxReps: 15, measurement: "reps", weightBasis: "per-hand",
    restSeconds: 120, optional: false,
  }]}],
};

describe("program import", () => {
  it("accepts a versioned program", () => {
    expect(parseProgram(JSON.stringify(demo)).sessions[0].exercises[0].sets).toBe(2);
  });
  it("rejects an inverted repetition range", () => {
    const bad = structuredClone(demo);
    bad.sessions[0].exercises[0].minReps = 20;
    expect(() => parseProgram(JSON.stringify(bad))).toThrow();
  });
  it("rejects duplicated session identifiers", () => {
    expect(() => parseProgram(JSON.stringify({...demo, sessions: [...demo.sessions, ...demo.sessions]}))).toThrow();
  });
});

describe("exercise identity", () => {
  const catalog = [{ id:"curl", name:"Подъём на бицепс", aliases:["Сгибания на бицепс"] }];
  it("matches an explicit alternate name", () => {
    expect(matchExercise({exerciseId:"new-id", name:"  СГИБАНИЯ  НА БИЦЕПС ", aliases:[]}, catalog)).toEqual({kind:"known", id:"curl"});
  });
  it("does not fuzzy merge a different variant", () => {
    expect(matchExercise({exerciseId:"hammer", name:"Молотковые сгибания", aliases:[]}, catalog)).toEqual({kind:"unknown"});
  });
  it("surfaces collisions", () => {
    expect(matchExercise({exerciseId:"other", name:"Сгибания на бицепс", aliases:[]}, [...catalog,{id:"other",name:"Другое",aliases:[]}]).kind).toBe("conflict");
  });
});


import {suggestExerciseResolution} from "./exercise";
describe("exercise import defaults",()=>{
 const catalog=[{id:"squat",name:"Гоблет-присед",aliases:["Гоблет присед"]}];
 it("preselects an unknown exercise as new",()=>expect(suggestExerciseResolution({exerciseId:"press",name:"Жим лёжа",aliases:[]},catalog)).toEqual({id:"press",create:true}));
 it("preselects exact normalized alias",()=>expect(suggestExerciseResolution({exerciseId:"other",name:"Гоблет  присед",aliases:[]},catalog)).toEqual({id:"squat",create:false}));
 it("leaves conflicting matches unresolved",()=>expect(suggestExerciseResolution({exerciseId:"other",name:"Гоблет присед",aliases:[]},[...catalog,{id:"other",name:"Жим",aliases:[]}])).toBeUndefined());
});
