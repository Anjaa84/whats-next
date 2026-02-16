import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-auth-dialog',
  standalone: true,
  imports: [
    CommonModule, FormsModule, MatDialogModule, MatFormFieldModule,
    MatInputModule, MatButtonModule, MatIconModule, MatTabsModule,
  ],
  template: `
    <h2 mat-dialog-title>Welcome to RightNow Denmark</h2>
    <mat-dialog-content>
      @if (error) {
        <div class="error-msg">{{ error }}</div>
      }

      <mat-tab-group [(selectedIndex)]="tabIndex">
        <mat-tab label="Sign In">
          <div class="form-content">
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Email</mat-label>
              <input matInput type="email" [(ngModel)]="email" />
            </mat-form-field>
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Password</mat-label>
              <input matInput type="password" [(ngModel)]="password" />
            </mat-form-field>
            <button mat-raised-button color="primary" class="full-width" (click)="signIn()" [disabled]="loading">
              Sign In
            </button>
          </div>
        </mat-tab>
        <mat-tab label="Sign Up">
          <div class="form-content">
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Email</mat-label>
              <input matInput type="email" [(ngModel)]="email" />
            </mat-form-field>
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Password</mat-label>
              <input matInput type="password" [(ngModel)]="password" />
            </mat-form-field>
            <button mat-raised-button color="primary" class="full-width" (click)="signUp()" [disabled]="loading">
              Create Account
            </button>
          </div>
        </mat-tab>
      </mat-tab-group>

      <div class="divider">
        <span>or</span>
      </div>

      <button mat-stroked-button class="full-width google-btn" (click)="signInWithGoogle()" [disabled]="loading">
        <mat-icon>login</mat-icon>
        Continue with Google
      </button>
    </mat-dialog-content>
  `,
  styles: [`
    .form-content { padding: 16px 0; display: flex; flex-direction: column; gap: 4px; }
    .full-width { width: 100%; }
    .divider {
      text-align: center; margin: 16px 0; position: relative;
      &::before, &::after {
        content: ''; position: absolute; top: 50%; width: 40%; height: 1px;
        background: rgba(0,0,0,0.12);
      }
      &::before { left: 0; }
      &::after { right: 0; }
      span { padding: 0 12px; color: rgba(0,0,0,0.54); font-size: 13px; }
    }
    .google-btn { margin-bottom: 8px; }
    .error-msg {
      background: #ffebee; color: #c62828; padding: 8px 12px;
      border-radius: 4px; margin-bottom: 12px; font-size: 13px;
    }
  `],
})
export class AuthDialogComponent {
  email = '';
  password = '';
  error = '';
  loading = false;
  tabIndex = 0;

  constructor(
    private authService: AuthService,
    private dialogRef: MatDialogRef<AuthDialogComponent>,
  ) {}

  async signIn(): Promise<void> {
    this.loading = true;
    this.error = '';
    try {
      await this.authService.signInWithEmail(this.email, this.password);
      this.dialogRef.close();
    } catch (e: any) {
      this.error = e.message || 'Sign in failed';
    } finally {
      this.loading = false;
    }
  }

  async signUp(): Promise<void> {
    this.loading = true;
    this.error = '';
    try {
      await this.authService.signUpWithEmail(this.email, this.password);
      this.dialogRef.close();
    } catch (e: any) {
      this.error = e.message || 'Sign up failed';
    } finally {
      this.loading = false;
    }
  }

  async signInWithGoogle(): Promise<void> {
    this.loading = true;
    this.error = '';
    try {
      await this.authService.signInWithGoogle();
      this.dialogRef.close();
    } catch (e: any) {
      this.error = e.message || 'Google sign in failed';
    } finally {
      this.loading = false;
    }
  }
}
