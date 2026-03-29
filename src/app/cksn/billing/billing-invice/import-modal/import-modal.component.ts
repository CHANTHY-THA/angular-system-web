import { Component, Inject } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { UserModel } from 'src/app/model/user.model';
import { BillingService } from 'src/app/services/billing/billing.service';
import { CSVHelper } from 'src/app/utilities/csv.helper';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import { SessionManagement } from 'src/app/utilities/session_management';
import { StatusCode } from 'src/app/utilities/StatusCode';

export class ConfirmationAction {
  id: number
  title: string = "Save"
  message: string = "Are you sure to save this change?"
}

@Component({
  selector: 'app-import-modal',
  templateUrl: './import-modal.component.html',
  styleUrls: ['./import-modal.component.scss']
})
export class ImportModalComponent {
  selectedFile: File | null = null;
  fileName: string;
  importStatus = false;
  impSuccess = 0;
  impFail = 0;
  dataSuccessRpt = [];
  dataFailedRpt = [];
  helper = new CSVHelper();
  session: SessionManagement = new SessionManagement();

  constructor(
    public readonly dialogRef: MatDialogRef<ImportModalComponent>,
    @Inject(MAT_DIALOG_DATA) public readonly data: ConfirmationAction,
    private readonly datePip: DateFormatPipe,
    private readonly billingService: BillingService
  ) { }

  onFileSelected(event: any): void {
    this.selectedFile = event;
    this.fileName = event.target.files[0]?.name;
  }

  async onImport() {
    const dataCSV = await this.helper.CSVFileReader(this.selectedFile) as Array<any>;
    const modify_date = this.datePip.formatdate(new Date(), "dd-MMM-yyyy hh:mm aa");
    const user = this.session.getLoginSession() as UserModel;
    const approved_by = Number(this.session.getUID());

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
        this.billingService.saveDataImportBillingRequest(element).subscribe(result => {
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
  exportFailEvent() {
    this.helper.export("Import failed report", this.dataFailedRpt);
  }

}
