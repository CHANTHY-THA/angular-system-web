import { Routes } from '@angular/router';
import { BillingInvoiceComponent } from './billing-invice/billing-invice.component';
import { BillingFormComponent } from './billing-form/billing-form.component';
import { BillingRateListComponent } from './rate-list/rate-list.component';
import { BillingRateRegisterComponent } from './rate-register/rate-register.component';
import { BillingDetailComponent } from './billing-detail/billing-detail.component';
import { RejectBillingComponent } from './billing-invice/reject-billing/reject-billing.component';
import { FormDetailComponent } from './billing-form/form-detail/form-detail.component';

export const BillingRoutes: Routes = [

    {
        path: '',
        children: [
            {
                path: 'billing-summary',
                component: BillingInvoiceComponent
            }
        ]
    },
    {
        path: '',
        children: [
            {
                path: 'billing-detail/:statusID/:fromDate/:toDate',
                component: BillingDetailComponent
            }
        ]
    },
    // {
    //     path: 'billing-form',
    //     component: BillingFormComponent
    // },
    {
        path: 'create',
        component: BillingFormComponent
    },
    {
        path: 'billing-form/:id',
        component: BillingFormComponent
    },
    {
        path: 'form-detail/:id',
        component: FormDetailComponent
    },
    {
        path: '',
        children: [
            {
                path: 'service-summary',
                component: BillingRateListComponent
            }
        ]
    },
    {
        path: '',
        children: [
            {
                path: 'service-form',
                component: BillingRateRegisterComponent
            },
            {
                path: 'service-form/:id',
                component: BillingRateRegisterComponent
            }
        ]
    },
    {
        path: "reject-billing/:id",
        component: RejectBillingComponent
    }

]