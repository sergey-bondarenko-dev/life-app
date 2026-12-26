import type {PaletteId} from "./palettes";

export type SourceLocation={type:"folder";folderId:string;path:string;handle:FileSystemFileHandle}|{type:"copy";blobId:string};
export type TrackSource=SourceLocation&{id:string;trackId:string;fingerprint?:string;size:number;modifiedAt:number};
export interface EmbeddedMetadata {
 title:string;artist:string;album:string;genres:string[];
 trackNumber?:number;duration:number|null;coverId?:string;
}
export interface MetadataOverrides {title?:string;artist?:string;album?:string;genreIds?:string[]}
export interface TrackRecord {
 id:string;fingerprint?:string;embedded:EmbeddedMetadata;embeddedGenreIds:string[];overrides:MetadataOverrides;
 tagIds:string[];moodId:string|null;lyrics?:string;addedAt:string;
}
export interface CatalogEntry {id:string;name:string;normalizedName:string}
export interface MoodEntry extends CatalogEntry {paletteId:PaletteId}
export type CatalogKind="tags"|"genres"|"moods";
export interface Catalogs {tags:CatalogEntry[];genres:CatalogEntry[];moods:MoodEntry[]}
/** Read model; names and overrides are resolved from the catalog, not copied into storage. */
export interface Track extends TrackRecord {
 title:string;artist:string;album:string;genres:string[];genreIds:string[];tags:string[];mood:string;paletteId?:PaletteId;
 trackNumber?:number;duration:number|null;coverId?:string;sourceCount:number;
}
/** Only used by the migration from the originally deployed schema. */
export interface LegacyTrack extends EmbeddedMetadata {
 id:string;source:SourceLocation;tags:string[];mood:string;lyrics?:string;size:number;modifiedAt:number;addedAt:string;
}
export interface MusicFolder {id:string;name:string;handle:FileSystemDirectoryHandle}
export interface MusicBlob {id:string;blob:Blob}
export interface Playlist {id:string;name:string;trackIds:string[];createdAt:string}
export interface Listen {id:string;trackId:string;startedAt:string;listenedMs:number;completed:boolean;endedAt?:string}
export type RepeatMode="off"|"all"|"one";
