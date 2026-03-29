import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';

export class ConfirmationAction {
  id: number
  title: string = "Save"
  message: string = "Are you sure to save this change?"
}

@Component({
  selector: 'app-ask-for-input-dialog',
  templateUrl: './ask-for-input-dialog.component.html',
  styleUrls: ['./ask-for-input-dialog.component.scss']
})
export class AskForInputDialogComponent implements OnInit {
  remark: string

  constructor(
    public dialogRef: MatDialogRef<AskForInputDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: ConfirmationAction
  ) { }

  ngOnInit(): void {
  }

  onNoClick(): void {
    this.dialogRef.close(0);
  }

  onYesClick(): void {
    let res = {
      code: 1,
      remark: this.remark
    }
    this.dialogRef.close(res);
  }

}
