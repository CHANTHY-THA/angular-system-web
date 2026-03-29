import { Routes } from '@angular/router';
import { BookingReportComponent } from './booking-report/booking-report.component';
import { ExpenseReportComponent } from './expense-report/expense-report.component';
import { ThcReportComponent } from './thc-report/thc-report.component';
import { BillingReportComponent } from './billing-report/billing-report.component';
import { DutyTaxReportComponent } from './duty-tax-report/duty-tax-report.component';
import { VoucherReportComponent } from './voucher-report/voucher-report.component';

export const ReportRoutes: Routes = [
    { path: 'booking-report', component: BookingReportComponent },
    { path: 'billing-report', component: BillingReportComponent },
    { path: 'expense-report', component: ExpenseReportComponent },
    { path: 'thc-report', component: ThcReportComponent },
    { path: 'duty-tax-report', component: DutyTaxReportComponent },
    { path: 'voucher-report', component: VoucherReportComponent },
];
