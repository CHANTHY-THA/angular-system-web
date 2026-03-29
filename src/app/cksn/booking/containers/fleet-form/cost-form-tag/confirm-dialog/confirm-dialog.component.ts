import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';

export class ConfirmationAction {
  id?: number;
  title: string = 'Save';
  message: string = 'Are you sure to save this change?';
  saveAll: boolean = false;
}

@Component({
  selector: 'app-confirm-dialog',
  templateUrl: './confirm-dialog.component.html',
  styleUrls: ['./confirm-dialog.component.css']
})
export class ConfirmDialogComponent {

  constructor(
    public dialogRef: MatDialogRef<ConfirmDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: ConfirmationAction
  ) {
    if (data.saveAll === undefined) {
      data.saveAll = false;
    }
  }

  onNoClick(): void {
    this.dialogRef.close({ confirmed: false });
  }

  onYesClick(): void {
    this.dialogRef.close({ confirmed: true, saveAll: this.data.saveAll });
  }
}
