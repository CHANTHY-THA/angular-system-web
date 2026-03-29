import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ConfirmationAction } from 'src/app/cksn/ask-for-confirmation-dialog/ask-for-confirmation-dialog.component';
import { DutyTaxRateModel } from 'src/app/model/duty_tax_rate.model';
import { UserModel } from 'src/app/model/user.model';
import { DutyTaxRateService } from 'src/app/services/duty_tax/duty_tax_rate.service';
import { Criterial } from 'src/app/services/predata/criterial';
import { PredataService } from 'src/app/services/predata/predata.service';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import { SessionManagement } from 'src/app/utilities/session_management';
import { StatusCode } from 'src/app/utilities/StatusCode';

@Component({
  selector: 'app-duty-rate-form',
  templateUrl: './duty-rate-form.component.html',
  styleUrls: ['./duty-rate-form.component.scss']
})
export class DutyRateFormComponent implements OnInit {
  dutyTaxRate = new DutyTaxRateModel();
  session: SessionManagement = new SessionManagement();
  user: UserModel;
  dutyTaxTypeList = [];

  constructor(
    private readonly dialogRef: MatDialogRef<DutyRateFormComponent>,
    @Inject(MAT_DIALOG_DATA) public data: ConfirmationAction,
    private readonly dutyTaxRateService: DutyTaxRateService,
    private datePip: DateFormatPipe,
    private matSnackbar: MatSnackBar,
    private predataService: PredataService
  ) { }

  ngOnInit(): void {
    this.user = this.session.getLoginSession() as UserModel;
    this.onLoadData();
    this.onLoadPredata();
  }

  // on load data
  onLoadData() {
    if (this.data.id) {
      this.dutyTaxRateService.getDutyTaxRateByID(this.data.id).subscribe(res => {
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.dutyTaxRate = res.body[0] as DutyTaxRateModel;
        }
      });
    }
  }

  onLoadPredata() {
    this.predataService.getPreDefinedsByCriterial(Criterial.duty_tax_fileType).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.dutyTaxTypeList = res.body;
        if (this.dutyTaxRate.typeID == null) {
          this.dutyTaxRate.typeID = this.dutyTaxTypeList[0].code;
        }
      }
    })
  }

  onNoClick() {
    this.dialogRef.close(0);
  }

  // save exchange rate
  onClickSave() {
    let rate = new DutyTaxRateModel;
    rate.ID = this.dutyTaxRate.ID;
    rate.amount = this.dutyTaxRate.amount;
    rate.typeID = this.dutyTaxRate.typeID;
    rate.description = this.dutyTaxRate.description;
    rate.modify_date = this.datePip.formatdate(new Date(), 'yyyy-MM-dd hh:mm aa');
    rate.modify_by = this.user.lastName.toUpperCase() + " " + this.user.firstName[0].toUpperCase() + this.user.firstName.substring(1).toLowerCase();

    let status = this.onValidationRate(rate);
    if (status) {
      this.dutyTaxRateService.saveDutyTaxRate(rate).subscribe(res => {
        if (res.status == StatusCode.success) {
          this.dialogRef.close(1);
          this.matSnackbar.open(res.status, "Success", {
            duration: 4000,
          });
        } else {
          this.matSnackbar.open(res.status.toString(), "Success", {
            duration: 4000,
          });
        }
      })
    }
  }

  //validation exchange rate
  onValidationRate(rate: DutyTaxRateModel) {
    let status = true;
    if (rate.amount <= 0) {
      status = false;
      this.matSnackbar.open("Rate Can't be 0 or < 0", "Invalid", {
        duration: 3000,
      });
    }
    return status;
  }

}
