import { RouterModule, Routes } from '@angular/router';

import { AdminGuard } from './guards/admin.guard';
// Guards
import { AuthGuard } from './guards/auth.guard';
import { CalendarComponent } from './components/calendar/calendar.component';
import { CallbackComponent } from './components/callback/callback.component';
// Components
import { DashboardComponent } from './components/dashboard/dashboard.component';
import { GuestGuard } from './guards/guest.guard';
import { HistoryComponent } from './components/history/history.component';
import { HouseholdSettingsComponent } from './components/household-settings/household-settings.component';
import { HouseholdsComponent } from './components/households/households.component';
import { LeaderboardComponent } from './components/leaderboard/leaderboard.component';
import { LoginComponent } from './components/login/login.component';
import { NgModule } from '@angular/core';
import { NotificationsComponent } from './components/notifications/notifications.component';
import { RewardsComponent } from './components/rewards/rewards.component';
import { SettingsComponent } from './components/settings/settings.component';
import { SignupComponent } from './components/signup/signup.component';
import { StatsComponent } from './components/stats/stats.component';
import { TaskRegisterComponent } from './components/task-register/task-register.component';
import { TasksComponent } from './components/tasks/tasks.component';
import { WeeklyWinnersComponent } from './components/weekly-winners/weekly-winners.component';

const routes: Routes = [
  // Public routes
  { path: '', redirectTo: '/login', pathMatch: 'full' },
  {
    path: 'login',
    component: LoginComponent,
    canActivate: [GuestGuard]
  },
  {
    path: 'signup',
    component: SignupComponent,
    canActivate: [GuestGuard]
  },
  {
    path: 'signup/:inviteCode',
    component: SignupComponent,
    canActivate: [GuestGuard]
  },
  {
    path: 'callback',
    component: CallbackComponent
  },

  // Protected routes - /app prefix
  {
    path: 'app',
    canActivate: [AuthGuard],
    children: [
      { path: '', component: DashboardComponent }, // Dashboard principal
      { path: 'households', component: HouseholdsComponent }, // Selector de hogares
      { path: 'households/:id', component: HouseholdSettingsComponent }, // Configuración de hogar concreto
      { path: 'households/:id/settings', component: HouseholdSettingsComponent, canActivate: [AdminGuard] }, // Alias de configuración

      { path: 'tasks/register', component: TaskRegisterComponent },
      { path: 'tasks', component: TasksComponent }, // Lista de tareas (active household)
      { path: 'tasks/:id', component: TasksComponent }, // Task detail (reusing component for now or add logic)

      { path: 'calendar', component: CalendarComponent },
      { path: 'history', component: HistoryComponent },
      { path: 'stats', component: StatsComponent },
      { path: 'rewards', component: RewardsComponent },
      { path: 'leaderboard', component: LeaderboardComponent },
      { path: 'winners', component: WeeklyWinnersComponent },
      { path: 'notifications', component: NotificationsComponent },
      { path: 'profile', component: SettingsComponent }, // Perfil de usuario
      { path: 'settings', component: SettingsComponent } // Alias
    ]
  },

  // Fallback
  { path: '**', redirectTo: '/app' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes, {
    enableTracing: false,
    scrollPositionRestoration: 'top'
  })],
  exports: [RouterModule]
})
export class AppRoutingModule { }
