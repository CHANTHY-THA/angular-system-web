import { Component, OnInit } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, Router } from '@angular/router';
import { CoaModel } from 'src/app/model/coa.model';
import { Permission } from 'src/app/model/permission.model';
import { UserModel } from 'src/app/model/user.model';
import { CoaService } from 'src/app/services/coa/cos.service';
import { Criterial } from 'src/app/services/predata/criterial';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';
import { SessionManagement } from 'src/app/utilities/session_management';
import { StatusCode } from 'src/app/utilities/StatusCode';
import swal from 'sweetalert2';

@Component({
  selector: 'app-coa-form',
  templateUrl: './coa-form.component.html',
  styleUrls: ['./coa-form.component.scss']
})
export class CoaFormComponent implements OnInit {
  coaRequest = new CoaModel();
  dataSource: CoaModel[] = [];
  isSaving = false;
  session: SessionManagement = new SessionManagement();
  permission: Permission;
  user: UserModel;
  isEdit = "0";

  constructor(
    private readonly matSnackbar: MatSnackBar,
    private readonly activateRoute: ActivatedRoute,
    private readonly coaService: CoaService,
    private readonly router: Router
  ) { }

  ngOnInit(): void {
    this.user = this.session.getLoginSession() as UserModel;
    this.permission = this.user.group.groupPermission.find(res => res.pageID == Criterial.chartOfAccountPageID);
    if (this.permission?.isView) {
      this.onLoadData();
    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  onClick_AddCoa() {
    let status = this.onValidationCoa(this.coaRequest);
    if (status) {
      this.dataSource.unshift(this.coaRequest);
      this.matSnackbar.open("Success", "success", {
        duration: 3000,
      });
      this.coaRequest = new CoaModel();
    }
  }

  onValidationCoa(coa: CoaModel) {
    let status = true;
    let isExistingData = this.dataSource.filter(fd => fd.Coa_name == coa.Coa_name && fd.Coa_code == coa.Coa_code);

    if (isExistingData.length > 0) {
      status = false;
      this.matSnackbar.open("Coa is Existing", "invalid", {
        duration: 3000,
      });

    } else if (coa.Coa_name == null) {
      status = false;
      this.matSnackbar.open("Coa name can't be null", "invalid", {
        duration: 4000,
      });

    } else if (coa.Coa_code == null) {
      status = false;
      this.matSnackbar.open("Coa Code can't be null", "invalid", {
        duration: 4000,
      });
    }

    return status;
  }

  rowSelected = new CoaModel()
  onEditEven(row: CoaModel) {
    if (this.rowSelected == undefined) {
      this.rowSelected = row;
    }

    if (this.rowSelected == row) {
      this.rowSelected.editing = true;
    }
    else {
      this.rowSelected.editing = false;
      row.editing = true;
      this.rowSelected = row;
    }
  }

  onEnter(row: CoaModel) {
    if (this.rowSelected == undefined) {
      this.rowSelected = row;
    }

    if (this.rowSelected == row) {
      this.rowSelected.editing = true;
      row.editing = false;
      this.rowSelected = row;
    }
    else {
      this.rowSelected.editing = false;
    }
  }

  onCellClick(row: CoaModel) {
    this.dataSource.filter(el => {
      if (el != row) {
        el.editing = false;
      }
    })
  }

  onClick_deleteService(element: CoaModel) {
    let indexArray = this.dataSource.indexOf(element)
    if (this.dataSource[indexArray].ID == undefined) {
      this.dataSource.splice(indexArray, 1)
      this.matSnackbar.open("Deleted", "success", {
        duration: 4000,
      });

    } else {
      this.dataSource[indexArray].isActive = false;
      this.dataSource = this.dataSource.filter(res => res.isActive == true);
      this.matSnackbar.open("Deleted", "success", {
        duration: 4000,
      });
    }
  }

  onLoadData() {
    const id = this.activateRoute.snapshot.paramMap.get('id');
    if (id) {
      this.isEdit = "1";
      this.isSaving = true;
      this.coaService.getCoaByID(Number.parseInt(id)).subscribe(res => {
        this.isSaving = false;
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.dataSource = res.body;
        }
      })
    }
  }

  onClick_save() {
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
        let count = 0;
        this.dataSource.forEach(coa => {
          this.isSaving = true;
          this.coaService.saveCoa(coa).subscribe(res => {
            count++;
            this.isSaving = false;
            if (res.status == StatusCode.success) {
              this.matSnackbar.open(res.status, res.status, {
                duration: 3000,
              });

              if (count == this.dataSource.length) {
                this.router.navigate(["/chart-of-account"]);
              }
            }
            else {
              this.matSnackbar.open(res.body[0].toString(), res.status);
            }
          })
        })
      }
    })
  }
}
