import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthenticationService } from '../services/authentication.service';
import { tripError } from '../services/trip-data.service';
@Component({ selector: 'app-login', standalone: true, imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './login.component.html' })
export class LoginComponent {
  form;
  error = '';
  submitting = false;
  expired = false;
  constructor(fb: FormBuilder, private auth: AuthenticationService, private router: Router, private route: ActivatedRoute) {
    this.form = fb.nonNullable.group({ email: ['', [Validators.required, Validators.email]], password: ['', Validators.required] });
    this.expired = route.snapshot.queryParamMap.get('expired') === '1';
  }
  submit(): void {
    this.error = '';
    if (this.form.invalid) { this.form.markAllAsTouched(); this.error = 'Enter a valid email and password.'; return; }
    if (this.submitting) return;
    this.submitting = true;
    const { email, password } = this.form.getRawValue();
    this.auth.login({ email, name: '' }, password).pipe(finalize(() => this.submitting = false)).subscribe({
      next: () => {
        this.form.controls.password.reset();
        const target = this.route.snapshot.queryParamMap.get('returnUrl') || '/';
        void this.router.navigateByUrl(/^\/(?:add-trip|edit-trip\/[A-Za-z0-9_-]+)(?:\?.*)?$/.test(target) ? target : '/');
      },
      error: error => { this.error = tripError(error); this.form.controls.password.reset(); }
    });
  }
}
