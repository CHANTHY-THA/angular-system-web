import { Component, Inject, OnInit, ViewChild } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { ContainerModel } from 'src/app/model/container.model';
import { CostFormComponent } from '../fleet-form/cost-form-tag/cost-form-tag.component';
import { DieselFormComponent } from '../fleet-form/diesel-form-tag/diesel-form-tag.component';
import { BaseComponent } from 'src/app/cksn/baseComponent';
import { Router } from '@angular/router';
import swal from 'sweetalert2';
import { ContainerService } from 'src/app/services/container/container.service';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { MatSnackBar } from '@angular/material/snack-bar';
import { FormControl, FormGroup } from '@angular/forms';

export class ConfirmationAction {
  title: String = "Save";
  message: String = "Are you sure to save this change?";
  container: ContainerModel;
}

@Component({
  selector: 'app-container-detail',
  templateUrl: './container-detail.component.html',
  styleUrls: ['./container-detail.component.scss']
})
export class ContainerDetailComponent extends BaseComponent implements OnInit {
  // @ViewChild('viewDiesel', { static: false }) viewDiesel: DieselFormComponent;
  // @ViewChild('viewCost', { static: false }) viewCost: CostFormComponent;

  containerFormEditor: FormGroup;
  container: ContainerModel;
  isSaving = false;
  isEditMode = false;

  constructor(
    public router: Router,
    public dialogRef: MatDialogRef<ContainerDetailComponent>,
    @Inject(MAT_DIALOG_DATA) public data: ConfirmationAction,
    private containerService: ContainerService,
    private matSnackbar: MatSnackBar,
  ) { super(router); }

  ngOnInit(): void {
    // console.log(this.data);
    this.container = this.data.container;
    this.initEditForm();
  }

  initEditForm() {
    this.containerFormEditor = new FormGroup({
      bizPartner: new FormControl(),
      driverName: new FormControl(),
      driverTel: new FormControl(),
      trailerNo: new FormControl(),
      plateNo: new FormControl()
    });
  }

  close(): void {
    this.dialogRef.close();
  }

  onClickSave_Fleet(): void {
    swal({
      title: "Are you sure to save?",
      html: "You won't be able to revert this!",
      type: 'warning',
      showCancelButton: true,
      confirmButtonClass: 'btn btn-info',
      cancelButtonClass: 'btn btn-default',
      confirmButtonText: 'Yes',
      buttonsStyling: false
    }).then((result) => {
      if (result.value) {
        // this.isSaving = true;
        console.log("Save Fleet");
        this.containerService.saveTheContainer(this.container).subscribe((res) => {
          if (res.status == StatusCode.success) {
            this.matSnackbar.open("Container updated successfully", "Success", {
              duration: 3000,
            });
          }
          else {
            this.matSnackbar.open("Failed to update container", "Error", {
              duration: 3000,
            });
          }
          // this.isSaving = false;
        });
      }
      else {
        this.matSnackbar.open("Failed to save fleet", "Close", {
          duration: 3000,
        });
      }
    });
  }

}
