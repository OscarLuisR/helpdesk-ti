import { defineStore } from 'pinia';
import type { RespuestaApi } from '@/models/auth';
import { api } from '@/services/api';
import { extraerMensajeErrorApi } from '@/stores/useRolesStore';

export type EstadoOficina = 'Activo' | 'Inactivo';

export interface OficinaApi {
  id: number;
  codigo: string;
  nombre: string;
  is_activo: boolean;
}

export interface Oficina {
  id: number;
  codigo: string;
  nombre: string;
  is_activo: boolean;
  estado: EstadoOficina;
}

export interface OficinaFormPayload {
  codigo: string;
  nombre: string;
  estado?: EstadoOficina;
}

function mapearOficina(item: OficinaApi): Oficina {
  return {
    id: Number(item.id),
    codigo: item.codigo.trim().toUpperCase(),
    nombre: item.nombre.trim(),
    is_activo: Boolean(item.is_activo),
    estado: item.is_activo ? 'Activo' : 'Inactivo',
  };
}

export const useOficinasStore = defineStore('oficinas', {
  state: () => ({
    oficinas: [] as Oficina[],
    cargando: false,
  }),

  getters: {
    oficinasActivas: (state): Oficina[] => state.oficinas.filter((o) => o.is_activo),
  },

  actions: {
    async cargarOficinas(soloActivos?: boolean): Promise<void> {
      this.cargando = true;
      try {
        const { data } = await api.get<RespuestaApi<OficinaApi[]>>('/oficinas', {
          params: soloActivos ? { solo_activos: true } : undefined,
        });
        const lista = Array.isArray(data.data) ? data.data : [];
        this.oficinas = lista.map(mapearOficina);
      } catch (err: unknown) {
        throw new Error(
          extraerMensajeErrorApi(err, 'No fue posible cargar el catálogo de oficinas postales.'),
          { cause: err },
        );
      } finally {
        this.cargando = false;
      }
    },

    async obtenerOficinasActivas(): Promise<Oficina[]> {
      try {
        const { data } = await api.get<RespuestaApi<OficinaApi[]>>('/oficinas', {
          params: { solo_activos: true },
        });
        const lista = Array.isArray(data.data) ? data.data : [];
        return lista.map(mapearOficina);
      } catch (err: unknown) {
        throw new Error(
          extraerMensajeErrorApi(err, 'No fue posible cargar las oficinas postales activas.'),
          { cause: err },
        );
      }
    },

    async agregarOficina(payload: OficinaFormPayload): Promise<void> {
      try {
        await api.post<RespuestaApi<null>>('/oficinas', {
          codigo: payload.codigo.trim().toUpperCase(),
          nombre: payload.nombre.trim(),
        });
        await this.cargarOficinas();
      } catch (err: unknown) {
        throw new Error(extraerMensajeErrorApi(err, 'No fue posible crear la oficina postal.'), {
          cause: err,
        });
      }
    },

    async actualizarOficina(id: number, payload: OficinaFormPayload): Promise<void> {
      try {
        const body: Record<string, unknown> = {
          codigo: payload.codigo.trim().toUpperCase(),
          nombre: payload.nombre.trim(),
        };

        if (payload.estado !== undefined) {
          body.is_activo = payload.estado === 'Activo';
        }

        await api.patch<RespuestaApi<null>>(`/oficinas/${id}`, body);
        await this.cargarOficinas();
      } catch (err: unknown) {
        throw new Error(
          extraerMensajeErrorApi(err, 'No fue posible actualizar la oficina postal.'),
          { cause: err },
        );
      }
    },

    async alternarEstado(id: number): Promise<Oficina> {
      const oficina = this.oficinas.find((o) => o.id === id);
      if (!oficina) {
        throw new Error('No se encontró la oficina postal.');
      }

      const nuevoIsActivo = !oficina.is_activo;
      try {
        await api.patch<RespuestaApi<null>>(`/oficinas/${id}`, {
          is_activo: nuevoIsActivo,
        });
        await this.cargarOficinas();
        const actualizada = this.oficinas.find((o) => o.id === id);
        return (
          actualizada ?? {
            ...oficina,
            is_activo: nuevoIsActivo,
            estado: nuevoIsActivo ? 'Activo' : 'Inactivo',
          }
        );
      } catch (err: unknown) {
        throw new Error(
          extraerMensajeErrorApi(err, 'No fue posible cambiar el estado de la oficina postal.'),
          { cause: err },
        );
      }
    },
  },
});
