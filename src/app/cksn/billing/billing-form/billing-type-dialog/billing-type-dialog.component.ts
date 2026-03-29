import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Criterial } from 'src/app/services/predata/criterial';
import { PredataService } from 'src/app/services/predata/predata.service';
import { StatusCode } from 'src/app/utilities/StatusCode';

export class ConfirmationAction {
  title: String = "Save";
  message: String = "Are you sure to save this change?";
  fileTypeCode: number;
  billTypeID: number;
}

@Component({
  selector: 'app-billing-type-dialog',
  templateUrl: './billing-type-dialog.component.html',
  styleUrls: ['./billing-type-dialog.component.scss']
})
export class BillingTypeDialogComponent implements OnInit {
  billingType: any;
  billTypeList = [];

  constructor(
    public dialogRef: MatDialogRef<BillingTypeDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: ConfirmationAction,
    private predataService: PredataService
  ) { }

  ngOnInit(): void {
    this.loadPredata();
  }

  // Get pre billing type list
  loadPredata() {
    this.predataService.getPreDefinedsByCriterial(Criterial.billType).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.billTypeList = res.body;

        if (this.data.fileTypeCode == Criterial.booking_file_type_tax) {
          this.billTypeList = res.body.filter(type => type.code == 2);

        } else if (this.data.fileTypeCode == Criterial.booking_file_type_non_tax) {
          this.billTypeList = res.body.filter(type => type.code == 1);
        }

        this.billingType = this.data.billTypeID ? this.billTypeList.filter(billType => billType.ID == this.data.billTypeID)[0] : this.billTypeList[0];
      }
    })
  }

  onNoClick(): void {
    let json = { "id": 0, "billingType": "" };
    this.dialogRef.close(json);
  }

  onClickCreate(): void {
    let json = { "id": 1, "billingType": this.billingType };
    this.dialogRef.close(json);
  }

}
