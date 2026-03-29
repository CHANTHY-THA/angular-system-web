import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable } from 'rxjs';
import { BillingDepositModel } from 'src/app/model/billing_deposit.model';
import { BookingModel } from 'src/app/model/booking.model';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { Permission } from 'src/app/model/permission.model';
import { UserModel } from 'src/app/model/user.model';
import { BillingDepositService } from 'src/app/services/billing/billing_deposit.service';
import { Criterial } from 'src/app/services/predata/criterial';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';
import { SessionManagement } from 'src/app/utilities/session_management';
import { startWith, map } from 'rxjs/operators';
import { BookingService } from 'src/app/services/booking/booking.service';
import swal from 'sweetalert2';

@Component({
  selector: 'app-billing-deposit-form',
  templateUrl: './billing-deposit-form.component.html',
  styleUrls: ['./billing-deposit-form.component.scss']
})
export class BillingDepositFormComponent implements OnInit {
  dataSource: BillingDepositModel[] = [];
  billingDeposit = new BillingDepositModel();
  depositDetailForm: FormGroup;
  cksnfileList: BookingModel[];
  filtercksnfile: Observable<BookingModel[]>;
  filter: CriterialFilter;
  isEdit = "0";
  isModify = true;
  isSaving = false;
  session: SessionManagement = new SessionManagement();
  permission: Permission;

  validation_messages = {
    CKSNFile: [{ type: 'required', message: "CKSNFile is required" }],
    amount: [{ type: 'required', message: "Amount is required" }],
    refNo: [{ type: 'required', message: 'Ref No is required' }],
    receiveDate: [{ type: 'required', message: 'Receive Date is required' }],
    bankCoa: [{ type: 'required', message: 'Bank Coa is required' }],
  }

  constructor(
    public router: Router,
    private matSnackbar: MatSnackBar,
    private activateRoute: ActivatedRoute,
    private datePip: DateFormatPipe,
    private bookingService: BookingService,
    private billingDepositService: BillingDepositService,
  ) { }

  ngOnInit(): void {
    let user = this.session.getLoginSession() as UserModel;
    this.permission = user.group.groupPermission.filter(res => res.pageID == Criterial.depositSummaryID)[0];

    if (this.permission && this.permission.isView == true) {
      this.initForm();
      this.loadPredata();
      this.onLoadData();
    }
    else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  initForm() {
    let ckfile = new FormControl('', { validators: Validators.compose([Validators.required]) })
    this.depositDetailForm = new FormGroup(
      {
        CKSNFile: ckfile,
        customer: new FormControl(),
        refNo: new FormControl(),
        receiveDate: new FormControl(),
        amount: new FormControl(),
        description: new FormControl(),
        bankCoa: new FormControl(),
        buyDutyTax: new FormControl(),
      }
    )
  }

  // save billing deposit
  onClick_Save() {
    let user = this.session.getLoginSession() as UserModel;
    let deposit = new BillingDepositModel();
    deposit.ID = this.billingDeposit.ID;
    deposit.bookingID = this.billingDeposit.bookingID;
    deposit.CKSNFile = this.billingDeposit.booking.CKSNFile;
    deposit.booking = this.billingDeposit.booking;
    deposit.amount = this.billingDeposit.amount;
    deposit.description = this.billingDeposit.description;
    deposit.refNo = this.billingDeposit.refNo;
    deposit.receiveDate = this.billingDeposit.receiveDate;
    deposit.bankCoa = this.billingDeposit.bankCoa;
    deposit.buyDutyTax = this.billingDeposit.buyDutyTax;
    deposit.operation = this.billingDeposit.operation;
    deposit.lastmodifyBy = user.lastName.toUpperCase() + " " + user.firstName[0].toUpperCase() + user.firstName.substring(1).toLowerCase();
    deposit.modifyDate = this.datePip.formatdate(new Date(), 'yyyy-MM-dd hh:mm aa');

    swal({
      title: "Are you sure to save?",
      text: "You won't be able to revert this!",
      type: 'warning',
      showCancelButton: true,
      confirmButtonClass: 'btn btn-info',
      cancelButtonClass: 'btn btn-default',
      confirmButtonText: 'Yes',
      buttonsStyling: false
    }).then((result) => {
      if (result.value) {
        this.isSaving = true;
        this.billingDepositService.saveBillingDeposit(deposit).subscribe(res => {
          if (res.status == StatusCode.success) {
            this.isSaving = false;
            this.matSnackbar.open(res.status, res.status, {
              duration: 3000,
            });
            this.router.navigate(["/billing-deposit"])
          }
          else {
            this.isSaving = false;
            this.matSnackbar.open(res.body[0].toString(), "Close");
          }
        })

      } else {
        this.isSaving = false;
      }

    }).catch(swal.noop);
  }

  // On load data && get deposit by ID
  onLoadData() {
    this.activateRoute.queryParams.subscribe(param => {
      if (param["update-deposit"]) {
        let element = JSON.parse(param["update-deposit"])
        element.id != undefined ? element.id = atob(element.id) : undefined;
        element.edit = atob(element.edit);
        if (element && element.edit == "1") {
          this.isEdit = "1"
          if (this.permission.isUpdate == false) this.isModify = false;
          this.isSaving = true;
          this.billingDepositService.getBillingDepositByID(element.id).subscribe(res => {
            if (res.status == StatusCode.success && res.body.length > 0) {
              this.isSaving = false;
              this.billingDeposit = res.body[0] as BillingDepositModel
              let customer = this.billingDeposit.booking.customer.name;
              this.depositDetailForm.get("customer").setValue(customer);
              this.dataSource = res.body;

            } else {
              this.isSaving = false;
            }
          });
        }
      }
    })
  }

  // get pre data
  loadPredata() {
    this.filter = new CriterialFilter()
    let fromDate = new Date()
    fromDate.setDate(fromDate.getDate() - 30) // start from the last 1 months
    this.filter.fromDate = this.datePip.formatdate(fromDate, "yyyy-MM-dd")

    let toDate = new Date()
    toDate.setDate(toDate.getDate() + 1) // to the next day
    this.filter.toDate = this.datePip.formatdate(toDate, "yyyy-MM-dd")

    this.bookingService.getBookingExpenseCKSNNo(this.filter).subscribe(res => {
      this.cksnfileList = [];
      if (res.status == StatusCode.success && res.body.length > 0) {
        for (let con in res.body) {
          res.body[con].container = res.body[con].container.filter(res => res.isActive == 1)
        }

        this.cksnfileList = res.body
        this.filtercksnfile = this.depositDetailForm.get('CKSNFile').valueChanges.pipe(
          startWith(''),
          map(value => typeof value === 'string' ? value : value ? value.name : ''),
          map(name => name ? this.onfiltercksnfile(name) : this.cksnfileList.slice())
        )
      }

    })
  }

  onfiltercksnfile(val: string): BookingModel[] { return this.cksnfileList.filter(bk => bk.CKSNFile.toLowerCase().includes(val.toLowerCase())) }

  displayFnCKSNfile(cksnfile: BookingModel) { return cksnfile ? cksnfile.CKSNFile : undefined; }

  onSelectionCKSNfileChanged(event) {
    if (event.option.value) {
      this.billingDeposit.booking = event.option.value
      this.billingDeposit.CKSNFile = event.option.value.CKSNFile
      this.billingDeposit.bookingID = event.option.value.ID
      let customer = this.billingDeposit.booking.customer.name;
      this.depositDetailForm.get("customer").setValue(customer);
      this.loadPredata();
    }
  }

  // search cksnfile by CKSNFile
  onClick_Search() {
    let filter = new CriterialFilter()
    filter.isViewAll = this.permission.isViewAll
    filter.operationID = Number(this.session.getUID())

    if (this.depositDetailForm.value.CKSNFile.ID == undefined) {
      filter.CKSNFile = this.depositDetailForm.value.CKSNFile.trim()
    } else {
      filter.CKSNFile = this.depositDetailForm.value.CKSNFile.CKSNFile.trim()
    }

    // console.log(filter);

    this.bookingService.getBookingByCKSNNoExpense(filter).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        let existing = this.cksnfileList.filter(ex => ex.ID == res.body[0].ID)

        if (existing.length == 0) {
          this.cksnfileList.unshift(res.body[0])

        } else {
          let indexArray = this.cksnfileList.indexOf(existing[0])
          this.cksnfileList.splice(indexArray, 1)
          this.cksnfileList.unshift(res.body[0])
        }

        this.filtercksnfile = this.depositDetailForm.get('CKSNFile').valueChanges.pipe(
          startWith(''),
          map(value => typeof value === 'string' ? value : value ? value.name : ''),
          map(name => name ? this.onfiltercksnfile(name) : this.cksnfileList.slice())
        )
      }
    });

  }

}
