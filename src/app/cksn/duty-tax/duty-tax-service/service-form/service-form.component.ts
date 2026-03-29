import { Component, OnInit } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import { Observable } from 'rxjs';
import { CoaModel } from 'src/app/model/coa.model';
import { DutyTaxItemModel } from 'src/app/model/duty_tax_item.model';
import { Permission } from 'src/app/model/permission.model';
import { UserModel } from 'src/app/model/user.model';
import { Criterial } from 'src/app/services/predata/criterial';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';
import { SessionManagement } from 'src/app/utilities/session_management';
import { startWith, map } from 'rxjs/operators';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { CoaService } from 'src/app/services/coa/cos.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { DutyTaxItemService } from 'src/app/services/duty_tax/duty_tax_item.service';
import { ActivatedRoute, Router } from '@angular/router';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';

@Component({
  selector: 'app-service-form',
  templateUrl: './service-form.component.html',
  styleUrls: ['./service-form.component.scss']
})
export class ServiceFormComponent implements OnInit {
  serviceItemList: DutyTaxItemModel[] = [];
  AccountCodeLIst: CoaModel[];
  filteredCoa: Observable<CoaModel[]>
  dutyTaxService = new DutyTaxItemModel();
  session: SessionManagement = new SessionManagement();
  permission: Permission;
  user: UserModel;
  dutyTaxServiceDetailForm: UntypedFormGroup;
  inviableLoading = true;
  isSelectEdit = false;
  isEdit = "0";

  reimburseList = [
    { "value": "LS" },
    { "value": "RE" },
    { "value": "DE" },
    { "value": "DEPOSIT" }
  ];

  constructor(
    private coaService: CoaService,
    private matSnackbar: MatSnackBar,
    private dutyTaxItemService: DutyTaxItemService,
    private router: Router,
    private route: ActivatedRoute,
    private datePip: DateFormatPipe
  ) { }

  ngOnInit(): void {
    this.user = this.session.getLoginSession() as UserModel;
    this.permission = this.user.group.groupPermission.filter(res => res.pageID == Criterial.dutyTaxService)[0];

    if (this.permission && this.permission.isView == true) {
      this.initForm();
      this.onLoadCoa();
      this.onLoadData();

    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  initForm() {
    this.dutyTaxServiceDetailForm = new UntypedFormGroup(
      {
        En_name: new UntypedFormControl(),
        type: new UntypedFormControl(),
        cost: new UntypedFormControl(),
        coa: new UntypedFormControl(),
        coaEdit: new UntypedFormControl(),
      }
    )
  }

  // add duty tax service
  onAddService() {
    let serviceItem = new DutyTaxItemModel();
    serviceItem.type = this.dutyTaxService.type;
    serviceItem.En_name = this.dutyTaxService.En_name;
    serviceItem.cost = this.dutyTaxService.cost;
    serviceItem.coaID = this.dutyTaxService.coa.ID;
    serviceItem.coa = this.dutyTaxService.coa;

    let status = this.onValidationService(serviceItem);
    if (status) {
      this.serviceItemList.push(serviceItem)
      this.matSnackbar.open("Success", "success", {
        duration: 3000,
      });
    }
  }

  onValidationService(service: DutyTaxItemModel) {
    let status = true;
    let isExist = this.serviceItemList.filter(fd => (fd.En_name == service.En_name && fd.type == service.type));

    if (isExist.length > 0) {
      status = false;
      this.matSnackbar.open("Service name is Existing", "invalid", {
        duration: 3000,
      });
    }

    if (this.isEdit == "1") {
      status = false;
      this.matSnackbar.open("We can't add item during edit, Just edit!", "invalid", {
        duration: 3000,
      });
    }

    if (service.En_name == null) {
      status = false;
      this.matSnackbar.open("Service name can't be null", "invalid", {
        duration: 3000,
      });
    }

    if (service.cost < 0 || service.cost == null) {
      status = false;
      this.matSnackbar.open("Cost can't be null or lower than 0", "invalid", {
        duration: 3000,
      });
    }

    if (service.coa == null) {
      status = false;
      this.matSnackbar.open("Coa code can't be null", "invalid", {
        duration: 3000,
      });
    }

    return status;
  }

  // save service
  onClick_save() {
    this.serviceItemList.forEach(service => {
      service.modify_by = this.user.lastName + " " + this.user.firstName;
      service.modify_date = this.datePip.formatdate(new Date(), "dd-MMM-yyyy");
      this.inviableLoading = false;
      this.dutyTaxItemService.saveDutyTaxService(service).subscribe(res => {
        this.inviableLoading = true;
        if (res.status == StatusCode.success) {
          this.matSnackbar.open(res.status, res.status, {
            duration: 3000,
          });
          this.router.navigate(["/duty-tax-service"]);
        }
        else {
          this.matSnackbar.open(res.body[0].toString(), res.status, { duration: 4000 });
        }
      })
    })
  }

  // update service item
  onClick_Update() {
    this.dutyTaxService.modify_by = this.user.lastName + " " + this.user.firstName;
    this.dutyTaxService.modify_date = this.datePip.formatdate(new Date(), "dd-MMM-yyyy");
    this.inviableLoading = false;
    this.dutyTaxItemService.saveDutyTaxService(this.dutyTaxService).subscribe(res => {
      this.inviableLoading = true;
      if (res.status == StatusCode.success) {
        this.matSnackbar.open(res.status, res.status, {
          duration: 3000,
        });
        this.router.navigate(["/duty-tax-service"]);
      }
      else {
        this.matSnackbar.open(res.body[0].toString(), res.status, { duration: 4000 });
      }
    })
  }

  // load COA
  onLoadCoa() {
    this.coaService.getAllCoas().subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.AccountCodeLIst = res.body;
        if (this.isSelectEdit) {
          this.filteredCoa = this.dutyTaxServiceDetailForm.get("coaEdit").valueChanges.pipe(
            startWith(''),
            map(value => typeof value === 'string' ? value : value ? value.name : ""),
            map(name => name ? this.onfilteredCoa(name) : this.AccountCodeLIst.slice())
          )

        } else {
          this.filteredCoa = this.dutyTaxServiceDetailForm.get("coa").valueChanges.pipe(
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
      let coa = event.option.value as CoaModel;
      this.dutyTaxService.coa = coa;
      this.dutyTaxService.coaID = coa.ID;
      this.onLoadCoa();
    }
  }

  rowSelected = new DutyTaxItemModel();
  onEditEven(row: DutyTaxItemModel) {
    if (this.rowSelected == undefined) {
      this.rowSelected = row;
    }
    this.isSelectEdit = true;

    if (this.rowSelected != row) {
      this.rowSelected.editing = false;
      row.editing = true;
      this.rowSelected = row;
    }
    else {
      this.rowSelected.editing = true;
    }
  }

  onEnter(row: DutyTaxItemModel) {
    if (this.rowSelected == undefined) {
      this.rowSelected = row;
    }
    this.isSelectEdit = false;

    if (this.rowSelected == row) {
      this.rowSelected.editing = true;
      row.editing = false;

      if (this.rowSelected.editing) {
        row.coaID = this.dutyTaxService.coaID;
      }
      this.rowSelected = row;
    }
    else {
      this.rowSelected.editing = false;
    }
  }

  onCellClick(row: DutyTaxItemModel) {
    this.serviceItemList.filter(el => {
      if (el.En_name != row.En_name) {
        el.editing = false
      }
    })
  }

  onLoadData() {
    this.route.paramMap.subscribe(params => {
      let id = parseInt(params.get('id'));
      if (id) {
        this.inviableLoading = false;
        this.dutyTaxItemService.getDutyTaxServiceByID(id).subscribe(res => {
          this.inviableLoading = true;
          this.isEdit = "1";
          if (res.status == StatusCode.success && res.body.length > 0) {
            this.dutyTaxService = res.body[0] as DutyTaxItemModel;
          }
        })
      }
    })
  }

}
