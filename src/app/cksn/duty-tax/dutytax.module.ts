import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { NgModule } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NgbModule } from '@ng-bootstrap/ng-bootstrap';
import { OwlDateTimeModule, OwlNativeDateTimeModule } from 'ng-pick-datetime';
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
import { MatCardModule } from '@angular/material/card';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import { DateAdapter, MAT_DATE_FORMATS } from '@angular/material/core';
import { AppDateAdapter, APP_DATE_FORMATS } from 'src/app/utilities/format-datepicker';
import { MatBadgeModule } from '@angular/material/badge';
import { NgEventBus } from 'ng-event-bus';
import { MatSortModule } from '@angular/material/sort';
import { MatRadioModule } from '@angular/material/radio';
import { ClipboardModule } from '@angular/cdk/clipboard';
import { MatChipsModule } from '@angular/material/chips';
import { DragDropModule } from '@angular/cdk/drag-drop';
import { DutyTaxFormComponent } from './duty-tax-request/duty-tax-form/duty-tax-form.component';
import { DutyTaxSummaryComponent } from './duty-tax-request/duty-tax-summary/duty-tax-summary.component';
import { DutyTaxRoutes } from './dutytax.routing';
import { DutyTaxServiceComponent } from './duty-tax-service/service-summary/duty-tax-service.component';
import { ServiceFormComponent } from './duty-tax-service/service-form/service-form.component';
import { DutyRateSummaryComponent } from './duty-tax-rate/duty-rate-summary/duty-rate-summary.component';
import { DutyRateFormComponent } from './duty-tax-rate/duty-rate-form/duty-rate-form.component';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

@NgModule({
    imports: [
        CommonModule,
        RouterModule.forChild(DutyTaxRoutes),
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
        MatDialogModule,
        NgbModule,
        OwlDateTimeModule,
        OwlNativeDateTimeModule,
        MatDatepickerModule,
        MatTooltipModule,
        MatCheckboxModule,
        MatCardModule,
        MatBadgeModule,
        MatSortModule,
        MatRadioModule,
        ClipboardModule,
        MatChipsModule,
        DragDropModule,
        MatProgressSpinnerModule
    ],
    declarations: [
        DutyTaxSummaryComponent,
        DutyTaxFormComponent,
        DutyTaxServiceComponent,
        ServiceFormComponent,
        DutyRateSummaryComponent,
        DutyRateFormComponent
    ],
    providers: [
        DateFormatPipe,
        NgEventBus,
        { provide: DateAdapter, useClass: AppDateAdapter },
        { provide: MAT_DATE_FORMATS, useValue: APP_DATE_FORMATS }
    ]
})

export class DutyTaxModule { }