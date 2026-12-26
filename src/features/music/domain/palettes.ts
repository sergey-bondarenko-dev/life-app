export const moodPalettes=[
 {id:"slate",label:"Серый",swatch:"#475569",background:"#f1f3f5",surface:"#ffffff",text:"#202936",muted:"#526170",accent:"#475569",soft:"#e0e5eb",border:"#bac4d0"},
 {id:"blue",label:"Синий",swatch:"#3159bb",background:"#edf3ff",surface:"#ffffff",text:"#172647",muted:"#485a7d",accent:"#3159bb",soft:"#dce7ff",border:"#adbfdf"},
 {id:"green",label:"Зелёный",swatch:"#18734d",background:"#edf8f1",surface:"#ffffff",text:"#183a29",muted:"#436653",accent:"#18734d",soft:"#d5eddf",border:"#a7cbb4"},
 {id:"amber",label:"Янтарный",swatch:"#925800",background:"#fff6e5",surface:"#fffdf8",text:"#482d0b",muted:"#75582d",accent:"#925800",soft:"#f8e6bf",border:"#d5b87e"},
 {id:"violet",label:"Фиолетовый",swatch:"#7544b4",background:"#f5effc",surface:"#ffffff",text:"#38214f",muted:"#645477",accent:"#7544b4",soft:"#e9dcf9",border:"#c7b1df"},
 {id:"red",label:"Красный",swatch:"#b33c43",background:"#fdecf0",surface:"#fffafb",text:"#54232b",muted:"#82535c",accent:"#b33c43",soft:"#f7d8df",border:"#dfadb6"},
 {id:"teal",label:"Бирюзовый",swatch:"#127477",background:"#eaf8f8",surface:"#ffffff",text:"#153c3e",muted:"#476c6e",accent:"#127477",soft:"#d0eeee",border:"#9dc8c9"},
] as const;
export type PaletteId=typeof moodPalettes[number]["id"];
export function paletteById(id:PaletteId|undefined){return moodPalettes.find(p=>p.id===id);}
export const starterMoods=[
 {id:"mood-calm",name:"Спокойное",paletteId:"blue"},
 {id:"mood-happy",name:"Радостное",paletteId:"green"},
 {id:"mood-sad",name:"Грустное",paletteId:"slate"},
 {id:"mood-energy",name:"Энергичное",paletteId:"amber"},
 {id:"mood-dream",name:"Мечтательное",paletteId:"violet"},
 {id:"mood-tense",name:"Напряжённое",paletteId:"red"},
] as const;
