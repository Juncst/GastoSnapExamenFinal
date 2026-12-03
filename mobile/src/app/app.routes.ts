import type { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'registro',
    pathMatch: 'full',
  },
  {
    path: 'registro',
    loadComponent: () =>
      import('./pages/registro/registro.page').then(m => m.RegistroPage),
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./pages/login/login.page').then(m => m.LoginPage),
  },
  {
    path: 'gastos',
    loadComponent: () =>
      import('./pages/gastos/gastos.page').then(m => m.GastosPage),
  },
  {
    path: 'nuevo-gasto',
    loadComponent: () =>
      import('./pages/nuevo-gasto/nuevo-gasto.page').then(m => m.NuevoGastoPage),
  },
];
