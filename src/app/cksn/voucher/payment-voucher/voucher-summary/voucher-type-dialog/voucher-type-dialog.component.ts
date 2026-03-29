import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Criterial } from 'src/app/services/predata/criterial';
import { PredataService } from 'src/app/services/predata/predata.service';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { PreData } from 'src/app/model/pre.data';

export class ConfirmationAction {
  title: string = "Save";
  message: string = "Are you sure to save this change?";
  fileTypeCode: number;
  billTypeID: number;
}

@Component({
  selector: 'app-voucher-type-dialog',
  templateUrl: './voucher-type-dialog.component.html',
  styleUrls: ['./voucher-type-dialog.component.scss']
})
export class VoucherTypeDialogComponent implements OnInit {

  voucherType: PreData | undefined;
  voucherTypeList: PreData[] = [];

  constructor(
    public dialogRef: MatDialogRef<VoucherTypeDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: ConfirmationAction,
    private predataService: PredataService
  ) { }

  ngOnInit(): void {
    this.loadPredata();
  }

  // get voucher type list
  loadPredata() {
    this.predataService.getPreDefinedsByCriterial(Criterial.voucher_type).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.voucherTypeList = res.body;

        if (this.data.fileTypeCode == Criterial.booking_file_type_tax) {
          this.voucherTypeList = res.body.filter(type => type.code == 2);

        } else if (this.data.fileTypeCode == Criterial.booking_file_type_non_tax) {
          this.voucherTypeList = res.body.filter(type => type.code == 1);
        }

        this.voucherType = this.data.billTypeID ? this.voucherTypeList.filter(billType => billType.ID == this.data.billTypeID)[0] : this.voucherTypeList[0];
      }
    })
  }

  onNoClick(): void {
    let json = { "id": 0, "voucherType": "" };
    this.dialogRef.close(json);
  }

  onClickCreate(): void {
    let json = { "id": 1, "voucherType": this.voucherType };
    this.dialogRef.close(json);
  }

}
