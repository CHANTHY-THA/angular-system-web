import { NgModule } from "@angular/core";
import { PredataRoutes } from "./group.routing";
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { NouisliderModule } from 'ng2-nouislider';
import { TagInputModule } from 'ngx-chips';
import { MaterialModule } from '../../app.module';
import { GroupComponent } from './group.component';
import { GroupFormComponent } from "./group-form/group-form.component";
import { DepartmentComponent } from "../department/department.component";
import { MatTooltipModule } from "@angular/material/tooltip";
import { GroupBorderComponent } from "./group-border/group-border.component";

@NgModule({
    imports: [
        CommonModule,
        RouterModule.forChild(PredataRoutes),
        FormsModule,
        ReactiveFormsModule,
        NouisliderModule,
        TagInputModule,
        MaterialModule,
        MatTooltipModule
    ],
    declarations: [
        GroupComponent,
        GroupFormComponent,
        DepartmentComponent,
        GroupBorderComponent
    ]
})
export class GroupModule { }