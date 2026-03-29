import { Component, Inject } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { CoaService } from 'src/app/services/coa/cos.service';
import { CSVHelper } from 'src/app/utilities/csv.helper';
import { StatusCode } from 'src/app/utilities/StatusCode';

@Component({
  selector: 'app-coa-import-modal',
  templateUrl: './coa-import-modal.component.html',
  styleUrls: ['./coa-import-modal.component.scss'],
})
export class CoaImportModalComponent {
  selectedFile: File | null = null;
  fileName = '';
  isDragging = false;
  importStatus = false;
  impSuccess = 0;
  impFail = 0;
  dataSuccessRpt: any[] = [];
  dataFailedRpt: any[] = [];

  private readonly helper = new CSVHelper();

  constructor(
    public readonly dialogRef: MatDialogRef<CoaImportModalComponent>,
    @Inject(MAT_DIALOG_DATA) public readonly data: { title: string },
    private readonly coaService: CoaService,
  ) { }

  onFileSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    this.setFile(file);
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging = true;
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.isDragging = false;
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDragging = false;
    const file = event.dataTransfer?.files?.[0];
    if (file && !file.name.endsWith('.csv')) {
      alert('Please drop a valid .csv file.');
      return;
    }
    this.setFile(file);
  }

  private setFile(file: File | undefined): void {
    if (!file) return;
    this.selectedFile = file;
    this.fileName = file.name;
  }

  private parseCSVFile(file: File): Promise<any[]> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsText(file);
      reader.onload = () => {
        const csvRecordsArray = (reader.result as string).split(/\r\n|\n/);
        const headers = this.helper.getHeaderArray(csvRecordsArray);
        resolve(this.helper.getDataRecordsArrayFromCSVFile(csvRecordsArray, headers));
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
    });
  }

  async onImport(): Promise<void> {
    if (!this.selectedFile) return;

    const dataCSV = await this.parseCSVFile(this.selectedFile);
    if (!dataCSV.length) return;

    this.importStatus = true;
    this.impSuccess = 0;
    this.impFail = 0;
    this.dataSuccessRpt = [];
    this.dataFailedRpt = [];

    this.coaService.importCoa(dataCSV).subscribe({
      next: result => {
        this.importStatus = false;
        if (result.status === StatusCode.success && result.body?.[0]) {
          const { success, failed, successRows, failedRows } = result.body[0];
          this.impSuccess = success;
          this.impFail = failed;
          this.dataSuccessRpt = successRows ?? [];
          this.dataFailedRpt = failedRows ?? [];
        }
      },
      error: () => {
        this.importStatus = false;
      }
    });
  }

  exportSuccessReport(): void {
    this.helper.export('COA import success report', this.dataSuccessRpt);
  }

  exportFailReport(): void {
    this.helper.export('COA import failed report', this.dataFailedRpt);
  }
}
