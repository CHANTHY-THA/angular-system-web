import { Routes } from '@angular/router';
import { AccountingComponent } from './expense_request/accounting.component';
import { AccountingFormComponent } from './expense-form/accounting-form.component';
import { FormExpenseDataComponent } from './expense-service/expense-service-form/form-expense-data.component';
import { TemplateComponent } from './template/template.component';
import { TemplateFormComponent } from './template-form/template-form.component';
import { ThcRequestComponent } from './thc-request/thc-request.component';
import { ThcFormComponent } from './thc-form/thc-form.component';
import { TemplateComponentComponent } from './template/template-component/template-component.component';
import { TemplateDialogComponent } from './template/template-dialog/template-dialog.component';
import { CarrierThcPredataComponent } from './thc-form/carrier-thc-predata/carrier-thc-predata.component';
import { ThcPredataFormComponent } from './thc-form/thc-predata-form/thc-predata-form.component';
import { ExchangeRateSummaryComponent } from './exchange-rate/exchange-rate-summary/exchange-rate-summary.component';
import { BillingDepositComponent } from './billing-deposit/billing-deposit-summary/billing-deposit.component';
import { BillingDepositFormComponent } from './billing-deposit/billing-deposit-form/billing-deposit-form.component';
import { PartnerSummaryComponent } from './partner-request/partner-summary/partner-summary.component';
import { PartnerFormComponent } from './partner-request/partner-form/partner-form.component';
import { ChartOfAccountComponent } from './chart-of-account/coa-summary/chart-of-account.component';
import { ThcServiceSummaryComponent } from './thc-service/thc-service-summary/thc-service-summary.component';
import { ThcServiceFormComponent } from './thc-service/thc-service-form/thc-service-form.component';
import { CoaFormComponent } from './chart-of-account/coa-form/coa-form.component';
import { PreExpenseDataComponent } from './expense-service/expense-service-summary/service-summary.component';
export const AccountRout: Routes = [

    {
        path: '',
        children: [
            {
                path: 'expense-request',
                component: AccountingComponent
            }
        ]
    },
    {
        path: '',
        children: [
            {
                path: 'expense-form',
                component: AccountingFormComponent
            }
        ]
    },
    {
        path: 'expense-form/:id',
        component: AccountingFormComponent
    },
    {
        path: '',
        children: [
            {
                path: 'template',
                component: TemplateComponent
            }
        ]
    },
    {
        path: '',
        children: [
            {
                path: 'template-component',
                component: TemplateComponentComponent
            }
        ]
    },
    {
        path: '',
        children: [
            {
                path: 'template-dialog',
                component: TemplateDialogComponent
            }
        ]
    },
    {
        path: '',
        children: [
            {
                path: 'template-form',
                component: TemplateFormComponent
            },
            {
                path: 'template-form/:id',
                component: TemplateFormComponent
            }
        ]
    },
    {
        path: '',
        children: [
            {
                path: 'pre-expense-data',
                component: PreExpenseDataComponent
            }
        ]
    },
    {
        path: '',
        children: [
            {
                path: 'form-expense-data',
                component: FormExpenseDataComponent
            },
            {
                path: 'form-expense-data/:id',
                component: FormExpenseDataComponent
            }
        ]
    },
    {
        path: '',
        children: [
            {
                path: 'thc-request',
                component: ThcRequestComponent
            }
        ]
    },
    {
        path: '',
        children: [
            {
                path: 'thc-form',
                component: ThcFormComponent
            },
            {
                path: 'thc-form/:id',
                component: ThcFormComponent
            },
        ]
    },
    {
        path: '',
        children: [
            {
                path: 'carrier-thc-predata',
                component: CarrierThcPredataComponent
            }
        ]
    },
    {
        path: '',
        children: [
            {
                path: 'thc-predata-form',
                component: ThcPredataFormComponent
            }
        ]
    },
    {
        path: '',
        children: [
            {
                path: 'exchange-rate',
                component: ExchangeRateSummaryComponent
            }
        ]
    },
    {
        path: '',
        children: [
            {
                path: 'billing-deposit',
                component: BillingDepositComponent
            }
        ]
    },
    {
        path: '',
        children: [
            {
                path: 'deposit-form',
                component: BillingDepositFormComponent
            }
        ]
    },
    {
        path: 'partner-request',
        component: PartnerSummaryComponent
    },
    {
        path: 'partner-form/:id',
        component: PartnerFormComponent
    },
    {
        path: '',
        children: [
            {
                path: 'chart-of-account',
                component: ChartOfAccountComponent
            },
            {
                path: 'coa-form',
                component: CoaFormComponent
            },
            {
                path: 'coa-form/:id',
                component: CoaFormComponent
            },
        ]
    },
    {
        path: '',
        children: [
            {
                path: 'thc-service-summary',
                component: ThcServiceSummaryComponent
            },
            {
                path: 'thc-service-form',
                component: ThcServiceFormComponent
            },
            {
                path: 'thc-service-form/:id',
                component: ThcServiceFormComponent
            },
        ]
    }

]