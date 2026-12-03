import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { API_URL } from './api';

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  constructor(private http: HttpClient) {}

  registrar(nombre: string, correo: string, password: string) {
    return this.http.post<{ mensaje: string }>(
      `${API_URL}/auth/registro`,
      {
        nombre,
        correo,
        password
      }
    );
  }

}
