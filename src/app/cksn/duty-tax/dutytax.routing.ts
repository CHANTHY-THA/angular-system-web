import { Routes } from '@angular/router';
import { DutyTaxSummaryComponent } from './duty-tax-request/duty-tax-summary/duty-tax-summary.component';
import { DutyTaxFormComponent } from './duty-tax-request/duty-tax-form/duty-tax-form.component';
import { DutyTaxServiceComponent } from './duty-tax-service/service-summary/duty-tax-service.component';
import { ServiceFormComponent } from './duty-tax-service/service-form/service-form.component';
import { DutyRateSummaryComponent } from './duty-tax-rate/duty-rate-summary/duty-rate-summary.component';
import { DutyRateFormComponent } from './duty-tax-rate/duty-rate-form/duty-rate-form.component';

export const DutyTaxRoutes: Routes = [
    {
        path: 'duty-tax-summary',
        component: DutyTaxSummaryComponent
    },
    {
        path: 'duty-tax-form/new',
        component: DutyTaxFormComponent
    },
    {
        path: 'duty-tax-form/:id',
        component: DutyTaxFormComponent
    },
    {
        path: 'duty-tax-service',
        component: DutyTaxServiceComponent
    },
    {
        path: 'dutyTax-service-form/new',
        component: ServiceFormComponent
    },
    {
        path: 'dutyTax-service-form/:id',
        component: ServiceFormComponent
    },
    {
        path: 'duty-rate-summary',
        component: DutyRateSummaryComponent
    },
    {
        path: 'duty-rate-form/new',
        component: DutyRateFormComponent
    },
    {
        path: 'duty-rate-form/:id',
        component: DutyRateFormComponent
    }
]