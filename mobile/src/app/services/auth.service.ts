import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Preferences } from '@capacitor/preferences';
import { firstValueFrom, type Observable } from 'rxjs';

import { API_URL } from './api';

interface Sesion {
  token: string;
  usuario: { id: number; nombre: string; correo: string };
}

const CLAVE_SESION = 'gastosnap.sesion';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);

  registrar(nombre: string, correo: string, password: string): Observable<{ mensaje: string }> {
    return this.http.post<{ mensaje: string }>(`${API_URL}/auth/registro`, {
      nombre,
      correo,
      password,
    });
  }

  async iniciarSesion(correo: string, password: string): Promise<string> {
    const respuesta = await firstValueFrom(
      this.http.post<Sesion & { mensaje: string }>(`${API_URL}/auth/login`, {
        correo,
        password,
      }),
    );

    await this.guardarSesion({ token: respuesta.token, usuario: respuesta.usuario });
    return respuesta.mensaje;
  }

  guardarSesion(sesion: Sesion): Promise<void> {
    return Preferences.set({ key: CLAVE_SESION, value: JSON.stringify(sesion) });
  }

  async obtenerSesion(): Promise<Sesion | null> {
    const { value } = await Preferences.get({ key: CLAVE_SESION });
    if (!value) return null;

    try {
      const sesion: Sesion = JSON.parse(value);
      const contenido = sesion.token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      const datos = JSON.parse(atob(contenido));

      // El servidor verifica la firma. Aquí se comprueba la vigencia de la sesión guardada.
      if (
        typeof datos.exp === 'number' &&
        datos.exp * 1000 > Date.now() &&
        datos.sub === String(sesion.usuario.id) &&
        typeof sesion.usuario.nombre === 'string'
      ) {
        return sesion;
      }
    } catch {
      // Una sesión guardada con formato incorrecto se descarta.
    }

    await this.cerrarSesion();
    return null;
  }

  async obtenerToken(): Promise<string | undefined> {
    return (await this.obtenerSesion())?.token;
  }

  cerrarSesion(): Promise<void> {
    return Preferences.remove({ key: CLAVE_SESION });
  }
}
