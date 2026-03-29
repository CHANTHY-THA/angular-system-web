import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { NgModule } from '@angular/core';
import { DragDropModule } from '@angular/cdk/drag-drop';
import { MaterialModule } from '../../app.module';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NouisliderModule } from 'ng2-nouislider';
import { TagInputModule } from 'ngx-chips';
import { DateFormatPipe } from '../../utilities/DateFormatPipe';
import { NgxPicaModule } from 'ngx-pica';
import { MAT_DATE_FORMATS } from '@angular/material/core';
import { DateAdapter } from '@angular/material/core';
import { AppDateAdapter, APP_DATE_FORMATS } from '../../utilities/format-datepicker';
import { NgbModule } from '@ng-bootstrap/ng-bootstrap';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { library as fontLibrary } from '@fortawesome/fontawesome-svg-core';
import { PdfViewerModule } from 'ng2-pdf-viewer'; // <- import PdfViewerModule
import { faCalendar, faClock } from '@fortawesome/free-regular-svg-icons';
import { VoucherRoutes } from './voucher.routing';
import { VoucherSummaryComponent } from './payment-voucher/voucher-summary/voucher-summary.component';
import { VoucherFormComponent } from './payment-voucher/voucher-form/voucher-form.component';
import { VoucherItemSummaryComponent } from './voucher-item/voucher-item-summary/voucher-item-summary.component';
import { VoucherItemFormComponent } from './voucher-item/voucher-item-form/voucher-item-form.component';
import { VoucherTypeDialogComponent } from './payment-voucher/voucher-summary/voucher-type-dialog/voucher-type-dialog.component';


fontLibrary.add(
    faCalendar,
    faClock
);

@NgModule({
    imports: [
        CommonModule,
        RouterModule.forChild(VoucherRoutes),
        FormsModule,
        ReactiveFormsModule,
        NouisliderModule,
        TagInputModule,
        MaterialModule,
        FontAwesomeModule,
        NgxPicaModule,
        NgbModule,
        PdfViewerModule,
        DragDropModule
    ],
    declarations: [
        VoucherSummaryComponent,
        VoucherFormComponent,
        VoucherItemSummaryComponent,
        VoucherItemFormComponent,
        VoucherTypeDialogComponent
    ],
    providers: [
        DateFormatPipe,
        { provide: DateAdapter, useClass: AppDateAdapter },
        { provide: MAT_DATE_FORMATS, useValue: APP_DATE_FORMATS }
    ]
})
export class VoucherModule {

}