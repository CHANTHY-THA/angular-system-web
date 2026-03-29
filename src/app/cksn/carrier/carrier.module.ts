import { NgModule } from "@angular/core";
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NouisliderModule } from 'ng2-nouislider';
import { TagInputModule } from 'ngx-chips';
import { MaterialModule } from '../../app.module';
import { CarrierRoutes } from "./carrier.routing";
import { CarrierComponent } from "./carrier-summary/carrier.component";
import { CarrierFormComponent } from './carrier-form/carrier-form.component';
import { CarrierImportModalComponent } from './carrier-import-modal/carrier-import-modal.component';
import { MatSortModule } from "@angular/material/sort";

@NgModule({
    imports: [
        CommonModule,
        RouterModule.forChild(CarrierRoutes),
        FormsModule,
        ReactiveFormsModule,
        NouisliderModule,
        TagInputModule,
        MaterialModule,
        MatSortModule
    ],
    declarations: [
        CarrierComponent,
        CarrierFormComponent,
        CarrierImportModalComponent,
    ],
})
export class CarrierMule { }