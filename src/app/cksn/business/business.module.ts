import { NgModule } from "@angular/core";
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NouisliderModule } from 'ng2-nouislider';
import { TagInputModule } from 'ngx-chips';
import { MaterialModule } from '../../app.module';
import { BusinessHomeComponent } from './business-home/business-home.component';
import { BusinessFormComponent } from './business-form/business-form.component';
import { BusinessRoutes } from "./business.routing";
import { MatSortModule } from "@angular/material/sort";

@NgModule({
    imports:[
        CommonModule,
        RouterModule.forChild(BusinessRoutes),
        FormsModule,
        ReactiveFormsModule,
        NouisliderModule,
        TagInputModule,
        MaterialModule,
        MatSortModule
    ],
    declarations:[
        BusinessHomeComponent,
        BusinessFormComponent
    ]
})
export class BusinessModule{}