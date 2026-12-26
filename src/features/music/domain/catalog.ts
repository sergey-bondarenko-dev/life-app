import type {CatalogEntry,Catalogs,Track,TrackRecord,MetadataOverrides} from "./types";
export function cleanName(name:string){return name.normalize("NFKC").trim().replace(/\s+/gu," ");}
export function normalizeName(name:string){return cleanName(name).toLocaleLowerCase("ru");}
export function catalogEntry(name:string,id:string=crypto.randomUUID()):CatalogEntry{
 const cleaned=cleanName(name);
 if(!cleaned)throw new Error("Введите название.");
 return {id,name:cleaned,normalizedName:normalizeName(cleaned)};
}
export function resolveTrack(row:TrackRecord,catalogs:Catalogs,sourceCount:number):Track{
 const genreIds=row.overrides.genreIds??row.embeddedGenreIds;
 const names=(entries:CatalogEntry[],ids:string[])=>ids.flatMap(id=>{const entry=entries.find(x=>x.id===id);return entry?[entry.name]:[];});
 const mood=catalogs.moods.find(x=>x.id===row.moodId);
 return {...row,title:row.overrides.title??row.embedded.title,artist:row.overrides.artist??row.embedded.artist,album:row.overrides.album??row.embedded.album,
  genres:names(catalogs.genres,genreIds),genreIds,tags:names(catalogs.tags,row.tagIds),mood:mood?.name??"",paletteId:mood?.paletteId,
  duration:row.embedded.duration,trackNumber:row.embedded.trackNumber,coverId:row.embedded.coverId,sourceCount};
}
export function buildOverrides(row:TrackRecord,input:{title:string;artist:string;album:string;genreIds:string[]}):MetadataOverrides{
 const title=input.title.trim();
 if(!title)throw new Error("Название трека не может быть пустым.");
 const artist=input.artist.trim(),album=input.album.trim(),genreIds=[...new Set(input.genreIds)];
 const result:MetadataOverrides={};
 if(title!==row.embedded.title)result.title=title;
 if(artist!==row.embedded.artist)result.artist=artist;
 if(album!==row.embedded.album)result.album=album;
 if(genreIds.length!==row.embeddedGenreIds.length||genreIds.some(id=>!row.embeddedGenreIds.includes(id)))result.genreIds=genreIds;
 return result;
}
