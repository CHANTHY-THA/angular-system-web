import { Component, HostListener, OnInit } from '@angular/core';
import { FormControl, FormGroup } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, Router } from '@angular/router';
import { startWith, map } from 'rxjs/operators';
import { Observable } from 'rxjs';
import { CoaModel } from 'src/app/model/coa.model';
import { Permission } from 'src/app/model/permission.model';
import { BillingRateModel } from 'src/app/model/rate_list.model';
import { UserModel } from 'src/app/model/user.model';
import { CoaService } from 'src/app/services/coa/cos.service';
import { Criterial } from 'src/app/services/predata/criterial';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';
import { SessionManagement } from 'src/app/utilities/session_management';
import { ServiceBilling } from 'src/app/services/service_billing/service_billing.service';
import { PreData } from 'src/app/model/pre.data';
import { PredataService } from 'src/app/services/predata/predata.service';

@Component({
  selector: 'app-rate-register',
  templateUrl: './rate-register.component.html',
  styleUrls: ['./rate-register.component.scss']
})
export class BillingRateRegisterComponent implements OnInit {
  dataSource: BillingRateModel[] = [];
  filteredCoa: Observable<CoaModel[]>;
  AccountCodeLIst: CoaModel[];
  billingRate = new BillingRateModel();
  billingServiceDetailForm: FormGroup;
  serviceModeList: PreData[] = [];
  serviceTypeList: PreData[] = [];

  isEdit = "0";
  coaID = null;
  isModify = true;
  isSaving = false;
  isSelectEdit = '0';
  session: SessionManagement = new SessionManagement();
  permission: Permission;

  constructor(
    public router: Router,
    private matSnackbar: MatSnackBar,
    private activateRoute: ActivatedRoute,
    private datePip: DateFormatPipe,
    private coaService: CoaService,
    private rateService: ServiceBilling,
    private predataService: PredataService,
  ) { }

  ngOnInit(): void {
    let user = this.session.getLoginSession() as UserModel;
    this.permission = user.group.groupPermission.filter(res => res.pageID == Criterial.rateSummaryID)[0];
    if (this.permission && this.permission.isView == true) {
      this.initForm();
      this.loadPreData();
      this.onLoadCoa();
      this.onLoadData();
    }
    else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  initForm() {
    this.billingServiceDetailForm = new FormGroup(
      {
        Kh_name: new FormControl(),
        En_name: new FormControl(),
        Cost: new FormControl(),
        coa: new FormControl(),
        coaEdit: new FormControl(),
        Description: new FormControl(),
        serviceMode: new FormControl(),
        serviceType: new FormControl(),
        main_service: new FormControl(),
      }
    )
  }

  onCheckCoa() {
    this.isSelectEdit = '0'
  }

  onCheckCoaCode() {
    this.isSelectEdit = '1'
  }

  // Add service item
  onClick_AddService() {
    let service = this.billingServiceDetailForm.value;
    service.serviceMode = this.serviceModeList.filter(mode => mode.ID == service.serviceMode)[0];
    service.serviceType = this.serviceTypeList.filter(mode => mode.ID == service.serviceType)[0];
    service.serviceModeID = service.serviceMode.ID;
    service.serviceTypeID = service.serviceType.ID;

    let status = this.onValidationService(service);
    if (status) {
      this.dataSource.unshift(service);
      this.matSnackbar.open("Success", "success", {
        duration: 3000,
      });
      this.initForm();
      this.loadPreData();
    }
  }

  // Validation service item
  onValidationService(service) {
    let status = true;
    let isExistingData = this.dataSource.filter(fd => (fd.Kh_name == service.Kh_name || fd.En_name == service.En_name) && fd.coa.ID == service.coa.ID);

    if (isExistingData.length > 0) {
      status = false;
      this.matSnackbar.open("Service is Existing", "invalid", {
        duration: 3000,
      });

    } else if (this.isEdit == "1") {
      status = false;
      // this.matSnackbar.open("We can't add item during edit, Just edit!", "invalid", {
      //   duration: 4000,
      // });

    } else if (service.Kh_name == null || service.En_name == null) {
      status = false;
      this.matSnackbar.open("Service name can't be null", "invalid", {
        duration: 4000,
      });

    } else if (service.Cost < 0 || service.Cost == null) {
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

  rowSelected = new BillingRateModel();
  onEditEven(row: BillingRateModel) {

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

  onEnter(row: BillingRateModel) {
    if (this.rowSelected == undefined) {
      this.rowSelected = row
    }

    if (this.rowSelected == row) {
      this.rowSelected.editing = true
      row.editing = false

      if (this.rowSelected.editing) {
        row.coaID = this.billingServiceDetailForm.value.coa.ID
      } else {
        row.coaID = this.billingRate.coa.ID
      }

      this.rowSelected = row
    }
    else {
      this.rowSelected.editing = false
    }

  }

  onCellClick(row: BillingRateModel) {
    if (this.rowSelected != undefined) {

    }
    this.dataSource.filter(el => {
      if (el.Kh_name != row.Kh_name) {
        el.editing = false
      }
    })
  }

  // Save Service Item
  onClick_save() {
    let user = this.session.getLoginSession() as UserModel;
    let newDate = this.datePip.formatdate(new Date(), 'yyyy-MM-dd hh:mm aa');
    for (let service of this.dataSource) {
      let billingService = new BillingRateModel();
      billingService.ID = service.ID;
      billingService.coaID = service.coa.ID;
      billingService.serviceModeID = service.serviceModeID;
      billingService.serviceTypeID = service.serviceTypeID;
      billingService.Kh_name = service.Kh_name;
      billingService.En_name = service.En_name.toUpperCase();
      billingService.Cost = service.Cost;
      billingService.main_service = service.main_service;
      billingService.Description = service.Description;
      billingService.modify_date = newDate;
      billingService.modify_by = user.lastName.toUpperCase() + " " + user.firstName[0].toUpperCase() + user.firstName.substr(1).toLowerCase();

      // console.log(billingService);

      this.isSaving = true;
      this.rateService.saveBillingRate(billingService).subscribe(res => {
        if (res.status == StatusCode.success) {
          this.matSnackbar.open(res.status, res.status, {
            duration: 3000,
          });
          this.isSaving = false;
          this.router.navigate(["/service-summary"])
        }
        else {
          this.isSaving = false;
          this.matSnackbar.open(res.body[0].toString(), res.status, { duration: 4000 });
        }
      })

    }
  }

  // update service item
  onClick_Update() {
    let user = this.session.getLoginSession() as UserModel;
    let newDate = this.datePip.formatdate(new Date(), 'yyyy-MM-dd hh:mm aa');
    this.billingRate.coaID = this.billingRate.coa.ID;
    this.billingRate.modify_date = newDate;
    this.billingRate.modify_by = user.lastName.toUpperCase() + " " + user.firstName[0].toUpperCase() + user.firstName.substring(1).toLowerCase();

    this.isSaving = true;
    this.rateService.saveBillingRate(this.billingRate).subscribe(res => {
      if (res.status == StatusCode.success) {
        this.matSnackbar.open(res.status, res.status, {
          duration: 3000,
        });
        this.isSaving = false;
        this.router.navigate(["/service-summary"]);
      } else {
        this.isSaving = false;
        this.matSnackbar.open(res.body[0].toString(), res.status, { duration: 4000 });
      }
    })
  }

  // load data for update service
  onLoadData() {
    const id = this.activateRoute.snapshot.paramMap.get('id');
    if (id) {
      this.isEdit = "1"
      if (this.permission.isUpdate == false) this.isModify = false;
      this.isSaving = true;
      this.rateService.getRateByID(id).subscribe(res => {
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.isSaving = false;
          this.billingRate = res.body[0] as BillingRateModel;
          // this.dataSource = res.body;
        }
      });
    }
  }

  // on load pre data
  loadPreData() {
    // service mode
    this.predataService.getPreDefinedsByCriterial(Criterial.bill_service_mode).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.serviceModeList = res.body;
        if (this.isEdit == "0") {
          this.billingServiceDetailForm.get('serviceMode').setValue(this.serviceModeList[0].ID);
        }
      }
    })

    // service type
    this.predataService.getPreDefinedsByCriterial(Criterial.bill_service_type).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.serviceTypeList = res.body;
        if (this.isEdit == "0") {
          this.billingServiceDetailForm.get('serviceType').setValue(this.serviceTypeList[0].ID);
        }
      }
    })
  }

  // load COA
  onLoadCoa() {
    this.coaService.getAllCoas().subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.AccountCodeLIst = res.body
        if (this.isSelectEdit == "1") {
          this.filteredCoa = this.billingServiceDetailForm.get("coaEdit").valueChanges.pipe(
            startWith(''),
            map(value => typeof value === 'string' ? value : value ? value.name : ""),
            map(name => name ? this.onfilteredCoa(name) : this.AccountCodeLIst.slice())
          )

        } else {
          this.filteredCoa = this.billingServiceDetailForm.get("coa").valueChanges.pipe(
            startWith(''),
            map(value => typeof value === 'string' ? value : value ? value.name : ""),
            map(name => name ? this.onfilteredCoa(name) : this.AccountCodeLIst.slice())
          )
        }
      }
    })
  }

  onfilteredCoa(val: string): CoaModel[] { return this.AccountCodeLIst.filter(acc => acc.Coa_code.toLowerCase().includes(val.toLowerCase())) }

  displayFnCoa(coa: CoaModel) { return coa ? coa.Coa_code : undefined; }

  onSelectionAccCodeChanged(event: any) {
    if (event.option.value) {
      this.billingRate.coa = event.option.value;
      this.onLoadCoa();
    }
  }

  onSelectionEditAccCode(event: any, row: BillingRateModel) {
    if (event.option.value) {
      let coa = event.option.value as CoaModel;
      row.coaID = coa.ID;
      row.coa = coa;
    }
  }

  onClick_deleteRate(service: BillingRateModel) {
    let indexArray = this.dataSource.indexOf(service)
    if (this.dataSource[indexArray].ID == undefined) {
      this.dataSource.splice(indexArray, 1)
      this.matSnackbar.open("Deleted", "success", {
        duration: 4000,
      });

    } else {
      this.dataSource[indexArray].isActive = 0
      this.dataSource = this.dataSource.filter(res => res.isActive == 1)
      this.matSnackbar.open("Deleted", "success", {
        duration: 4000,
      });
    }
  }

  @HostListener('document:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent): void {
    // Check if Ctrl + P is pressed
    if (event.ctrlKey && (event.key === 'p' || event.key === 'P' || event.key === 'ផ' || event.key === 'ភ')) {
      event.preventDefault(); // Prevent the default browser behavior for Ctrl + P (printing)

    } else if (event.key === "Escape") {
      this.router.navigate(["./service-summary"]);
    }
  }
}
