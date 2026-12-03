import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { NavController } from '@ionic/angular';
import type { Observable } from 'rxjs';
import { firstValueFrom } from 'rxjs';

import { API_URL } from './api';
import { AuthService } from './auth.service';

export const CATEGORIAS = ['Alimentación', 'Transporte', 'Servicios', 'Entretenimiento', 'Otros'];

interface DatosGasto {
  descripcion: string;
  monto: number;
  categoria: string;
  fecha: string;
}

export interface NuevoGasto extends DatosGasto {
  nota: string;
  foto?: string;
}

export interface Gasto extends DatosGasto {
  id: number;
  nota: string | null;
  foto_url: string | null;
}

@Injectable({ providedIn: 'root' })
export class Gastos {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private nav = inject(NavController);

  listar(): Promise<Gasto[]> {
    return this.peticion((headers) => this.http.get<Gasto[]>(`${API_URL}/gastos`, { headers }));
  }

  crear(gasto: NuevoGasto): Promise<{ mensaje: string }> {
    return this.peticion((headers) => this.http.post<{ mensaje: string }>(`${API_URL}/gastos`, gasto, { headers }));
  }

  eliminar(id: number): Promise<{ mensaje: string }> {
    return this.peticion((headers) => this.http.delete<{ mensaje: string }>(`${API_URL}/gastos/${id}`, { headers }));
  }

  obtenerFoto(ruta: string): Promise<Blob> {
    return this.peticion((headers) => this.http.get(`${API_URL}${ruta}`, { headers, responseType: 'blob' }));
  }

  async volverAlLogin(): Promise<void> {
    if (!(await this.auth.obtenerToken())) {
      await this.nav.navigateRoot('/login', { replaceUrl: true });
    }
  }

  private async peticion<T>(enviar: (headers: { Authorization: string }) => Observable<T>): Promise<T> {
    const token = await this.auth.obtenerToken();

    try {
      if (!token) throw new HttpErrorResponse({ status: 401 });
      return await firstValueFrom(enviar({ Authorization: `Bearer ${token}` }));
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 401) {
        const tokenActual = await this.auth.obtenerToken();
        if (!tokenActual || tokenActual === token) {
          await this.auth.cerrarSesion();
        }
      }
      throw error;
    }
  }
}
