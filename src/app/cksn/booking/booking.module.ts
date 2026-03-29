import { CommonModule, DatePipe } from '@angular/common';
import { RouterModule } from '@angular/router';
import { NgModule } from '@angular/core';
import { BookingRoutes } from './booking.routing';
import { BookingFormComponent } from './booking-form/booking-form.component';
import { BookingsComponent } from './booking-home/booking-home.component';
import { MaterialModule } from '../../app.module';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NouisliderModule } from 'ng2-nouislider';
import { TagInputModule } from 'ngx-chips';
import { UserService } from '../../services/user/user.service';
import { DateFormatPipe } from '../../utilities/DateFormatPipe';
import { FilterDialogComponent } from './booking-home/filter-dialog/filter-dialog.component';
import { NgxPicaModule } from 'ngx-pica';
import { ContainerComponent } from './containers/container.component';
import { AppDateAdapter, APP_DATE_FORMATS } from '../../utilities/format-datepicker';
import { HomeComponent } from './home/home.component';
import { NgbModule } from '@ng-bootstrap/ng-bootstrap';
import { DateTimePickerComponent } from '../date-time-picker/date-time-picker.component';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { library as fontLibrary } from '@fortawesome/fontawesome-svg-core';
import { PdfViewerModule } from 'ng2-pdf-viewer';
import { faCalendar, faClock } from '@fortawesome/free-regular-svg-icons';
import { OwlDateTimeModule, OwlNativeDateTimeModule, OWL_DATE_TIME_FORMATS } from 'ng-pick-datetime';
import { NumberDirective } from '../../utilities/NumberDirective';
import { DateFilterPipe } from '../../utilities/DateFilterPipe';
import { DateAdapter, MAT_DATE_FORMATS } from '@angular/material/core';
import { CustomerComponent } from '../customer/customer-component/customer.tag';
import { ContainerTag } from './booking-form/container-tag/container.tag';
import { CellCursorDirective } from './booking-form/container-tag/cellCursor';
import { FleetImportModalComponent } from './containers/fleet-import-modal/fleet-import-modal.component';
import { NgEventBus } from 'ng-event-bus';
import { BookingDetailComponent } from './booking-detail/booking-detail.component';
import { DragDropModule } from '@angular/cdk/drag-drop';
import { MultipleDropComponent } from './booking-form/multiple-drop/multiple-drop.component';
import { ClipboardModule } from '@angular/cdk/clipboard';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatListModule } from '@angular/material/list';
import { FleetFormComponent } from './containers/fleet-form/fleet-form.component';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatMenuModule } from '@angular/material/menu';
import { FleetBizPartnerComponent } from './containers/fleet-biz-partner/fleet-biz-summary/fleet-biz-partner.component';
import { FleetBizFormComponent } from './containers/fleet-biz-partner/fleet-biz-form/fleet-biz-form.component';
import { BillingTagComponent } from '../billing/billing-tag/billing-tag.component';
import { DieselFormComponent } from './containers/fleet-form/diesel-form-tag/diesel-form-tag.component';
import { CostFormComponent } from './containers/fleet-form/cost-form-tag/cost-form-tag.component';
import { ConfirmDialogComponent } from './containers/fleet-form/cost-form-tag/confirm-dialog/confirm-dialog.component';
import { TruckDetailDialogComponent } from './containers/truck-detail-dialog/truck-detail-dialog.component';
import { MatTableModule } from '@angular/material/table';
import { CostServiceComponent } from './cost-service/cost-service.component';
import { CostServiceFormComponent } from './cost-service/cost-service-form/cost-service-form.component';
import { ContainerDetailComponent } from './containers/container-detail/container-detail.component';
import { MatDialogModule } from '@angular/material/dialog';
import { FleetCostFormComponent } from './containers/fleet-cost/fleet-cost-form/fleet-cost-form.component';
import { FleetCostSummaryComponent } from './containers/fleet-cost/fleet-cost-summary/fleet-cost-summary.component';
import { MatSortModule } from '@angular/material/sort';
import { MatDividerModule } from '@angular/material/divider';
import { MatButtonToggleModule } from '@angular/material/button-toggle';

export const MY_NATIVE_FORMATS = {
    fullPickerInput: { year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' },
    datePickerInput: { year: 'numeric', month: 'numeric', day: 'numeric' },
    timePickerInput: { hour: 'numeric', minute: 'numeric' },
    monthYearLabel: { year: 'numeric', month: 'short' },
    dateA11yLabel: { year: 'numeric', month: 'long', day: 'numeric' },
    monthYearA11yLabel: { year: 'numeric', month: 'long' },
};


fontLibrary.add(
    faCalendar,
    faClock
);

@NgModule({
    imports: [
        CommonModule,
        RouterModule.forChild(BookingRoutes),
        FormsModule,
        ReactiveFormsModule,
        NouisliderModule,
        TagInputModule,
        MaterialModule,
        FontAwesomeModule,
        NgxPicaModule,
        NgbModule,
        PdfViewerModule,
        OwlDateTimeModule,
        OwlNativeDateTimeModule,
        MatAutocompleteModule,
        DragDropModule,
        ClipboardModule,
        MatCheckboxModule,
        MatListModule,
        MatMenuModule,
        MatTableModule,
        MatDialogModule,
        MatSortModule,
        MatDividerModule,
        MatButtonToggleModule
    ],
    declarations: [
        BookingsComponent,
        BookingFormComponent,
        BookingDetailComponent,
        ContainerComponent,
        HomeComponent,
        CustomerComponent,
        ContainerTag,
        FilterDialogComponent,
        DateTimePickerComponent,
        NumberDirective,
        CellCursorDirective,
        DateFilterPipe,
        FleetImportModalComponent,
        BillingTagComponent,
        MultipleDropComponent,
        FleetFormComponent,
        FleetBizPartnerComponent,
        FleetBizFormComponent,
        DieselFormComponent,
        CostFormComponent,
        ConfirmDialogComponent,
        TruckDetailDialogComponent,
        CostServiceComponent,
        CostServiceFormComponent,
        ContainerDetailComponent,
        FleetCostFormComponent,
        FleetCostSummaryComponent
    ],
    providers: [
        UserService,
        DateFormatPipe,
        DatePipe,
        NgEventBus,
        { provide: DateAdapter, useClass: AppDateAdapter },
        { provide: MAT_DATE_FORMATS, useValue: APP_DATE_FORMATS },
        { provide: OWL_DATE_TIME_FORMATS, useValue: MY_NATIVE_FORMATS },
    ]
})
export class BookingModule { }