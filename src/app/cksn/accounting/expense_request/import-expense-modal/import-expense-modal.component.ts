import { Component, OnInit } from '@angular/core';
import { UserModel } from 'src/app/model/user.model';
import { ExpenseRequest } from 'src/app/services/expenseoperation/expense.service';
import { CSVHelper } from 'src/app/utilities/csv.helper';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import { SessionManagement } from 'src/app/utilities/session_management';
import { StatusCode } from 'src/app/utilities/StatusCode';

@Component({
  selector: 'app-import-expense-modal',
  templateUrl: './import-expense-modal.component.html',
  styleUrls: ['./import-expense-modal.component.scss']
})
export class ImportExpenseModalComponent implements OnInit {
  file: any;
  importStatus = false;
  impSuccess = 0;
  impFail = 0;
  dataSuccessRpt = [];
  dataFailedRpt = [];
  helper = new CSVHelper();
  session: SessionManagement = new SessionManagement();

  constructor(
    private datePip: DateFormatPipe,
    private expenseService: ExpenseRequest,
  ) { }

  ngOnInit(): void {
  }

  onFileChange(event: any) {
    this.file = event
  }

  // On Click Import 
  async onImport() {
    let dataCSV = await this.helper.CSVFileReader(this.file) as Array<any>;
    let modify_date = this.datePip.formatdate(new Date(), "dd-MMM-yyyy hh:mm aa");
    let user = this.session.getLoginSession() as UserModel;
    let approved_by = Number(this.session.getUID());
    console.log(dataCSV);

    if (dataCSV.length > 0) {
      this.importStatus = true;
      let count = 0;
      this.impSuccess = 0;
      this.impFail = 0;
      this.dataFailedRpt = [];
      this.dataSuccessRpt = [];
      dataCSV.forEach(async element => {
        element['MODIFY_DATE'] = modify_date;
        element['APPROVED_BY'] = approved_by;
        element['MODIFY_BY'] = user.lastName + " " + user.firstName;
        this.expenseService.saveDataImportExpense(element).subscribe(result => {
          // if success, remove from dataCSV
          delete element['MODIFY_DATE'];
          delete element['APPROVED_BY'];
          delete element['MODIFY_BY'];

          if (result.status == StatusCode.success) {
            this.impSuccess += 1;
            dataCSV.splice(element, 1);
            this.dataSuccessRpt.push(element);
          } else {
            element.ERROR = result.body[0];
            this.impFail += 1;
            this.dataFailedRpt.push(element);
          }
          count += 1;
          // status import
          if ((count - this.impSuccess) == dataCSV.length) {
            this.importStatus = false;
          }
        });
      })
    }
  }

  // Export Success Import
  exportSuccessEvent() {
    this.helper.export("Import success report", this.dataSuccessRpt);
  }

  // Export Fail Import
  exportEvent() {
    this.helper.export("Import failed report", this.dataFailedRpt);
  }

}
