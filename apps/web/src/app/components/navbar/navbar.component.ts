import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { AuthService } from '../../services/auth.service';
import { AuthDialogComponent } from './auth-dialog.component';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [
    CommonModule, RouterModule, MatToolbarModule, MatButtonModule,
    MatIconModule, MatMenuModule, MatDialogModule,
  ],
  template: `
    <mat-toolbar color="primary" class="navbar">
      <a routerLink="/" class="brand">
        <span class="brand-icon">&#9201;</span>
        <span class="brand-text">RightNow Denmark</span>
      </a>
      <span class="spacer"></span>
      @if (authService.currentUser; as user) {
        <button mat-button [matMenuTriggerFor]="userMenu" class="user-btn">
          <mat-icon>account_circle</mat-icon>
          <span class="user-email">{{ user.email || 'User' }}</span>
        </button>
        <mat-menu #userMenu="matMenu">
          <button mat-menu-item (click)="authService.logout()">
            <mat-icon>logout</mat-icon> Sign out
          </button>
        </mat-menu>
      } @else {
        <button mat-stroked-button (click)="openAuthDialog()" class="signin-btn">
          Sign in
        </button>
      }
    </mat-toolbar>
  `,
  styles: [`
    .navbar {
      position: sticky;
      top: 0;
      z-index: 100;
    }
    .brand {
      text-decoration: none;
      color: inherit;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .brand-icon { font-size: 24px; }
    .brand-text { font-weight: 600; font-size: 18px; }
    .spacer { flex: 1; }
    .user-email {
      margin-left: 4px;
      max-width: 150px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .signin-btn {
      color: white;
      border-color: rgba(255,255,255,0.7);
    }
    .user-btn { color: white; }
  `],
})
export class NavbarComponent {
  constructor(
    public authService: AuthService,
    private dialog: MatDialog,
  ) {}

  openAuthDialog(): void {
    this.dialog.open(AuthDialogComponent, { width: '400px' });
  }
}
