import { NgModule } from "@angular/core";
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NouisliderModule } from 'ng2-nouislider';
import { TagInputModule } from 'ngx-chips';
import { MaterialModule } from '../../app.module';
import { DryPortRoutes } from "./dryport.routing";
import { MatTabsModule } from '@angular/material/tabs';
import { MatButtonModule } from '@angular/material/button';
import { DryPortComponent } from "./dryport.component";
import { DryPortFormComponent } from "./dryport-form/dryport-form.component";

@NgModule({
    imports: [
        CommonModule,
        RouterModule.forChild(DryPortRoutes),
        FormsModule,
        ReactiveFormsModule,
        NouisliderModule,
        TagInputModule,
        MaterialModule,
        MatTabsModule,
        MatButtonModule
    ],
    declarations: [
        DryPortComponent,
        DryPortFormComponent
    ]
})
export class DryPortModule { }