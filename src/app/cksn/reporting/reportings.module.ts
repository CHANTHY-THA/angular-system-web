import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { DateAdapter, MAT_DATE_FORMATS } from '@angular/material/core';
import { MatDividerModule } from '@angular/material/divider';
import { NgbModule } from '@ng-bootstrap/ng-bootstrap';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { library as fontLibrary } from '@fortawesome/fontawesome-svg-core';
import { faCalendar, faClock } from '@fortawesome/free-regular-svg-icons';
import { PdfViewerModule } from 'ng2-pdf-viewer';
import { NouisliderModule } from 'ng2-nouislider';
import { TagInputModule } from 'ngx-chips';
import { NgxPicaModule } from 'ngx-pica';
import { NgxSkeletonLoaderModule } from 'ngx-skeleton-loader';
import { MaterialModule } from '../../app.module';
import { DateFormatPipe } from '../../utilities/DateFormatPipe';
import { AppDateAdapter, APP_DATE_FORMATS } from '../../utilities/format-datepicker';
import { ReportRoutes } from './report.routing';
import { BookingReportComponent } from './booking-report/booking-report.component';
import { ExpenseReportComponent } from './expense-report/expense-report.component';
import { ThcReportComponent } from './thc-report/thc-report.component';
import { BillingReportComponent } from './billing-report/billing-report.component';
import { DutyTaxReportComponent } from './duty-tax-report/duty-tax-report.component';
import { VoucherReportComponent } from './voucher-report/voucher-report.component';

fontLibrary.add(faCalendar, faClock);

@NgModule({
  imports: [
    CommonModule,
    RouterModule.forChild(ReportRoutes),
    FormsModule,
    ReactiveFormsModule,
    MaterialModule,
    MatDividerModule,
    NgxSkeletonLoaderModule,
    NgbModule,
    FontAwesomeModule,
    NouisliderModule,
    TagInputModule,
    NgxPicaModule,
    PdfViewerModule,
  ],
  declarations: [
    BookingReportComponent,
    ExpenseReportComponent,
    ThcReportComponent,
    BillingReportComponent,
    DutyTaxReportComponent,
    VoucherReportComponent,
  ],
  providers: [
    DateFormatPipe,
    { provide: DateAdapter,      useClass: AppDateAdapter   },
    { provide: MAT_DATE_FORMATS, useValue: APP_DATE_FORMATS },
  ],
})
export class ReportingsModule { }
