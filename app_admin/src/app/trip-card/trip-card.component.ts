import { AuthenticationService } from '../services/authentication.service';
import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Trip } from '../models/trip';
@Component({ selector: 'app-trip-card', standalone: true, imports: [CommonModule, RouterLink],
  templateUrl: './trip-card.component.html', styleUrl: './trip-card.component.css' })
export class TripCardComponent {
  constructor(public auth: AuthenticationService) {}
  @Input({ required: true }) trip!: Trip;
  @Input() highlighted = false;
  @Output() deleteRequested = new EventEmitter<Trip>();
}
