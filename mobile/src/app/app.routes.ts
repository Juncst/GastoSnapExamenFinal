import type { Routes } from '@angular/router';

import { authGuard, invitadoGuard } from './guards/auth-guard';

export const routes: Routes = [
  { path: '', redirectTo: 'gastos', pathMatch: 'full' },
  {
    path: 'registro',
    canActivate: [invitadoGuard],
    loadComponent: () => import('./pages/registro/registro.page').then((m) => m.RegistroPage),
  },
  {
    path: 'login',
    canActivate: [invitadoGuard],
    loadComponent: () => import('./pages/login/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'gastos',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/gastos/gastos.page').then((m) => m.GastosPage),
  },
  {
    path: 'nuevo-gasto',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/nuevo-gasto/nuevo-gasto.page').then((m) => m.NuevoGastoPage),
  },
  { path: '**', redirectTo: 'gastos' },
];
