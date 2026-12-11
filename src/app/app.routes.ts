import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: 'Portal | Áurea Inmobiliaria',
    loadComponent: () => import('./features/portal/portal').then((m) => m.Portal),
  },
  {
    path: 'panel',
    title: 'Panel y Logs | Áurea Inmobiliaria',
    loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.Dashboard),
  },
  {
    path: 'departamentos',
    title: 'Departamentos | Áurea Inmobiliaria',
    loadComponent: () =>
      import('./features/departamentos/departamento-list').then((m) => m.DepartamentoList),
  },
  {
    path: 'departamentos/nuevo',
    title: 'Nuevo departamento | Áurea Inmobiliaria',
    loadComponent: () =>
      import('./features/departamentos/departamento-form').then((m) => m.DepartamentoForm),
  },
  {
    path: 'departamentos/:id/editar',
    title: 'Editar departamento | Áurea Inmobiliaria',
    loadComponent: () =>
      import('./features/departamentos/departamento-form').then((m) => m.DepartamentoForm),
  },
  {
    path: 'departamentos/:id',
    title: 'Detalle de departamento | Áurea Inmobiliaria',
    loadComponent: () =>
      import('./features/departamentos/departamento-detalle').then((m) => m.DepartamentoDetalle),
  },
  {
    path: 'edificios',
    title: 'Edificios | Áurea Inmobiliaria',
    loadComponent: () =>
      import('./features/edificios/edificio-list').then((m) => m.EdificioList),
  },
  {
    path: 'edificios/nuevo',
    title: 'Nuevo edificio | Áurea Inmobiliaria',
    loadComponent: () =>
      import('./features/edificios/edificio-form').then((m) => m.EdificioForm),
  },
  {
    path: 'edificios/:id/editar',
    title: 'Editar edificio | Áurea Inmobiliaria',
    loadComponent: () =>
      import('./features/edificios/edificio-form').then((m) => m.EdificioForm),
  },
  { path: '**', redirectTo: '' },
];
