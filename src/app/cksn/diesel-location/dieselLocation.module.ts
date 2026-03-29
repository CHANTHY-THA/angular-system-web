import { NgModule } from "@angular/core";
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NouisliderModule } from 'ng2-nouislider';
import { TagInputModule } from 'ngx-chips';
import { MaterialModule } from '../../app.module';
import { MatTabsModule } from '@angular/material/tabs';
import { MatButtonModule } from '@angular/material/button';
import { DieselLocationRoutes } from "./dieselLocation.routing";
import { DieselLocationComponent } from "./diesel-location-summary/diesel-location.component";
import { DieselLocationFormComponent } from "./diesel-location-form/diesel-location-form.component";
import { ClipboardModule } from "@angular/cdk/clipboard";
import { MatSortModule } from "@angular/material/sort";

@NgModule({
    imports: [
        CommonModule,
        RouterModule.forChild(DieselLocationRoutes),
        FormsModule,
        ReactiveFormsModule,
        NouisliderModule,
        TagInputModule,
        MaterialModule,
        MatTabsModule,
        MatButtonModule,
        ClipboardModule,
        MatSortModule,
    ],
    declarations: [
        DieselLocationComponent,
        DieselLocationFormComponent
    ]
})
export class DieselLocationModule { }