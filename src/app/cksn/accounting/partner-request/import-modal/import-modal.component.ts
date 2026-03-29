import { Component, Inject } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { UserModel } from 'src/app/model/user.model';
import { PartnerPortalService } from 'src/app/services/partnerPortal/partnerPortal.service';
import { CSVHelper } from 'src/app/utilities/csv.helper';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import { SessionManagement } from 'src/app/utilities/session_management';
import { StatusCode } from 'src/app/utilities/StatusCode';

export class ConfirmationAction {
  id: number;
  title: string = 'Save';
  message: string = 'Are you sure to save this change?';
}

@Component({
  selector: 'app-import-modal',
  templateUrl: './import-modal.component.html',
  styleUrls: ['./import-modal.component.scss']
})
export class ImportPartnerModalComponent {
  selectedFile: Event | null = null;
  fileName: string;
  importStatus = false;
  impSuccess = 0;
  impFail = 0;
  dataSuccessRpt: any[] = [];
  dataFailedRpt: any[] = [];

  private readonly helper = new CSVHelper();
  private readonly session = new SessionManagement();

  constructor(
    public readonly dialogRef: MatDialogRef<ImportPartnerModalComponent>,
    @Inject(MAT_DIALOG_DATA) public readonly data: ConfirmationAction,
    private readonly datePipe: DateFormatPipe,
    private readonly partnerPortalService: PartnerPortalService,
  ) { }

  onFileSelected(event: Event): void {
    this.selectedFile = event;
    this.fileName = (event.target as HTMLInputElement).files?.[0]?.name ?? '';
  }

  async onImport(): Promise<void> {
    const dataCSV = await this.helper.CSVFileReader(this.selectedFile) as Array<any>;
    if (!dataCSV.length) return;

    const modify_date = this.datePipe.formatdate(new Date(), 'dd-MMM-yyyy hh:mm aa');
    const user = this.session.getLoginSession() as UserModel;
    const approved_by = Number(this.session.getUID());
    const modify_by = `${user.lastName} ${user.firstName}`;

    this.importStatus = true;
    this.impSuccess = 0;
    this.impFail = 0;
    this.dataFailedRpt = [];
    this.dataSuccessRpt = [];

    const total = dataCSV.length;
    let count = 0;

    const finalize = () => {
      if (++count === total) {
        this.importStatus = false;
      }
    };

    dataCSV.forEach(row => {
      const payload = { ...row, MODIFY_DATE: modify_date, APPROVED_BY: approved_by, MODIFY_BY: modify_by };

      this.partnerPortalService.saveDataImportPartnerRequest(payload).subscribe({
        next: result => {
          if (result.status === StatusCode.success) {
            this.impSuccess++;
            this.dataSuccessRpt.push(row);
          } else {
            this.impFail++;
            this.dataFailedRpt.push({ ...row, ERROR: result.body?.[0] });
          }
          finalize();
        },
        error: err => {
          this.impFail++;
          this.dataFailedRpt.push({ ...row, ERROR: err?.error?.message ?? err?.message ?? 'Unknown error' });
          finalize();
        }
      });
    });
  }

  exportSuccessEvent(): void {
    this.helper.export('Import success report', this.dataSuccessRpt);
  }

  exportFailEvent(): void {
    this.helper.export('Import failed report', this.dataFailedRpt);
  }
}
