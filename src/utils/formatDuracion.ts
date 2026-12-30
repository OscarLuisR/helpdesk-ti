/**
 * Formatea una duración en minutos redondeando primero el total entero de minutos
 * para evitar salidas imposibles como `7h 60m` o `-0m`.
 */
export function formatearMinutos(minutos: number | null | undefined): string {
  const numerico = Number(minutos ?? 0);
  const totalMin = Number.isFinite(numerico) ? Math.max(0, Math.round(numerico)) : 0;
  if (totalMin < 60) return `${totalMin} min`;
  const horas = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  return `${horas}h ${mins}m`;
}

/**
 * Formatea duraciones de espera/pausa de forma compacta y legible (`45m`, `12h 05m`, `1d 19h 03m`),
 * redondeando primero el total entero de minutos para impedir salidas como `Xh 60m`.
 */
export function formatearDuracionLegible(minutos: number | null | undefined): string {
  const numerico = Number(minutos ?? 0);
  const totalMin = Number.isFinite(numerico) ? Math.max(0, Math.round(numerico)) : 0;
  if (totalMin < 60) return `${totalMin}m`;
  const dias = Math.floor(totalMin / 1440);
  const restoDia = totalMin % 1440;
  const horas = Math.floor(restoDia / 60);
  const mins = restoDia % 60;
  const minsPad = String(mins).padStart(2, '0');
  if (dias > 0) {
    return `${dias}d ${horas}h ${minsPad}m`;
  }
  return `${horas}h ${minsPad}m`;
}

/**
 * Formatea metas SLA en minutos de manera limpia (`30m`, `2h`, `4h`, `1h 30m`).
 */
export function formatearMetaMinutos(minutos: number | null | undefined): string {
  const numerico = Number(minutos ?? 0);
  const totalMin = Number.isFinite(numerico) ? Math.max(0, Math.round(numerico)) : 0;
  if (totalMin < 60) return `${totalMin}m`;
  const horas = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  if (mins === 0) return `${horas}h`;
  return `${horas}h ${String(mins).padStart(2, '0')}m`;
}
