import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { UserComponent } from './user.component';
import { UserRoutes } from './user.routing';
import { NouisliderModule } from 'ng2-nouislider';
import { TagInputModule } from 'ngx-chips';
import { MaterialModule } from '../app.module';
import { DateAdapter, MAT_DATE_FORMATS } from '@angular/material/core';
import { APP_DATE_FORMATS, AppDateAdapter } from '../utilities/format-datepicker';
import { ChangePasswordComponent } from './change-password/change-password.component';
import {MatFormFieldModule} from '@angular/material/form-field';
import { WizardComponent } from './edit-profile/wizard.component';
import { ResetPasswordComponent } from './reset-password/reset-password.component';
import { UserSettingComponent } from './user-setting/user-setting.component';

@NgModule({
    imports: [
        CommonModule,
        RouterModule.forChild(UserRoutes),
        FormsModule,
        ReactiveFormsModule,
        NouisliderModule,
        TagInputModule,
        MaterialModule,
        MatFormFieldModule
    ],
    declarations: [
        UserComponent,
        ChangePasswordComponent,
        ResetPasswordComponent,
        WizardComponent,
        UserSettingComponent
    ],
    providers:[  {provide: DateAdapter, useClass: AppDateAdapter},
        {provide: MAT_DATE_FORMATS, useValue: APP_DATE_FORMATS} ]
})

export class UserModule {}
