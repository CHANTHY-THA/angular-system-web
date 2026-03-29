import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { NgModule } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NgbModule } from '@ng-bootstrap/ng-bootstrap';
import { OwlDateTimeModule, OwlNativeDateTimeModule } from 'ng-pick-datetime';
import { AccountingComponent } from './expense_request/accounting.component';
import { AccountingFormComponent } from './expense-form/accounting-form.component';
import { AccountRout } from './acoount.routing';
import { FormExpenseDataComponent } from './expense-service/expense-service-form/form-expense-data.component';
import { MatMenuModule } from '@angular/material/menu';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatTableModule } from '@angular/material/table';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatSelectModule } from '@angular/material/select';
import { MatDialogModule } from '@angular/material/dialog';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { TemplateComponent } from './template/template.component';
import { MatCardModule } from '@angular/material/card';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import { DateAdapter, MAT_DATE_FORMATS, MatPseudoCheckboxModule } from '@angular/material/core';
import { AppDateAdapter, APP_DATE_FORMATS } from 'src/app/utilities/format-datepicker';
import { MatBadgeModule } from '@angular/material/badge';
import { TemplateFormComponent } from './template-form/template-form.component';
import { ThcRequestComponent } from './thc-request/thc-request.component';
import { ThcFormComponent } from './thc-form/thc-form.component';
import { NgEventBus } from 'ng-event-bus';
import { TemplateComponentComponent } from './template/template-component/template-component.component';
import { TemplateDialogComponent } from './template/template-dialog/template-dialog.component';
import { CarrierThcPredataComponent } from './thc-form/carrier-thc-predata/carrier-thc-predata.component';
import { ThcPredataFormComponent } from './thc-form/thc-predata-form/thc-predata-form.component';
import { ExchangeRateSummaryComponent } from './exchange-rate/exchange-rate-summary/exchange-rate-summary.component';
import { ExchangeRateFormComponent } from './exchange-rate/exchange-rate-form/exchange-rate-form.component';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatSortModule } from '@angular/material/sort';
import { BillingDepositComponent } from './billing-deposit/billing-deposit-summary/billing-deposit.component';
import { BillingDepositFormComponent } from './billing-deposit/billing-deposit-form/billing-deposit-form.component';
import { ImportExpenseModalComponent } from './expense_request/import-expense-modal/import-expense-modal.component';
import { PartnerSummaryComponent } from './partner-request/partner-summary/partner-summary.component';
import { PartnerFormComponent } from './partner-request/partner-form/partner-form.component';
import { ChartOfAccountComponent } from './chart-of-account/coa-summary/chart-of-account.component';
import { ThcServiceSummaryComponent } from './thc-service/thc-service-summary/thc-service-summary.component';
import { ThcServiceFormComponent } from './thc-service/thc-service-form/thc-service-form.component';
import { CoaFormComponent } from './chart-of-account/coa-form/coa-form.component';
import { PreExpenseDataComponent } from './expense-service/expense-service-summary/service-summary.component';
import { ClipboardModule } from '@angular/cdk/clipboard';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ImportPartnerModalComponent } from './partner-request/import-modal/import-modal.component';
import { CoaImportModalComponent } from './chart-of-account/coa-import-modal/coa-import-modal.component';

@NgModule({
    imports: [
        CommonModule,
        RouterModule.forChild(AccountRout),
        FormsModule,
        ReactiveFormsModule,
        MatMenuModule,
        MatIconModule,
        MatFormFieldModule,
        MatPaginatorModule,
        MatTableModule,
        MatInputModule,
        MatButtonModule,
        MatProgressBarModule,
        MatAutocompleteModule,
        MatSelectModule,
        MatPseudoCheckboxModule,
        MatDialogModule,
        NgbModule,
        OwlDateTimeModule,
        OwlNativeDateTimeModule,
        MatDatepickerModule,
        MatTooltipModule,
        MatCheckboxModule,
        MatCardModule,
        MatBadgeModule,
        MatSlideToggleModule,
        MatSortModule,
        ClipboardModule,
        MatProgressSpinnerModule
    ],
    declarations: [
        AccountingComponent,
        AccountingFormComponent,
        PreExpenseDataComponent,
        FormExpenseDataComponent,
        TemplateComponent,
        TemplateFormComponent,
        ThcRequestComponent,
        ThcFormComponent,
        TemplateComponentComponent,
        TemplateDialogComponent,
        CarrierThcPredataComponent,
        ThcPredataFormComponent,
        ExchangeRateSummaryComponent,
        ExchangeRateFormComponent,
        BillingDepositComponent,
        BillingDepositFormComponent,
        ImportExpenseModalComponent,
        PartnerSummaryComponent,
        PartnerFormComponent,
        ChartOfAccountComponent,
        CoaFormComponent,
        ThcServiceSummaryComponent,
        ThcServiceFormComponent,
        ImportPartnerModalComponent,
        CoaImportModalComponent
    ],
    providers: [
        DateFormatPipe,
        NgEventBus,
        { provide: DateAdapter, useClass: AppDateAdapter },
        { provide: MAT_DATE_FORMATS, useValue: APP_DATE_FORMATS }
    ]
})

export class AccountingModule { }