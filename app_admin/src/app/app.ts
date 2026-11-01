import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NavbarComponent } from './navbar/navbar.component';
@Component({ selector: 'app-root', standalone: true, imports: [NavbarComponent, RouterOutlet],
  templateUrl: './app.html', styleUrl: './app.css' })
export class App { title = 'Travlr Getaways Admin'; }
