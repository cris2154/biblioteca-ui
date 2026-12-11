import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: 'Panel | Biblioteca',
    loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.Dashboard),
  },
  {
    path: 'libros',
    title: 'Libros | Biblioteca',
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
