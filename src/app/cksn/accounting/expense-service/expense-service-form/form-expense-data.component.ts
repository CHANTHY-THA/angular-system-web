import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, Router } from '@angular/router';
import { Permission } from 'src/app/model/permission.model';
import { Pre_expenseModel } from 'src/app/model/expenst_list.model';
import { UserModel } from 'src/app/model/user.model';
import { Criterial } from 'src/app/services/predata/criterial';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';
import { SessionManagement } from 'src/app/utilities/session_management';
import { CoaModel } from 'src/app/model/coa.model';
import { CoaService } from 'src/app/services/coa/cos.service';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { Observable } from 'rxjs';
import { startWith, map } from 'rxjs/operators';
import { AskForConfirmationDialogComponent } from '../../../ask-for-confirmation-dialog/ask-for-confirmation-dialog.component';
import { Service_Operation } from 'src/app/services/service_operation/operation.service';
import { CSVHelper } from 'src/app/utilities/csv.helper';
import swal from 'sweetalert2';

@Component({
  selector: 'app-form-expense-data',
  templateUrl: './form-expense-data.component.html',
  styleUrls: ['./form-expense-data.component.scss']
})
export class FormExpenseDataComponent implements OnInit {
  dataSource: Pre_expenseModel[] = []
  filteredCoa: Observable<CoaModel[]>
  AccoundCodeLIst: CoaModel[]
  expenseDetailForm: FormGroup
  preExpense = new Pre_expenseModel()

  isEdit = "0";
  coaID = null
  accCode = ''
  ID: number = 0
  isModify = true
  isSaving = false;
  removeServiceList = []
  checked = false
  firstName = ""
  isSelectEdit = '0'

  session: SessionManagement = new SessionManagement()
  permission: Permission
  serviceOperationList: any[];

  file: any;
  importStatus = false;
  impSuccess = 0;
  impFail = 0;
  helper = new CSVHelper()
  dataFailedRpt = []

  serviceTypeList = [
    { "ID": 1, "value": "Document" },
    { "ID": 2, "value": "Container" }
  ]

  constructor(
    public router: Router,
    private coaService: CoaService,
    private operationService: Service_Operation,
    private matSnackbar: MatSnackBar,
    private dialog: MatDialog,
    private activateRoute: ActivatedRoute,
  ) { }

  ngOnInit(): void {
    let user = this.session.getLoginSession() as UserModel;
    this.permission = user.group.groupPermission.find(res => res.pageID == Criterial.preExpenseID);
    if (this.permission && this.permission.isView) {
      this.loadPredata();
      this.initForm();
      this.onLoadData();

    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  initForm() {
    this.expenseDetailForm = new FormGroup(
      {
        Kh_name: new FormControl(),
        En_name: new FormControl(),
        Cost: new FormControl(),
        Type: new FormControl(this.serviceTypeList[0].value),
        coa: new FormControl(),
        coacode: new FormControl(),
        Description: new FormControl(),
      }
    )
  }

  selectChangeType($event) {
    let type = $event.target.value
    this.expenseDetailForm.get('Type').setValue(type);
  }

  onClick_AddPreService() {
    let pre = this.expenseDetailForm.value;
    let status = this.expServiceValidation(pre);

    if (status) {
      pre.ID = this.preExpense.ID
      pre.Kh_name = this.expenseDetailForm.value.Kh_name
      pre.En_name = this.expenseDetailForm.value.En_name
      pre.Type = this.expenseDetailForm.value.Type
      pre.Cost = this.expenseDetailForm.value.Cost
      pre.coa = this.expenseDetailForm.value.coa
      if (this.isEdit != '1') {
        pre.Coa_code = this.expenseDetailForm.value.coa.Coa_code
        pre.coaID = this.expenseDetailForm.value.coa.ID
      } else {
        pre.Coa_code = this.preExpense.Coa_code
        pre.coaID = this.preExpense.coa.ID
      }
      pre.Coa_code = this.expenseDetailForm.value.coa.Coa_code
      pre.coaID = this.expenseDetailForm.value.coa.ID
      pre.Description = this.expenseDetailForm.value.Description
      pre.editing = false

      let isExistingData = this.dataSource.filter(fd => (
        fd.Kh_name == pre.Kh_name &&
        fd.En_name == pre.En_name))

      if (isExistingData.length == 0) {
        this.dataSource.push(pre)
        this.matSnackbar.open("Success", "success", {
          duration: 3000,
        });
        this.initForm();

      } else {
        this.matSnackbar.open("Service name is Existing", "invalid", {
          duration: 3000,
        });
      }
    }
  }

  expServiceValidation(pre) {
    let status = true;
    if (this.isEdit == "1") {
      status = false;
      this.matSnackbar.open("We can't add item during edit, Just edit!", "invalid", {
        duration: 4000,
      });

    } else if (pre.Kh_name == null || pre.En_name == null) {
      status = false;
      this.matSnackbar.open("Service name can't be null", "invalid", {
        duration: 4000,
      });

    } else if (pre.Cost < 0 || pre.Cost == null) {
      status = false;
      this.matSnackbar.open("Cost can't be null or lower than 0", "invalid", {
        duration: 4000,
      });

    } else if (pre.coa == null) {
      status = false;
      this.matSnackbar.open("Coa code can't be null", "invalid", {
        duration: 4000,
      });
    }

    return status;
  }

  rowSelected = new Pre_expenseModel()
  onEditEven(row: Pre_expenseModel) {
    if (this.rowSelected == undefined) {
      this.rowSelected = row
    }

    if (this.rowSelected != row) {
      this.rowSelected.editing = false
      row.editing = true
      this.rowSelected = row
    }
    else {
      this.rowSelected.editing = true
    }
  }

  onEnter(row: Pre_expenseModel) {
    if (this.rowSelected == undefined) {
      this.rowSelected = row
    }

    if (this.rowSelected == row) {
      this.rowSelected.editing = true
      row.editing = false

      if (this.rowSelected.editing) {
        row.coaID = this.expenseDetailForm.value.coa.ID
      } else {
        row.coaID = this.preExpense.coa.ID
      }

      this.rowSelected = row
    }
    else {
      this.rowSelected.editing = false
    }

  }

  onCellClick(row: Pre_expenseModel) {
    this.dataSource.filter(el => {
      if (el != row) {
        el.editing = false;
      }
    })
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
        if (this.dataSource.length > 0) {
          let existingData = '';
          for (let pre of this.dataSource) {
            let serviceOps = new Pre_expenseModel();
            serviceOps.ID = pre.ID;
            serviceOps.coaID = pre.coaID;
            serviceOps.Kh_name = pre.Kh_name;
            serviceOps.En_name = pre.En_name;
            serviceOps.Cost = pre.Cost;
            serviceOps.Type = pre.Type;
            serviceOps.Description = pre.Description;
            this.isSaving = true;
            let isExistingData = this.serviceOperationList.filter(service => (service.Kh_name == serviceOps.Kh_name) && (service.Eh_name == serviceOps.En_name));
            if (isExistingData.length == 0 || (isExistingData.length == 1 && this.isEdit == '1')) {
              this.operationService.saveServiceOperation(serviceOps).subscribe(res => {
                this.isSaving = false;
                if (res.status == StatusCode.success) {
                  let indexArray = this.dataSource.indexOf(pre)
                  if (this.dataSource[indexArray].ID == undefined) {
                    this.dataSource.splice(indexArray, 1)
                  }
                  this.matSnackbar.open(res.status, res.status, {
                    duration: 3000,
                  });
                  this.router.navigate(["/pre-expense-data"]);
                }
                else {
                  this.matSnackbar.open(res.body[0].toString(), res.status, { duration: 4000 });
                }
              })

            } else {
              existingData += pre.Kh_name + "-" + pre.En_name + " ";
            }
          }

          if (existingData != '') {
            this.matSnackbar.open("Existing data : " + existingData, "Invalid", {
              duration: 4000,
            });
            existingData = '';
          }

        } else {
          this.matSnackbar.open("Can't save without data", "Invalid", {
            duration: 2000,
          });
        }
      }
    })
  }

  onLoadData() {
    const id = this.activateRoute.snapshot.paramMap.get('id');
    if (id) {
      this.isEdit = "1";
      this.isSaving = true;
      if (this.permission.isUpdate == false) this.isModify = false;
      this.operationService.getServiceOperationByID(id).subscribe(res => {
        this.isSaving = false;
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.preExpense = res.body[0] as Pre_expenseModel;
          this.dataSource = res.body;
          this.ID = res.body[0].ID;
        }
      });
    }
  }

  loadPredata() {
    this.operationService.getAllListserviceOperations().subscribe(res => {
      this.serviceOperationList = res.body;
    })

    this.coaService.getAllCoas().subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.AccoundCodeLIst = res.body
        if (this.isSelectEdit == "1") {
          this.filteredCoa = this.expenseDetailForm.get("coacode").valueChanges.pipe(
            startWith(''),
            map(value => typeof value === 'string' ? value : value ? value.name : ""),
            map(name => name ? this.onfilteredCoa(name) : this.AccoundCodeLIst.slice())
          )

        } else {
          this.filteredCoa = this.expenseDetailForm.get("coa").valueChanges.pipe(
            startWith(''),
            map(value => typeof value === 'string' ? value : value ? value.name : ""),
            map(name => name ? this.onfilteredCoa(name) : this.AccoundCodeLIst.slice())
          )
        }
      }
    })

  }

  onfilteredCoa(val: string): CoaModel[] { return this.AccoundCodeLIst.filter(acc => acc.Coa_code.toLowerCase().includes(val.toLowerCase())) }

  displayFnCoa(coa: CoaModel) { return coa ? coa.Coa_code : undefined; }

  onSelectionAccCodeChanged(event) {
    if (event.option.value) {
      this.preExpense.coa = event.option.value
      this.preExpense.Coa_code = event.option.value.Coa_code
      this.loadPredata();
    }
  }

  onCheckCoa() {
    this.isSelectEdit = '0'
    this.loadPredata()
  }

  onCheckCoaCode() {
    this.isSelectEdit = '1'
    this.loadPredata()
  }

  checkboxExpense(check?, row?) {

    let isExistingData = []
    let nameExisting = []
    if (row.ID != undefined) {
      isExistingData = this.removeServiceList.filter(ex => ex.ID == row.ID)
    } else {
      nameExisting = this.removeServiceList.filter(name => (name.Kh_name == row.Kh_name) || (name.En_name == row.En_name))
    }


    if (check && (isExistingData.length == 0 && nameExisting.length == 0)) {
      this.removeServiceList.push(row)

    } else if (!check) {
      let indexArray = this.removeServiceList.indexOf(row)
      this.removeServiceList.splice(indexArray, 1);
    }

    if (this.removeServiceList.length == 0) {
      this.checked = false
    }
    // console.log(this.removeServiceList);

  }

  checkAllboxExpense(checkbox) {
    if (!this.checked) {
      this.checked = checkbox
      for (let row of this.dataSource) {
        this.checkboxExpense(checkbox, row)
      }
    } else {
      this.checked = checkbox;
      for (let row of this.dataSource) {
        this.checkboxExpense(checkbox, row)
      }
    }
  }

  onClick_deleteService(element: Pre_expenseModel) {
    let indexArray = this.dataSource.indexOf(element)
    if (this.dataSource[indexArray].ID == undefined) {
      this.dataSource.splice(indexArray, 1)
      this.matSnackbar.open("Deleted", "success", {
        duration: 4000,
      });
    }
    else {
      this.dataSource[indexArray].isActive = 0;
      this.dataSource = this.dataSource.filter(res => res.isActive == 1);
      this.matSnackbar.open("Deleted", "success", {
        duration: 4000,
      });
    }
  }

  onClick_remove() {
    let askForConfirmationDialogComponent = AskForConfirmationDialogComponent
    const dialogRef = this.dialog.open(askForConfirmationDialogComponent, {
      width: '270px',
      data: { message: "Are you sure to remove this Service ?", title: "Remove" }
    });
    dialogRef.afterClosed().subscribe(result => {
      if (result == 1) {
        for (let service of this.removeServiceList) {
          let indexArray = this.dataSource.indexOf(service)
          if (this.dataSource[indexArray].ID == undefined) {
            this.dataSource.splice(indexArray, 1)
            this.matSnackbar.open("Deleted", "success", {
              duration: 4000,
            });

          } else {
            this.operationService.removeServiceOperation(service.ID).subscribe(res => {
              if (res.status == StatusCode.success) {
                this.dataSource.splice(this.dataSource.indexOf(service), 1)
                this.matSnackbar.open(res.body[0].toString(), res.status, {
                  duration: 2000,
                });
                this.router.navigate(["/pre-expense-data"])
              }
              else {
                this.matSnackbar.open(res.body[0].toString(), res.status, {
                  duration: 2000,
                });
              }
            })
          }
        }

        // =====Clear checkbox list====
        this.removeServiceList = []
        this.checked = false
      }
    });
  }

  // ===============Import Expense List Excel=======================
  onFileChange(event) {
    this.file = event
  }

  // On Click Import 
  async onClick_Import() {
    let dataCSV = await this.helper.CSVFileReader(this.file) as Array<any>;

    if (dataCSV.length > 0) {
      this.importStatus = true
      let count = 0;
      this.impSuccess = 0;
      this.impFail = 0;
      this.dataFailedRpt = []

      dataCSV.forEach(pre => {
        let ex = new Pre_expenseModel()
        ex.Kh_name = pre.KH_NAME
        ex.En_name = pre.EN_NAME
        ex.Type = pre.TYPE
        ex.Cost = pre.COST
        ex.Description = pre.DESCRIPTION

        this.coaService.getCoaByAccountCode(pre.ACCOUNT_CODE).subscribe(res => {
          if (res.status == StatusCode.success) {
            if (res.body[0] != null) {
              ex.coaID = res.body[0].ID
              ex.coa = res.body[0]

              let status = this.onValidateImport(ex);
              if (status) {
                this.impSuccess += 1;
                this.dataSource.push(ex)
              }
            } else {
              this.impFail += 1;
              pre["ERROR"] = "Incorrect Coa Code"
              this.dataFailedRpt.push(pre)
            }
            count += 1;

            if ((count - this.impSuccess) == 0) {
              this.importStatus = false
            }

          }
        })
      })
    }
  }

  onValidateImport(ex: Pre_expenseModel) {
    let status = true;
    let isExistingData = this.dataSource.filter(fd => (
      fd.Kh_name == ex.Kh_name ||
      fd.En_name == ex.En_name))

    if (isExistingData.length > 0) {
      status = false;
      this.matSnackbar.open("Service name is Existing", "invalid", {
        duration: 3000,
      });
    }

    if (ex.coaID == undefined) {
      status = false;
      this.matSnackbar.open("Incorrect coa code", "invalid", {
        duration: 3000,
      });
    }

    return status;
  }

  // Export Fail Import
  exportEvent() {
    this.helper.export("Import failed report", this.dataFailedRpt)
  }
}
