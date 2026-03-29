import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ExchangeRateModel } from 'src/app/model/exchange_rate.model';
import { ExchangeRateHistoryModel } from 'src/app/model/exchange_rate_history.model';
import { Permission } from 'src/app/model/permission.model';
import { UserModel } from 'src/app/model/user.model';
import { ExchangeRateService } from 'src/app/services/exchange_rate/exchange_rate.service';
import { ExchangeRateHistoryService } from 'src/app/services/exchange_rate/exchange_rate_history.service';
import { Criterial } from 'src/app/services/predata/criterial';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { SessionManagement } from 'src/app/utilities/session_management';

export class ConfirmationAction {
  id: number
  title: String = "Save"
  message: String = "Are you sure to save this change?"
}

@Component({
  selector: 'app-exchange-rate-form',
  templateUrl: './exchange-rate-form.component.html',
  styleUrls: ['./exchange-rate-form.component.scss']
})
export class ExchangeRateFormComponent implements OnInit {

  exchangeRate = new ExchangeRateModel();
  session: SessionManagement = new SessionManagement();
  permission: Permission;

  constructor(
    public dialogRef: MatDialogRef<ExchangeRateFormComponent>,
    @Inject(MAT_DIALOG_DATA) public data: ConfirmationAction,
    private readonly exchangeRateService: ExchangeRateService,
    private readonly datePip: DateFormatPipe,
    private readonly matSnackbar: MatSnackBar,
    private readonly exchangeHistoryService: ExchangeRateHistoryService
  ) { }

  ngOnInit(): void {
    let user = this.session.getLoginSession() as UserModel;
    this.permission = user.group.groupPermission.find(res => res.pageID == Criterial.exchangeRateID);

    if (this.permission && this.permission.isView == true) {
      this.onLoadData();
    }

  }

  onLoadData() {
    this.exchangeRateService.getExchangeRateByID(this.data.id).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.exchangeRate = res.body[0] as ExchangeRateModel
      }
    })
  }

  onNoClick() {
    this.dialogRef.close(0);
  }

  // save exchange rate
  onClickSave() {
    let user = this.session.getLoginSession() as UserModel
    let exchange = new ExchangeRateModel
    exchange.ID = this.exchangeRate.ID
    exchange.amount = this.exchangeRate.amount
    exchange.description = this.exchangeRate.description
    exchange.modify_date = this.datePip.formatdate(new Date(), 'yyyy-MM-dd hh:mm aa');
    exchange.modify_by = user.lastName.toUpperCase() + " " + user.firstName[0].toUpperCase() + user.firstName.substr(1).toLowerCase()

    let status = this.onValidationRate(exchange);
    if (status) {
      this.exchangeRateService.saveExchangeRate(exchange).subscribe(res => {
        if (res.status == StatusCode.success) {
          this.onSaveHistory(res.body);
          // this.dialogRef.close(1);
        }
      })
    }
  }

  //save exchange history
  onSaveHistory(exchange) {
    let history = new ExchangeRateHistoryModel()
    history.exchangeID = exchange.ID
    history.amount = exchange.amount
    history.description = exchange.description
    history.modify_date = exchange.modify_date
    history.modify_by = exchange.modify_by

    this.exchangeHistoryService.saveExchangeHistory(history).subscribe(res => {
      if (res.status == StatusCode.success) {
        this.dialogRef.close(1);
      }
    })

  }

  //validation exchange rate
  onValidationRate(exchangeRate) {
    let status = true;
    let current_date = this.datePip.formatdate(new Date(), 'yyyy-MM-dd');
    let modify_date = this.datePip.formatdate(this.exchangeRate.modify_date, 'yyyy-MM-dd');
    let day = new Date(current_date).getUTCDay();

    if (exchangeRate.rate <= 0) {
      status = false;
      this.matSnackbar.open("Exchange Rate Can't be 0 or < 0", "Invalid", {
        duration: 3000,
      });
    }

    //Normal user can update only one time a day | Team leader can update multiple day (isViewAll = true)
    if (modify_date == current_date && this.permission.isViewAll == false) {
      status = false;
      this.matSnackbar.open("You can update only one time a day!", "Invalid", {
        duration: 3000,
      });
    }

    //user can not update exchange rate in the weekend
    if ([6, 0].includes(day)) {
      status = false;
      this.matSnackbar.open("You can't update exchange rate in the weekend!", "Invalid", {
        duration: 3000,
      });
    }

    return status;
  }

}
