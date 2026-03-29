import { Routes } from '@angular/router';
import { CustomerHomeComponent } from './customer-summary/customer-home.component';
import { CustomerFormComponent } from './customer-form/customer-form.component';
import { CustomerPermissionComponent } from './customer-permission/customer-permission-summary/customer-permission.component';
import { CustomerPermissionFormComponent } from './customer-permission/customer-permission-form/customer-permission-form.component';
export const CustomerRoutes: Routes = [
    {
        path: '',
        children: [
            {
                path: 'customers',
                component: CustomerHomeComponent
            },
            {
                path: 'customer-form',
                component: CustomerFormComponent
            },
            {
                path: 'customer-form/:id',
                component: CustomerFormComponent
            },
            {
                path: 'customer-permission',
                component: CustomerPermissionComponent
            },
            {
                path: 'customer-expense-form',
                component: CustomerPermissionFormComponent
            },
            {
                path: 'customer-expense-form/:id',
                component: CustomerPermissionFormComponent
            }
        ]
    }
]