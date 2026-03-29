import { Component, OnInit } from '@angular/core';
import { UntypedFormBuilder, UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, Router } from '@angular/router';
import { element } from 'protractor';
import { Observable } from 'rxjs';
import { startWith, map } from 'rxjs/operators';
import { AskForConfirmationDialogComponent } from 'src/app/cksn/ask-for-confirmation-dialog/ask-for-confirmation-dialog.component';
import { CarrierModel } from 'src/app/model/carrier.model';
import { CustomerModel } from 'src/app/model/customer.model';
import { Permission } from 'src/app/model/permission.model';
import { PreData } from 'src/app/model/pre.data';
import { ThcPreDataDepositSizeModule } from 'src/app/model/thcdeposit_size.model';
import { ThcPreDataModule } from 'src/app/model/thcpredata.model';
import { ThcCarrConsigneeModel } from 'src/app/model/thcpredataconsignee.model';
import { UserModel } from 'src/app/model/user.model';
import { CarrierService } from 'src/app/services/carrier/carrier.service';
import { CustomerService } from 'src/app/services/customer/customer.service';
import { Criterial } from 'src/app/services/predata/criterial';
import { PredataService } from 'src/app/services/predata/predata.service';
import { ThcPredataService } from 'src/app/services/thcrequest_expense/thcpredata.service';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { SessionManagement } from 'src/app/utilities/session_management';

@Component({
  selector: 'app-thc-predata-form',
  templateUrl: './thc-predata-form.component.html',
  styleUrls: ['./thc-predata-form.component.css']
})
export class ThcPredataFormComponent implements OnInit {

  isSaving = false;
  choseConsignee = true
  choseconSize = true
  isEdit = "0";
  thcPredataDetailForm: UntypedFormGroup
  thcPreData = new ThcPreDataModule()
  filterCarrierThc: Observable<CarrierModel[]>;
  filterConsignee: Observable<CustomerModel[]>;
  filterContainerSize: Observable<PreData[]>;
  carrierThcList: CarrierModel[]
  consigneeList: CustomerModel[]
  containerSizeList: PreData[]

  session: SessionManagement = new SessionManagement()
  permission: Permission

  constructor(
    private customerService: CustomerService,
    private carrierService: CarrierService,
    private predataService: PredataService,
    private thcpredataService: ThcPredataService,
    public router: Router,
    private dialog: MatDialog,
    private matSnackbar: MatSnackBar,
    private formBuilder: UntypedFormBuilder,
    private _dateFormatPipe: DateFormatPipe,
    private activateRoute: ActivatedRoute
  ) { }

  ngOnInit(): void {
    let user = this.session.getLoginSession() as UserModel
    this.permission = user.group.groupPermission.filter(res => res.pageID == Criterial.thcPredata)[0]
    this.thcPreData.operationID = user.ID

    if (this.permission && this.permission.isView == true) {
      this.onLoadConsignee();
      this.initForm();
      this.onLoadData();
    }
  }

  initForm() {
    this.thcPredataDetailForm = this.formBuilder.group(
      {
        carrier: new UntypedFormControl(),
        consignee: new UntypedFormControl(),
        editconsignee: new UntypedFormControl(),
        containerSize: new UntypedFormControl(),
        editcontainerSize: new UntypedFormControl(),
        amount: new UntypedFormControl(),
      }
    )
  }

  onSelectionCarrierChanged(event) {
    if (event.option.value) {
      this.thcPreData.carrier = event.option.value
    }
  }

  // ====================== Consignee ====================
  onClick_AddConsignee() {
    let conee = this.thcPredataDetailForm.value
    if (conee.consignee) {
      let con = new ThcCarrConsigneeModel()
      con.consigneeID = conee.consignee.ID
      con.isActive = 1
      con.consignee = conee.consignee

      let status = this.onValidateAddConsignee(con)

      if (status) {
        this.thcPreData.thcPredataConsignee.push(con)
        this.thcPredataDetailForm.get("consignee").setValue(null)
      }

    } else {
      this.matSnackbar.open("Please select description", "Invalid", {
        duration: 4000,
      });
    }
  }

  onValidateAddConsignee(con : ThcCarrConsigneeModel) {
    let status = true;
    let isExist = this.thcPreData.thcPredataConsignee.filter(conee => conee.consigneeID == con.consigneeID)
    let isAll = this.thcPreData.thcPredataConsignee.filter(conee => conee.consigneeID == Criterial.allValue)

    if (isExist.length > 0) {
      status = false;
      this.matSnackbar.open("Data is existing!", "Invalid", {
        duration: 4000,
      });
    }

    if (isAll.length > 0) {
      status = false;
      this.matSnackbar.open("Can't add with all consignee", "Invalid", {
        duration: 4000,
      });
    }

    if (con.consigneeID == Criterial.allValue && this.thcPreData.thcPredataConsignee.length > 0) {
      status = false;
      this.matSnackbar.open("Can't add all consignee with other consignee", "Invalid", {
        duration: 4000,
      });
    }

    return status;
  }

  rowConsigneeSelectect = new ThcCarrConsigneeModel()
  onEditConsigneeEven(row: ThcCarrConsigneeModel) {
    let status = this.onValidationConsignee(this.rowConsigneeSelectect);

    if (status) {
      if (this.rowConsigneeSelectect == undefined) {
        this.rowConsigneeSelectect = row
      }

      this.choseConsignee = false;
      this.onLoadConsignee();
      if (this.rowConsigneeSelectect != row) {
        this.rowConsigneeSelectect.editing = false
        row.editing = true
        this.rowConsigneeSelectect = row
      }
      else {
        this.rowConsigneeSelectect.editing = true
      }
    }
  }

  onClickConsignee(row: ThcCarrConsigneeModel) {
    let status = this.onValidationConsignee(this.rowConsigneeSelectect);

    if (status) {
      if (this.rowConsigneeSelectect == undefined) {
        this.rowConsigneeSelectect = row
      }

      if (this.rowConsigneeSelectect != undefined) {
        if (this.rowConsigneeSelectect != row) {
          this.choseConsignee = true;
          this.onLoadConsignee();
          this.thcPreData.thcPredataConsignee.filter(el => {
            el.editing = false
            this.rowConsigneeSelectect = row
          })
        }
      }
    }
  }

  onConsigneeEnter(row: ThcCarrConsigneeModel) {
    let status = this.onValidationConsignee(this.rowConsigneeSelectect);

    if (status) {
      this.choseConsignee = true;
      this.onLoadConsignee();
      if (this.rowConsigneeSelectect == undefined) {
        this.rowConsigneeSelectect = row
      }
      if (this.rowConsigneeSelectect == row) {
        this.rowConsigneeSelectect.editing = true
        row.editing = false
        this.rowConsigneeSelectect = row
      }
      else {
        this.rowConsigneeSelectect.editing = false
      }
    }
  }

  onClick_deleteConsignee(element: ThcCarrConsigneeModel) {
    let indexArray = this.thcPreData.thcPredataConsignee.indexOf(element)
    if (this.thcPreData.thcPredataConsignee[indexArray].ID == undefined) {
      this.thcPreData.thcPredataConsignee.splice(indexArray, 1)
      this.matSnackbar.open("Deleted", "success", {
        duration: 3000,
      });
    }
    else {
      this.thcPreData.thcPredataConsignee[indexArray].isActive = 0
      this.thcPreData.thcPredataConsignee = this.thcPreData.thcPredataConsignee.filter(res => res.isActive == 1)
      this.matSnackbar.open("Deleted", "success", {
        duration: 3000,
      });
    }
  }

  onSelectionConsigneeChanged(event, row) {
    if (event.option.value) {
      row.consignee = event.option.value
      row.consigneeID = event.option.value.ID
    }
  }

  onValidationConsignee(row: ThcCarrConsigneeModel) {
    let status = true;
    let isExist = this.thcPreData.thcPredataConsignee.filter(con => (con.consigneeID == row.consigneeID) && row.consigneeID != null)
    let consignee = this.thcPredataDetailForm.value.editconsignee;

    if (isExist.length > 1) {
      status = false;
      this.matSnackbar.open("Data is existing!", "Invalid", {
        duration: 4000,
      });
    }

    if (consignee == "") {
      status = false;
      this.matSnackbar.open("Please select consignee!", "Invalid", {
        duration: 4000,
      });
    }

    if (row.consigneeID == Criterial.allValue && this.thcPreData.thcPredataConsignee.length > 1) {
      status = false
      this.matSnackbar.open("Can't add all consignee with other consignee", "Invalid", {
        duration: 4000,
      });
    }

    return status;
  }


  // =========================== Container Size ====================
  onClick_AddContainerSize() {
    let conSize = this.thcPredataDetailForm.value

    if (conSize.containerSize) {
      conSize.containerSize.forEach(size => {
        let con = new ThcPreDataDepositSizeModule()
        con.conSizeID = size.ID
        con.isActive = 1
        con.amount = conSize.amount
        con.containerSize = size

        let status = this.onValidateAddContainerSize(con)

        if (status) {
          this.thcPreData.thcPredataDepositSize.push(con)
          this.thcPredataDetailForm.get("containerSize").setValue(null)
          this.thcPredataDetailForm.get("amount").setValue(null)
        }
      })

    } else {
      this.matSnackbar.open("Please select container size", "Invalid", {
        duration: 4000,
      });
    }
  }

  onValidateAddContainerSize(container: ThcPreDataDepositSizeModule) {
    let status = true;
    let isExist = this.thcPreData.thcPredataDepositSize.filter(c => c.conSizeID == container.conSizeID)
    let isAll = this.thcPreData.thcPredataDepositSize.filter(c => c.conSizeID == Criterial.allValue)

    if (isExist.length > 0) {
      status = false
      this.matSnackbar.open("Data is existing!", "Invalid", {
        duration: 4000,
      });
    }

    if (container.amount <= 0) {
      status = false
      this.matSnackbar.open("Amount Can't be zero", "Invalid", {
        duration: 4000,
      });
    }

    if (isAll.length > 0) {
      status = false
      this.matSnackbar.open("Can't add size with all size", "Invalid", {
        duration: 4000,
      });
    }

    if (container.conSizeID == Criterial.allValue && this.thcPreData.thcPredataDepositSize.length > 0) {
      status = false
      this.matSnackbar.open("Can't add all size with other size", "Invalid", {
        duration: 4000,
      });
    }

    return status;
  }


  rowContainerSizeSelectect = new ThcPreDataDepositSizeModule()
  onEditContainerSizeEven(row: ThcPreDataDepositSizeModule) {

    if (this.rowContainerSizeSelectect == undefined) {
      this.rowContainerSizeSelectect = row
    }

    let status = this.onValidationContainerSize(this.rowContainerSizeSelectect);
    if (status) {
      this.choseconSize = false;
      this.onLoadConsignee();
      if (this.rowContainerSizeSelectect != row) {
        this.rowContainerSizeSelectect.editing = false
        row.editing = true
        this.rowContainerSizeSelectect = row
      }
      else {
        this.rowContainerSizeSelectect.editing = true
      }
    }
  }

  onConSizeClick(row: ThcPreDataDepositSizeModule) {
    let status = this.onValidationContainerSize(this.rowContainerSizeSelectect);

    if (status) {
      if (this.rowContainerSizeSelectect == undefined) {
        this.rowContainerSizeSelectect = row
      }

      if (this.rowContainerSizeSelectect != undefined) {
        if (this.rowContainerSizeSelectect != row) {
          this.choseconSize = true;
          this.onLoadConsignee();
          this.thcPreData.thcPredataDepositSize.filter(el => {
            el.editing = false
            this.rowContainerSizeSelectect = row
          })
        }
      }
    }
  }

  onConSizeEnter(row: ThcPreDataDepositSizeModule) {
    let status = this.onValidationContainerSize(this.rowContainerSizeSelectect);

    if (status) {
      this.choseconSize = true;
      this.onLoadConsignee();
      if (this.rowContainerSizeSelectect == undefined) {
        this.rowContainerSizeSelectect = row
      }
      if (this.rowContainerSizeSelectect == row) {
        this.rowContainerSizeSelectect.editing = true
        row.editing = false
        if (row.amount == 0) {
          row.amount = 0
        }
        this.rowContainerSizeSelectect = row
      }
      else {
        this.rowContainerSizeSelectect.editing = false
      }
    }

  }

  onValidationContainerSize(row: ThcPreDataDepositSizeModule) {
    let status = true;
    let isExist = this.thcPreData.thcPredataDepositSize.filter(con => (con.conSizeID == row.conSizeID) && row.conSizeID != null)
    let containerSize = this.thcPredataDetailForm.value.editcontainerSize;

    if (isExist.length > 1) {
      status = false;
      this.matSnackbar.open("Data is existing!", "Invalid", {
        duration: 4000,
      });
    }

    if (containerSize == "") {
      status = false;
      this.matSnackbar.open("Please select container size!", "Invalid", {
        duration: 4000,
      });
    }

    if (row.conSizeID == Criterial.allValue && this.thcPreData.thcPredataDepositSize.length > 1) {
      status = false
      this.matSnackbar.open("Can't add all size with other size", "Invalid", {
        duration: 4000,
      });
    }

    return status;
  }

  onSelectionContainerSizeChanged(event, row) {
    if (event.option.value) {
      row.containerSize = event.option.value
      row.conSizeID = event.option.value.ID
    }
  }

  onClick_deleteContainerSize(element: ThcPreDataDepositSizeModule) {
    let indexArray = this.thcPreData.thcPredataDepositSize.indexOf(element)
    if (this.thcPreData.thcPredataDepositSize[indexArray].ID == undefined) {
      this.thcPreData.thcPredataDepositSize.splice(indexArray, 1)
      this.matSnackbar.open("Deleted", "success", {
        duration: 3000,
      });
    }
    else {
      this.thcPreData.thcPredataDepositSize[indexArray].isActive = 0
      this.thcPreData.thcPredataDepositSize = this.thcPreData.thcPredataDepositSize.filter(res => res.isActive == 1)
      this.matSnackbar.open("Deleted", "success", {
        duration: 3000,
      });
    }
  }

  // save thc predata 
  onClick_save() {
    let askForConfirmationDialogComponent = AskForConfirmationDialogComponent
    const dialogRef = this.dialog.open(askForConfirmationDialogComponent, {
      width: '300px',
      data: { message: "Are you sure to save this data ?", title: "Save" }
    });
    dialogRef.afterClosed().subscribe(result => {
      if (result == 1) {
        let user = this.session.getLoginSession() as UserModel
        let thcPredata = new ThcPreDataModule()
        let pre = this.thcPredataDetailForm.value;

        thcPredata.ID = this.thcPreData.ID
        thcPredata.operationID = this.thcPreData.operationID
        thcPredata.carrierID = pre.carrier ? pre.carrier.ID : null;
        thcPredata.carrierName = this.thcPreData.carrier ? this.thcPreData.carrier.name : "";
        thcPredata.thcPredataConsignee = this.thcPreData.thcPredataConsignee
        thcPredata.thcPredataDepositSize = this.thcPreData.thcPredataDepositSize
        thcPredata.isActive = 1
        thcPredata.lastmodify_by = user.lastName + " " + user.firstName
        thcPredata.modifyDate = this._dateFormatPipe.formatdate(new Date(), 'yyyy-MM-dd hh:mm aa');

        let status = this.onValidationThcPredata(thcPredata);
        if (status) {
          this.isSaving = true;
          this.thcpredataService.saveThcPredata(thcPredata).subscribe(res => {
            if (res.status == StatusCode.success) {
              this.isSaving = false;
              this.matSnackbar.open(res.status, res.status, {
                duration: 3000,
              });

              this.router.navigate(["/carrier-thc-predata"])
            }
          })
        }
      }
    })
  }

  onValidationThcPredata(thcPredata: ThcPreDataModule) {
    let status = true;

    if (thcPredata.carrierID == null) {
      status = false;
      this.matSnackbar.open("Carrier can't be null, please select!", "invalid", {
        duration: 3000,
      });
    }

    if (thcPredata.thcPredataConsignee.length < 1) {
      status = false;
      this.matSnackbar.open("Consignee can't be null", "invalid", {
        duration: 3000,
      });
    }

    if (thcPredata.thcPredataDepositSize.length < 1) {
      status = false;
      this.matSnackbar.open("Container size can't be null", "invalid", {
        duration: 3000,
      });
    }

    return status;
  }

  onLoadConsignee() {
    // get list carrier
    this.carrierService.getAllCarriers().subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.carrierThcList = res.body
        this.filterCarrierThc = this.thcPredataDetailForm.get('carrier').valueChanges.pipe(
          startWith(''),
          map(value => typeof value === 'string' ? value : value ? value.name : ''),
          map(name => name ? this.onfiltercarrierthc(name) : this.carrierThcList.slice())
        )
      }
    })

    // get list consignee
    this.customerService.getAllConsignee().subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.consigneeList = res.body
        let pre = new CustomerModel()
        pre.ID = Criterial.allValue
        pre.name = Criterial.all
        this.consigneeList.unshift(pre)

        if (this.choseConsignee) {
          this.filterConsignee = this.thcPredataDetailForm.get('consignee').valueChanges.pipe(
            startWith(''),
            map(value => typeof value === 'string' ? value : value ? value.name : ''),
            map(name => name ? this.onfilterconsigneethc(name) : this.consigneeList.slice())
          )
        } else {
          this.filterConsignee = this.thcPredataDetailForm.get('editconsignee').valueChanges.pipe(
            startWith(''),
            map(value => typeof value === 'string' ? value : value ? value.name : ''),
            map(name => name ? this.onfilterconsigneethc(name) : this.consigneeList.slice())
          )
        }
      }
    })

    // get list container Size
    this.predataService.getPreDefinedsByCriterial(Criterial.container_size).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.containerSizeList = res.body

        let pre = new PreData()
        pre.ID = Criterial.allValue
        pre.value = Criterial.all
        this.containerSizeList.unshift(pre)

        if (this.choseconSize) {
          this.filterContainerSize = this.thcPredataDetailForm.get('containerSize').valueChanges.pipe(
            startWith(''),
            map(value => typeof value === 'string' ? value : value ? value.name : ''),
            map(name => name ? this.onfiltercontainerSize(name) : this.containerSizeList.slice())
          )
        } else {
          this.filterContainerSize = this.thcPredataDetailForm.get('editcontainerSize').valueChanges.pipe(
            startWith(''),
            map(value => typeof value === 'string' ? value : value ? value.name : ''),
            map(name => name ? this.onfiltercontainerSize(name) : this.containerSizeList.slice())
          )
        }
      }
    });

  }

  // carrier
  onfiltercarrierthc(val: string): CarrierModel[] { return this.carrierThcList.filter(pre => (pre.name).toLowerCase().includes(val.toLowerCase())) }
  displayCarrierThc(pre: CarrierModel) { return pre ? pre.name : undefined; }

  // consignee
  onfilterconsigneethc(val: string): CustomerModel[] { return this.consigneeList.filter(con => (con.name).toLowerCase().includes(val.toLowerCase())) }
  displayConsignee(con: CustomerModel) { return con ? con.name : undefined; }

  // container size
  onfiltercontainerSize(val: string): PreData[] { return this.containerSizeList.filter(con => (con.value).toLowerCase().includes(val.toLowerCase())) }
  displayContainerSize(conSize: PreData) { return conSize ? conSize.value : undefined; }

  onLoadData() {
    this.activateRoute.queryParams.subscribe(param => {
      if (param["element"]) {
        let element = JSON.parse(param["element"])
        element.ID = parseInt(atob(element.ID))
        element.isEdit != undefined ? element.isEdit = atob(element.isEdit) : "";
        if (element && element.isEdit == "1") {
          this.isEdit = "1"
          this.isSaving = true;

          this.thcpredataService.getThcPredataByID(element.ID).subscribe(res => {

            if (res.status == StatusCode.success) {
              this.thcPreData = res.body[0] as ThcPreDataModule
              this.isSaving = false;
              this.thcPredataDetailForm.get('carrier').setValue(this.thcPreData.carrier)

              this.thcPreData.thcPredataConsignee.forEach(con => {
                if (con.consigneeID == Criterial.allValue) {
                  let consignee = new CustomerModel()
                  consignee.ID = Criterial.allValue
                  consignee.name = Criterial.all
                  con.consignee = consignee
                }
              })

              this.thcPreData.thcPredataDepositSize.forEach(size => {
                if (size.conSizeID == Criterial.allValue) {
                  let pre = new PreData()
                  pre.ID = Criterial.allValue
                  pre.value = Criterial.all
                  size.containerSize = pre
                }
              })
            }
          })
        }
      }
    })
  }

}
