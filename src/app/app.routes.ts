import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: 'Portal | Biblioteca',
    loadComponent: () => import('./features/portal/portal').then((m) => m.Portal),
  },
  {
    path: 'panel',
    title: 'Estadísticas | Biblioteca',
    loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.Dashboard),
  },
  {
    path: 'libros',
    title: 'Gestión de libros | Biblioteca',
    loadComponent: () => import('./features/libros/libro-list').then((m) => m.LibroList),
  },
  {
    path: 'libros/nuevo',
    title: 'Nuevo libro | Biblioteca',
    loadComponent: () => import('./features/libros/libro-form').then((m) => m.LibroForm),
  },
  {
    path: 'libros/:id/editar',
    title: 'Editar libro | Biblioteca',
    loadComponent: () => import('./features/libros/libro-form').then((m) => m.LibroForm),
  },
  {
    path: 'libros/:id',
    title: 'Leer libro | Biblioteca',
    loadComponent: () => import('./features/libros/libro-detalle').then((m) => m.LibroDetalle),
  },
  {
    path: 'autores',
    title: 'Autores | Biblioteca',
    loadComponent: () => import('./features/autores/autor-list').then((m) => m.AutorList),
  },
  {
    path: 'autores/nuevo',
    title: 'Nuevo autor | Biblioteca',
    loadComponent: () => import('./features/autores/autor-form').then((m) => m.AutorForm),
  },
  {
    path: 'autores/:id/editar',
    title: 'Editar autor | Biblioteca',
    loadComponent: () => import('./features/autores/autor-form').then((m) => m.AutorForm),
  },
  { path: '**', redirectTo: '' },
];
