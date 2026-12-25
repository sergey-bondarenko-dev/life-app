export interface RestSetting { id: string; seconds: number }
export const DEFAULT_REST_ID = "default";
export const exerciseRestId = (id: string) => "exercise:" + id;

export function resolveRestSeconds(settings: RestSetting[], exerciseId: string, programSeconds: number): number {
  return settings.find(s=>s.id===exerciseRestId(exerciseId))?.seconds
    ?? settings.find(s=>s.id===DEFAULT_REST_ID)?.seconds
    ?? programSeconds;
}
export function validateRestSeconds(seconds: number): number {
  if(!Number.isInteger(seconds)||seconds<0||seconds>3600) throw new Error("Интервал должен быть целым числом от 0 до 3600 секунд");
  return seconds;
}
