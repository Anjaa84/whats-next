import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/landing/landing.component').then(m => m.LandingComponent),
  },
  {
    path: 'plan',
    loadComponent: () =>
      import('./pages/plan-form/plan-form.component').then(m => m.PlanFormComponent),
  },
  {
    path: 'results',
    loadComponent: () =>
      import('./pages/results/results.component').then(m => m.ResultsComponent),
  },
  {
    path: 'history',
    loadComponent: () =>
      import('./pages/visited-history/visited-history.component').then(m => m.VisitedHistoryComponent),
  },
  { path: '**', redirectTo: '' },
];
