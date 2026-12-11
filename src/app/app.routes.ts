import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: 'Portal | Residencial Gestión',
    loadComponent: () => import('./features/portal/portal').then((m) => m.Portal),
  },
  {
    path: 'panel',
    title: 'Estadísticas | Residencial Gestión',
    loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.Dashboard),
  },
  {
    path: 'departamentos',
    title: 'Departamentos | Residencial Gestión',
    loadComponent: () =>
      import('./features/departamentos/departamento-list').then((m) => m.DepartamentoList),
  },
  {
    path: 'departamentos/nuevo',
    title: 'Nuevo departamento | Residencial Gestión',
    loadComponent: () =>
      import('./features/departamentos/departamento-form').then((m) => m.DepartamentoForm),
  },
  {
    path: 'departamentos/:id/editar',
    title: 'Editar departamento | Residencial Gestión',
    loadComponent: () =>
      import('./features/departamentos/departamento-form').then((m) => m.DepartamentoForm),
  },
  {
    path: 'departamentos/:id',
    title: 'Detalle de departamento | Residencial Gestión',
    loadComponent: () =>
      import('./features/departamentos/departamento-detalle').then((m) => m.DepartamentoDetalle),
  },
  {
    path: 'edificios',
    title: 'Edificios | Residencial Gestión',
    loadComponent: () =>
      import('./features/edificios/edificio-list').then((m) => m.EdificioList),
  },
  {
    path: 'edificios/nuevo',
    title: 'Nuevo edificio | Residencial Gestión',
    loadComponent: () =>
      import('./features/edificios/edificio-form').then((m) => m.EdificioForm),
  },
  {
    path: 'edificios/:id/editar',
    title: 'Editar edificio | Residencial Gestión',
    loadComponent: () =>
      import('./features/edificios/edificio-form').then((m) => m.EdificioForm),
  },
  { path: '**', redirectTo: '' },
];
