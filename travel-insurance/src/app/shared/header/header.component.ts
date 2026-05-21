import { Component } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.css']
})
export class HeaderComponent {

  constructor(private router:Router){}

  menuOpen = false;
  dropdownOpen: { [key: string]: boolean } = {
    individual: false
  };

  toggleMenu() {
    this.menuOpen = !this.menuOpen;
  }

  toggleDropdown(menu: string) {
    this.dropdownOpen[menu] = !this.dropdownOpen[menu];
  }
  goTo_signInlogIn(showRegister: boolean): void {
    this.router.navigate(['/login']);
  }
}


