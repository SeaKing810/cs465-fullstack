import { Inject, Injectable } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { BROWSER_STORAGE } from '../storage';
import { User } from '../models/user';
import { AuthResponse } from '../models/auth-response';
import { TripDataService } from './trip-data.service';
interface Claims extends User { exp: number; _id: string; }
@Injectable({ providedIn: 'root' })
export class AuthenticationService {
  private readonly key = 'travlr-token';
  constructor(@Inject(BROWSER_STORAGE) private storage: Storage, private data: TripDataService) {}
  getToken(): string { return this.storage.getItem(this.key) || ''; }
  saveToken(token: string): void { this.storage.setItem(this.key, token); }
  logout(): void { this.storage.removeItem(this.key); }
  private claims(): Claims | null {
    try {
      const parts = this.getToken().split('.');
      if (parts.length !== 3) return null;
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const bytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
      const claims = JSON.parse(new TextDecoder().decode(bytes));
      return typeof claims.exp === 'number' && typeof claims.email === 'string' && typeof claims.name === 'string' ? claims : null;
    } catch { return null; }
  }
  // Client decoding only controls presentation; the API verifies the signature.
  isLoggedIn(): boolean { return (this.claims()?.exp || 0) > Date.now() / 1000; }
  getCurrentUser(): User | null { return this.isLoggedIn() ? this.claims() : null; }
  login(user: User, password: string): Observable<AuthResponse> {
    return this.data.login(user, password).pipe(tap(response => this.saveToken(response.token)));
  }
  register(user: User, password: string): Observable<AuthResponse> {
    return this.data.register(user, password).pipe(tap(response => this.saveToken(response.token)));
  }
}
