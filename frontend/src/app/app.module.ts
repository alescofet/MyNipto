import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { HTTP_INTERCEPTORS, HttpClientModule } from '@angular/common/http';

import { AppComponent } from './app.component';
import { AppRoutingModule } from './app-routing.module';
// Guards
import { AuthGuard } from './guards/auth.guard';
// Interceptors
import { AuthInterceptor } from './interceptors/auth.interceptor';
// Services
import { AuthService } from './services/auth.service';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { BrowserModule } from '@angular/platform-browser';
import { CalendarComponent } from './components/calendar/calendar.component';
import { CallbackComponent } from './components/callback/callback.component';
import { CompletionService } from './services/completion.service';
import { ConfirmDialogComponent } from './shared/confirm-dialog/confirm-dialog.component';
// Components
import { DashboardComponent } from './components/dashboard/dashboard.component';
import { GuestGuard } from './guards/guest.guard';
import { HistoryComponent } from './components/history/history.component';
import { HouseholdService } from './services/household.service';
import { HouseholdSettingsComponent } from './components/household-settings/household-settings.component';
import { HouseholdsComponent } from './components/households/households.component';
import { LeaderboardComponent } from './components/leaderboard/leaderboard.component';
import { LoginComponent } from './components/login/login.component';
import { MatBadgeModule } from '@angular/material/badge';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatChipsModule } from '@angular/material/chips';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatDialogModule } from '@angular/material/dialog';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatListModule } from '@angular/material/list';
import { MatMenuModule } from '@angular/material/menu';
import { MatNativeDateModule } from '@angular/material/core';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { MatSortModule } from '@angular/material/sort';
import { MatStepperModule } from '@angular/material/stepper';
import { MatTableModule } from '@angular/material/table';
import { MatTabsModule } from '@angular/material/tabs';
// Angular Material Modules
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { NgModule } from '@angular/core';
import { NotificationsComponent } from './components/notifications/notifications.component';
import { RewardService } from './services/reward.service';
import { RewardsComponent } from './components/rewards/rewards.component';
import { SettingsComponent } from './components/settings/settings.component';
import { SignupComponent } from './components/signup/signup.component';
import { StatsComponent } from './components/stats/stats.component';
import { TaskRegisterComponent } from './components/task-register/task-register.component';
import { TaskService } from './services/task.service';
import { TasksComponent } from './components/tasks/tasks.component';
import { WeeklyWinnersComponent } from './components/weekly-winners/weekly-winners.component';

@NgModule({
  declarations: [
    AppComponent,
    DashboardComponent,
    CalendarComponent,
    TasksComponent,
    HistoryComponent,
    StatsComponent,
    SettingsComponent,
    LoginComponent,
    SignupComponent,
    ConfirmDialogComponent,
    RewardsComponent,
    LeaderboardComponent,
    CallbackComponent,
    HouseholdsComponent,
    HouseholdSettingsComponent,
    NotificationsComponent,
    WeeklyWinnersComponent,
    TaskRegisterComponent
  ],
  imports: [
    BrowserModule,
    BrowserAnimationsModule,
    HttpClientModule,
    ReactiveFormsModule,
    FormsModule,
    AppRoutingModule,
    // Angular Material Modules
    MatToolbarModule,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatCheckboxModule,
    MatRadioModule,
    MatSlideToggleModule,
    MatTabsModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatDialogModule,
    MatSnackBarModule,
    MatProgressSpinnerModule,
    MatProgressBarModule,
    MatMenuModule,
    MatSidenavModule,
    MatListModule,
    MatChipsModule,
    MatBadgeModule,
    MatTooltipModule,
    MatExpansionModule,
    MatStepperModule,
    MatButtonToggleModule
  ],
  providers: [
    AuthService,
    TaskService,
    HouseholdService,
    RewardService,
    CompletionService,
    AuthGuard,
    GuestGuard,
    { provide: HTTP_INTERCEPTORS, useClass: AuthInterceptor, multi: true }
  ],
  bootstrap: [AppComponent]
})
export class AppModule { }
