import { HttpErrorResponse } from '@angular/common/http';
import type { HttpInterceptorFn } from '@angular/common/http';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { catchError, from, switchMap, throwError } from 'rxjs';

import { API_URL } from './api';

const redLocal = registerPlugin<{ solicitar(): Promise<{ concedido: boolean }> }>('RedLocal');
let solicitud: Promise<{ concedido: boolean }> | undefined;

async function verificarPermiso(): Promise<void> {
  solicitud ??= redLocal.solicitar().finally(() => {
    solicitud = undefined;
  });

  if (!(await solicitud).concedido) {
    throw new HttpErrorResponse({
      status: 0,
      error: { mensaje: 'Permite el acceso a la red local en los ajustes de GastoSnap para conectarte al servidor.' },
    });
  }
}

export const conexionApi: HttpInterceptorFn = (peticion, siguiente) => {
  if (!peticion.url.startsWith(API_URL + '/')) return siguiente(peticion);

  const peticionConLimite = peticion.clone({ timeout: 15000 });
  const respuesta =
    Capacitor.getPlatform() === 'android'
      ? from(verificarPermiso()).pipe(switchMap(() => siguiente(peticionConLimite)))
      : siguiente(peticionConLimite);

  return respuesta.pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.error?.name === 'TimeoutError') {
        return throwError(
          () =>
            new HttpErrorResponse({
              status: 0,
              url: peticion.url,
              error: { mensaje: 'El servidor tardó demasiado en responder. Intenta de nuevo.' },
            }),
        );
      }
      return throwError(() => error);
    }),
  );
};
