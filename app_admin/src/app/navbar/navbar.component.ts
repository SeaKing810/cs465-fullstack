import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { AuthenticationService } from '../services/authentication.service';
@Component({ selector: 'app-navbar', standalone: true, imports: [CommonModule, RouterLink],
  templateUrl: './navbar.component.html' })
export class NavbarComponent {
  constructor(public auth: AuthenticationService, private router: Router) {}
  logout(): void { this.auth.logout(); void this.router.navigate(['/']); }
}
