import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { NavbarComponent } from './navbar.component';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
@NgModule({
    imports: [
        RouterModule,
        CommonModule,
        MatButtonModule,
        MatTooltipModule,
        MatIconModule,
        MatMenuModule
    ],
    declarations: [NavbarComponent],
    exports: [NavbarComponent],
})

export class NavbarModule { }
