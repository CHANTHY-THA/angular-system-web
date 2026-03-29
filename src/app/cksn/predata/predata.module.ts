import { NgModule } from "@angular/core";
import { PredataRoutes } from "./predata.routing";
import { PredataComponent } from "./predata.component";
import { PredataService } from '../../services/predata/predata.service';
import { DateFormatPipe } from '../../utilities/DateFormatPipe';
import { AddPredataDialogComponent } from './add-predata-dialog/add-predata-dialog.component';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
// import { NouisliderModule } from 'ng2-nouislider';
import { TagInputModule } from 'ngx-chips';
import { MaterialModule } from '../../app.module';
import { MatMenuModule } from "@angular/material/menu";
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

@NgModule({
    imports: [
        CommonModule,
        RouterModule.forChild(PredataRoutes),
        FormsModule,
        ReactiveFormsModule,
        // NouisliderModule,
        MatMenuModule,
        TagInputModule,
        MaterialModule,
        MatTooltipModule,
        MatButtonModule,
        MatIconModule
    ],
    declarations: [
        PredataComponent,
        AddPredataDialogComponent
    ],
    providers: [
        PredataService,
        DateFormatPipe
    ]
})
export class PredataModule { }