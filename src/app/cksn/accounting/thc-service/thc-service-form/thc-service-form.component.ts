import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable } from 'rxjs';
import { CoaModel } from 'src/app/model/coa.model';
import { Permission } from 'src/app/model/permission.model';
import { ThcSaleServiceModel } from 'src/app/model/thcSaleService.model';
import { UserModel } from 'src/app/model/user.model';
import { CoaService } from 'src/app/services/coa/cos.service';
import { Criterial } from 'src/app/services/predata/criterial';
import { ThcSaleService } from 'src/app/services/thcrequest_expense/thcSaleService.service';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';
import { SessionManagement } from 'src/app/utilities/session_management';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { startWith, map } from 'rxjs/operators';
import swal from 'sweetalert2';

@Component({
  selector: 'app-thc-service-form',
  templateUrl: './thc-service-form.component.html',
  styleUrls: ['./thc-service-form.component.scss']
})
export class ThcServiceFormComponent implements OnInit {
  thcService = new ThcSaleServiceModel();
  dataSource: ThcSaleServiceModel[] = [];
  AccountCodeList: CoaModel[];
  filteredCoa: Observable<CoaModel[]>;
  thcServiceDetailForm: FormGroup;
  isSaving = false;
  session: SessionManagement = new SessionManagement();
  permission: Permission;
  user: UserModel;
  isEdit = "0";
  isSelectEdit = false;

  constructor(
    private matSnackbar: MatSnackBar,
    private thcSaleService: ThcSaleService,
    private readonly activateRoute: ActivatedRoute,
    private coaService: CoaService,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.user = this.session.getLoginSession() as UserModel;
    this.permission = this.user.group.groupPermission.filter(res => res.pageID == Criterial.thcServicePageID)[0];
    if (this.permission?.isView) {
      this.onLoadData();
      this.onLoadCoa();
      this.initForm();
    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  initForm() {
    this.thcServiceDetailForm = new FormGroup(
      {
        serviceName: new FormControl(),
        cost: new FormControl(),
        coa: new FormControl(),
        coaEdit: new FormControl(),
        description: new FormControl()
      }
    )
  }

  onClick_AddService() {
    let service = this.thcServiceDetailForm.value as ThcSaleServiceModel;
    service.coaID = service.coa.ID;

    let status = this.onValidationService(service);
    if (status) {
      this.dataSource.unshift(service);
      this.matSnackbar.open("Success", "success", {
        duration: 3000,
      });
      this.initForm();
      this.onLoadCoa();
    }
  }

  onValidationService(service: ThcSaleServiceModel) {
    let status = true;
    let isExistingData = this.dataSource.filter(fd => fd.serviceName == service.serviceName && fd.coa.ID == service.coa.ID);

    if (isExistingData.length > 0) {
      status = false;
      this.matSnackbar.open("Service is Existing", "invalid", {
        duration: 3000,
      });

    } else if (service.serviceName == null) {
      status = false;
      this.matSnackbar.open("Service name can't be null", "invalid", {
        duration: 4000,
      });

    } else if (service.cost < 0 || service.cost == null) {
      status = false;
      this.matSnackbar.open("Cost can't be null or lower than 0", "invalid", {
        duration: 4000,
      });

    } else if (service.coa == null) {
      status = false;
      this.matSnackbar.open("Coa code can't be null", "invalid", {
        duration: 4000,
      });
    }

    return status;
  }

  rowSelected = new ThcSaleServiceModel()
  onEditEven(row: ThcSaleServiceModel) {
    if (this.rowSelected == undefined) {
      this.rowSelected = row;
    }
    this.isSelectEdit = true;
    this.onLoadCoa();

    if (this.rowSelected != row) {
      this.rowSelected.editing = false;
      row.editing = true;
      this.rowSelected = row;
    }
    else {
      this.rowSelected.editing = true;
    }
  }

  onEnter(row: ThcSaleServiceModel) {
    if (this.rowSelected == undefined) {
      this.rowSelected = row;
    }
    this.isSelectEdit = false;
    this.onLoadCoa();

    if (this.rowSelected == row) {
      this.rowSelected.editing = true;
      row.editing = false;

      if (this.rowSelected.editing) {
        row.coaID = this.thcService.coaID;
      }
      this.rowSelected = row;
    }
    else {
      this.rowSelected.editing = false;
    }
  }

  onCellClick(row: ThcSaleServiceModel) {
    this.dataSource.filter(el => {
      if (el.serviceName != row.serviceName) {
        el.editing = false;
      }
    })
  }

  onClick_deleteService(element: ThcSaleServiceModel) {
    let indexArray = this.dataSource.indexOf(element)
    if (this.dataSource[indexArray].ID == undefined) {
      this.dataSource.splice(indexArray, 1)
      this.matSnackbar.open("Deleted", "success", {
        duration: 4000,
      });
    }
    else {
      this.dataSource[indexArray].isActive = false;
      this.dataSource = this.dataSource.filter(res => res.isActive == true);
      this.matSnackbar.open("Deleted", "success", {
        duration: 4000,
      });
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
        this.dataSource.forEach(service => {
          let thcService = service as ThcSaleServiceModel;
          thcService.modify_date = new Date();
          thcService.modify_by = this.user.lastName + " " + this.user.firstName;

          this.isSaving = true;
          this.thcSaleService.saveThcService(service).subscribe(res => {
            count++;
            this.isSaving = false;
            if (res.status == StatusCode.success) {
              this.matSnackbar.open(res.status, res.status, {
                duration: 3000,
              });

              if (count == this.dataSource.length) {
                this.router.navigate(["/thc-service-summary"]);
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

  onLoadCoa() {
    this.coaService.getAllCoas().subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.AccountCodeList = res.body;

        if (this.isSelectEdit) {
          this.filteredCoa = this.thcServiceDetailForm.get("coaEdit").valueChanges.pipe(
            startWith(''),
            map(value => typeof value === 'string' ? value : value ? value.name : ""),
            map(name => name ? this.onFilteredCoa(name) : this.AccountCodeList.slice())
          )

        } else {
          this.filteredCoa = this.thcServiceDetailForm.get("coa").valueChanges.pipe(
            startWith(''),
            map(value => typeof value === 'string' ? value : value ? value.name : ""),
            map(name => name ? this.onFilteredCoa(name) : this.AccountCodeList.slice())
          )
        }
      }
    })
  }

  onFilteredCoa(val: string): CoaModel[] { return this.AccountCodeList.filter(acc => acc.Coa_code.toLowerCase().includes(val.toLowerCase())) }

  displayFnCoa(coa: CoaModel) { return coa ? coa.Coa_code : undefined; }

  onLoadData() {
    const id = this.activateRoute.snapshot.paramMap.get('id');
    if (id) {
      this.isEdit = "1";
      this.isSaving = true;
      this.thcSaleService.getThcServiceByID(parseInt(id)).subscribe(res => {
        this.isSaving = false;
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.dataSource = res.body;
        }
      })
    }
  }
}
