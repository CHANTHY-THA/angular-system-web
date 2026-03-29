import { NgModule } from "@angular/core";
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NouisliderModule } from 'ng2-nouislider';
import { TagInputModule } from 'ngx-chips';
import { MaterialModule } from '../../app.module';
import { CustomerRoutes } from "./customer.routing";
import { CustomerHomeComponent } from './customer-summary/customer-home.component';
import { CustomerFormComponent } from './customer-form/customer-form.component';
import { MatTabsModule } from '@angular/material/tabs';
import { MatButtonModule } from '@angular/material/button';
import { CustomerPermissionComponent } from './customer-permission/customer-permission-summary/customer-permission.component';
import { CustomerPermissionFormComponent } from './customer-permission/customer-permission-form/customer-permission-form.component';

@NgModule({
    imports: [
        CommonModule,
        RouterModule.forChild(CustomerRoutes),
        FormsModule,
        ReactiveFormsModule,
        NouisliderModule,
        TagInputModule,
        MaterialModule,
        MatTabsModule,
        MatButtonModule
    ],
    declarations: [
        CustomerHomeComponent,
        CustomerFormComponent,
        CustomerPermissionComponent,
        CustomerPermissionFormComponent
    ]
})
export class CustomerModule { }