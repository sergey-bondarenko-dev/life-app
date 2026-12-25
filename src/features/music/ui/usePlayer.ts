import {useSyncExternalStore} from "react";
import {player} from "../playback/AudioEngine";
export function usePlayer(){return useSyncExternalStore(player.subscribe,player.snapshot);}
export function useActiveTrackId(){return useSyncExternalStore(player.subscribe,()=>player.snapshot().track?.id??null);}