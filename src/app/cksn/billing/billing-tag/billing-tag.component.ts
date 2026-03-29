import { Component, EventEmitter, Injector, Input, OnInit, Output, AfterViewInit, ViewContainerRef } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { startWith, map, take } from 'rxjs/operators';
import { Observable } from 'rxjs';
import { BillingModuleRequest } from 'src/app/model/billing.model';
import { MatDialog } from '@angular/material/dialog';
import { BillingRateModel } from 'src/app/model/rate_list.model';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import { UserModel } from 'src/app/model/user.model';
import { RateServiceModel } from 'src/app/model/rate_service.model';
import { ServiceContainerModel } from 'src/app/model/billing_service_container.model';
import { Criterial } from 'src/app/services/predata/criterial';
import { BillingService } from 'src/app/services/billing/billing.service';
import { BillingPrintPageService } from '../../print-page-component/billing-print-page';
import { ExchangeRateHistoryService } from 'src/app/services/exchange_rate/exchange_rate_history.service';
import { ServiceBilling } from 'src/app/services/service_billing/service_billing.service';
import { BankAccountModel } from 'src/app/model/bank_account.model';
import { BankAccountService } from 'src/app/services/bank_account/bank_account.service';
import { ExchangeRateService } from 'src/app/services/exchange_rate/exchange_rate.service';
import { CustomerService } from 'src/app/services/customer/customer.service';
import { CustomerModel } from 'src/app/model/customer.model';
import { BillingTypeDialogComponent } from '../billing-form/billing-type-dialog/billing-type-dialog.component';
import { BillingDepositService } from 'src/app/services/billing/billing_deposit.service';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { PreData } from 'src/app/model/pre.data';
import { PredataService } from 'src/app/services/predata/predata.service';
import { Clipboard } from '@angular/cdk/clipboard';
import { MandatoryCustomerModel } from 'src/app/model/mandatory_customer.model';
import { ContainerModel } from 'src/app/model/container.model';
import swal from 'sweetalert2';
import { DutyTaxService } from 'src/app/services/duty_tax/duty_tax.service';
import { ThcRequestExpenseService } from 'src/app/services/thcrequest_expense/thcrequest.service';
import { DutyTaxModel } from 'src/app/model/duty_tax.model';
import { BaseComponent } from '../../baseComponent';
import { Router } from '@angular/router';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';
import { Overlay, OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import { BillingContainerDialogComponent, CONTAINER_OVERLAY_DATA } from '../billing-form/billing-container-dialog/billing-container-dialog.component';

@Component({
  selector: 'app-billing-tag',
  templateUrl: './billing-tag.component.html',
  styleUrls: ['./billing-tag.component.scss']
})
export class BillingTagComponent extends BaseComponent implements OnInit, AfterViewInit {
  @Input()
  billing: BillingModuleRequest;

  @Output() billingSaved = new EventEmitter<BillingModuleRequest>();

  rateItem = new RateServiceModel()
  billingRequest = new BillingModuleRequest()
  rateServiceList: BillingRateModel[] = [];
  rateSelected = true
  filterRate: Observable<BillingRateModel[]>;
  billingDetailForm: FormGroup;
  filter: CriterialFilter;
  bankAccountList: BankAccountModel[] = [];
  customersList: CustomerModel[] = [];
  filteredCustomer: Observable<CustomerModel[]>
  checkInvoiceNumber: boolean = false;
  vatNoList = [];
  serviceKHRList: PreData[] = [];
  showDeliveryPlaceList: PreData[] = [];
  showInvoiceBillingList: PreData[] = [];
  showStampBillingList: PreData[] = [];
  isShowStamp: any = [];
  mandatoryData: MandatoryCustomerModel[] = [];
  isCustomerMaersk: MandatoryCustomerModel[] = [];
  containers: ContainerModel[] = [];
  billingFormatList: PreData[] = [];
  carrierTHCItem: PreData[] = [];

  qty = 1;
  Cost: any = 0;
  vatAmount = 0;
  totalAmount = 0;
  totalVatAmount = 0;

  ratesBilling: any
  Description = '';
  message = "";
  module = "Billing";
  billingFormat = "billingFormat";

  isEdit = "0";
  isSave = true
  isModify = true
  isSaving = false;
  isFocused: boolean = false;
  isTruckingFormat: boolean = false;

  get isMaerskTrucking(): boolean {
    return this.isCustomerMaersk.length > 0 && this.isTruckingFormat;
  }

  showCopy = false;

  permissionList = []
  activeBtn: string;
  unActiveBtn: string;
  billingStatus = '';
  billingStatusID: number

  CKSNFile: string
  quotNo: number
  consignee: string
  shipper: string
  pol: string
  pod: string
  mbl: string = "N/A";
  hbl: string = "N/A";
  bookingNumber: string = "N/A"
  containerSize: String = ""
  commodity: String
  etaPOD: any = "N/A"
  etdPOL: any = "N/A"
  demDue: any = "N/A"
  detDue: any = "N/A"
  term: String
  modeType: String

  get showConsignee(): boolean { return !this.modeType || this.modeType === 'Import'; }
  get showShipper(): boolean { return !this.modeType || this.modeType === 'Export'; }
  clearanceDate: any
  deliveryDate: any
  mode: String = "N/A"
  durations: number = 0;
  tax_due_balance_KHR: number = 0;
  tax_due_balance_USD: number = 0;
  exchangeRate: number = 0;
  vatSelection: number = 10;
  checkShippingMode: boolean = false;
  land_air_export = "Land/Air Export";
  air_export = "Air Export";

  minDate: Date;
  maxDate: Date;
  minDueDate: Date;
  userName: string;

  remarkList = [
    { "value": "Market" },
    { "value": "Declaration" }
  ]

  titleList = [
    { "value": "DEBIT NOTE" },
    { "value": "COMMERCIAL INVOICE" },
  ]

  vatList = [
    { "value": "10" },
    { "value": "0" },
  ]

  validation_messages = {
    telephone: [{ type: 'pattern', message: 'Enter a valid telephone number' }],
  }

  private activeContainerOverlay: OverlayRef | null = null;

  billingStatusDraftID = Criterial.billing_status_draft;
  billingStatusSubmitID = Criterial.billing_status_submitted;
  billingStatusApproveID = Criterial.billing_status_approved;
  billingStatusCompleteID = Criterial.billing_status_completed;
  billingStatusRejectID = Criterial.billing_status_reject;

  constructor(
    public router: Router,
    private readonly formBuilder: FormBuilder,
    private readonly matSnackbar: MatSnackBar,
    private readonly dialog: MatDialog,
    private readonly printBillingService: BillingPrintPageService,
    private readonly rateService: ServiceBilling,
    private readonly datePip: DateFormatPipe,
    private readonly billingService: BillingService,
    private readonly exchangeHistoryService: ExchangeRateHistoryService,
    private readonly bankAccountService: BankAccountService,
    private readonly exchangeRateService: ExchangeRateService,
    private readonly customerService: CustomerService,
    private readonly billingDepositService: BillingDepositService,
    private readonly predataService: PredataService,
    private readonly clipboard: Clipboard,
    private readonly dutyTaxService: DutyTaxService,
    private readonly thcService: ThcRequestExpenseService,
    private readonly overlay: Overlay,
    private readonly viewContainerRef: ViewContainerRef,
    private readonly injector: Injector,
  ) { super(router); }

  ngOnInit(): void {
    let user = this.session.getLoginSession() as UserModel;
    this.permission = user.group.groupPermission.find(res => res.pageID == Criterial.billingsummaryID);
    this.user = user;
    this.billingRequest.operationID = user.ID;
    this.userName = this.formatUserName(this.user);

    if (this.permission?.isView) {
      this.loadPredata();
      this.loadRateService();
      this.initForm();
      this.onLoadData();
      this.onCreateBilling();
      this.getUserPermission();
    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  ngAfterViewInit(): void {
    this.billingRequest.billingStatusID = Criterial.billing_status_draft;
    this.billingStatus = Criterial.status_draft;

    if (this.billingRequest.billing_date == undefined && this.isEdit == '0') {
      this.billingRequest.remarkType = this.remarkList[0].value;
      this.billingRequest.title = this.titleList[0].value;
    }
  }

  getUserPermission() {
    let per = this.permission;
    // Operation permission
    if ((per.isSubmit || per.isDraft) && !per.isComplete) {
      this.activeBtn = Criterial.status_submit;
      this.unActiveBtn = Criterial.status_draft;
      this.permissionList.push(Criterial.status_draft, Criterial.status_submit);
    }

    // Management
    if (per.isApprove) {
      this.activeBtn = Criterial.status_approve;
      this.unActiveBtn = Criterial.status_reject;
      this.permissionList.push(this.unActiveBtn, Criterial.status_approve);
    }

    // Accounting
    if (per.isComplete && this.billingStatusID == this.billingStatusApproveID) {
      this.activeBtn = Criterial.status_complete;
      this.permissionList.push(Criterial.status_complete);
    }

    if ((per.isSubmit || per.isDraft) && per.isComplete &&
      this.billingStatusID != this.billingStatusApproveID &&
      this.billingStatusID != this.billingStatusCompleteID) {
      this.unActiveBtn = Criterial.status_draft;
      this.permissionList.push(Criterial.status_draft);
    }
  }

  /** Show the status-select + Confirm button group (multi-role) */
  get showStatusSelectButtons(): boolean {
    const p = this.permission;
    const isEditing = this.isEdit === '1';
    const statusID = this.billingStatusID;
    const draftOrReject = new Set([this.billingStatusDraftID, this.billingStatusRejectID]);

    if (this.permissionList.length < 3) return false;
    if (!p.isUpdate && isEditing) return false;
    if (!p.isViewAll && !p.isSubmit && !draftOrReject.has(statusID) && isEditing) return false;
    if (!p.isViewAll && !p.isApprove && !draftOrReject.has(statusID) && isEditing) return false;

    return true;
  }

  /** Show the Approve/Reject button group (Management role) */
  get showApproveButtons(): boolean {
    const p = this.permission;
    const isEditing = this.isEdit === '1';
    const approverStatuses = [this.billingStatusSubmitID, this.billingStatusApproveID, this.billingStatusCompleteID];

    if (this.permissionList.length !== 2) return false;
    if (this.billingRequest.operationID === this.user?.ID) return false;
    if (!p.isApprove) return false;
    if (!p.isUpdate && isEditing) return false;
    if (p.isViewAll && p.isApprove && !approverStatuses.includes(this.billingStatusID) && isEditing) return false;

    return true;
  }

  /** Show the Draft/Submit action button group (Operation role) */
  get showActionButtons(): boolean {
    const p = this.permission;
    const isEditing = this.isEdit === '1';
    const statusID = this.billingStatusID;
    const operatorStatuses = new Set([this.billingStatusDraftID, this.billingStatusRejectID, this.billingStatusSubmitID]);
    const approverStatuses = [this.billingStatusSubmitID, this.billingStatusApproveID, this.billingStatusCompleteID];

    if (this.permissionList.length === 0 || this.permissionList.length >= 3) return false;
    if (!p.isUpdate && isEditing) return false;
    if (!p.isViewAll && (p.isDraft || p.isSubmit) && !operatorStatuses.has(statusID) && isEditing) return false;
    if (p.isViewAll && (p.isDraft || p.isSubmit) && !operatorStatuses.has(statusID) && isEditing) return false;
    if (p.isViewAll && p.isApprove && !approverStatuses.includes(statusID) && isEditing) return false;
    if (p.isViewAll && p.isComplete && statusID !== this.billingStatusApproveID && isEditing) return false;

    return true;
  }

  initForm() {
    let Name = new FormControl('', { validators: Validators.compose([Validators.required]) })
    let qty = new FormControl('', { validators: Validators.compose([Validators.required]) })
    this.billingDetailForm = this.formBuilder.group(
      {
        rateName: Name,
        rateNameEdit: new FormControl(),
        description: new FormControl(),
        CKSNFile: new FormControl(),
        quotNo: [null, Validators.required],
        revision: new FormControl(),
        qty: qty,
        Cost: new FormControl(),
        vat: new FormControl(),
        billing_date: new FormControl(),
        due_date: new FormControl(),
        jobNumber: new FormControl(),
        incNumber: new FormControl(),
        durations: new FormControl(),
        bankAccount: new FormControl(),
        deposit: new FormControl(),
        exchangeRate: new FormControl(),
        reference: new FormControl(),
        billingTo: new FormControl(),
        attention: new FormControl(),
        vatNo: new FormControl(),
        telephone: new FormControl(),
        formatType: new FormControl(),
      }
    )
  }

  isShowStampBilling(customerName: string) {
    this.isShowStamp = this.showStampBillingList.filter(ele => ele.value.toLowerCase().includes(customerName.toLowerCase()));
    this.billingRequest.isStamp = this.isShowStamp.length > 0;
    return this.billingRequest.isStamp;
  }

  // validate exchange rate number
  validateExchangeRate(event: KeyboardEvent) {
    const charCode = event.which ? event.which : event.keyCode;
    if (charCode > 31 && (charCode < 48 || charCode > 57)) {
      event.preventDefault();
    }
  }

  // drag and drop service billing
  onDropRow(event: CdkDragDrop<RateServiceModel[]>): void {
    moveItemInArray(this.billingRequest.rateService, event.previousIndex, event.currentIndex);

    // Assign sortOrder based on new visual index for every item
    this.billingRequest.rateService.forEach((item, index) => {
      item.sortOrder = index + 1;
    });
  }

  // Calculate remark amount
  onCalculateRemarkAmount() {
    this.tax_due_balance_KHR = 0;
    this.tax_due_balance_USD = 0;
    this.tax_due_balance_KHR = (Number(this.billingRequest.total_remark) - (Number(this.billingRequest.balance_remark) + Number(this.billingRequest.tax_paid_remark)));
    this.tax_due_balance_USD = this.billingRequest.exchangeRate_remark > 0 ? this.tax_due_balance_KHR / this.billingRequest.exchangeRate_remark : 0;
  }

  //Get due date change with duration
  onDueDateChange() {
    this.durations = 0;
    if (this.billingRequest.billing_date != null && this.billingRequest.due_date != null) {
      let date1 = new Date(this.billingDetailForm.value.billing_date);
      let date2 = new Date(this.billingDetailForm.value.due_date)
      // Convert dates to UTC timestamps
      let billing_date = Date.UTC(date1.getFullYear(), date1.getMonth(), date1.getDate());
      let due_date = Date.UTC(date2.getFullYear(), date2.getMonth(), date2.getDate());
      // Calculate duration
      let timeDiff = Math.abs(due_date - billing_date);
      // Display the result
      this.durations = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));
    }
  }

  // Update due date by durations change
  durationsChange(event) {
    let durations = Number(event);
    if (durations > 0) {
      // Set due date by durations number
      let due_date = new Date(this.billingDetailForm.value.billing_date);
      due_date.setDate(due_date.getDate() + durations);
      // Display the result
      this.billingRequest.due_date = this.datePip.formatdate(due_date, "yyyy-MM-dd");

    } else {
      this.billingRequest.due_date = null;
    }
  }

  // validate billing date
  getValidateBillingDate(billing_date: string | number | Date) {
    let date = new Date(billing_date);
    // get first date in month
    let firstDay = new Date(date.getFullYear(), date.getMonth(), 1);
    // get previous month
    let previousMonth = new Date(date.getFullYear(), date.getMonth() - 1, 1);
    // get last day in month
    let lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0);

    // set min, max date
    this.minDate = this.permission.isViewAll && (this.permission.isComplete || this.permissionList.length > 1) ? new Date(previousMonth.getFullYear(), previousMonth.getMonth(), previousMonth.getDate()) : new Date(firstDay.getFullYear(), firstDay.getMonth(), firstDay.getDate());
    this.maxDate = this.permission.isViewAll && (this.permission.isComplete || this.permissionList.length > 1) ? null : new Date(lastDay.getFullYear(), lastDay.getMonth(), lastDay.getDate());

    // call min due date
    this.getMinDueDate();
  }

  // Get min due date
  getMinDueDate() {
    if (this.billingDetailForm.value.billing_date != null) {
      // Get billing date
      let billing_date = new Date(this.billingDetailForm.value.billing_date);
      // set min due date
      this.minDueDate = new Date(billing_date.getFullYear(), billing_date.getMonth(), billing_date.getDate());
    }
  }

  //on change billing date
  async onChangeBillingDate(event) {
    let billing_date = this.datePip.formatdate(new Date(event.value), 'yyyy-MM-dd');
    this.getMinDueDate();
    this.durationsChange(this.durations);
    this.billingRequest.exchangeRate = await this.getExchangeRateByDate(billing_date);
  }

  //get exchange rate by created date
  async getExchangeRateByDate(dateFilter: Date) {
    this.exchangeRate = 0;
    let current_date = this.datePip.formatdate(new Date(), 'yyyy-MM-dd');
    dateFilter = this.datePip.formatdate(dateFilter, 'yyyy-MM-dd');
    let day = new Date(current_date).getUTCDay();
    let isWeekend = [6, 0].includes(day);

    //check weekend day and selected date equal to current date
    if (isWeekend && (dateFilter == current_date)) {
      await this.getLatestExchangeRate();
      return this.exchangeRate;
    } else {
      await this.getExchangeRate(dateFilter);
      return this.exchangeRate;
    }
  }

  // get exchange rate
  async getExchangeRate(dateFilter: any): Promise<void> {
    const res = await this.exchangeHistoryService.getExchangeRateByDate(dateFilter)
      .pipe(take(1)).toPromise();
    if (res && res.status == StatusCode.success && res.body.length > 0 && res.body[0] != null) {
      this.exchangeRate = res.body[0].amount;
    }
  }

  // get latest exchange rate
  async getLatestExchangeRate(): Promise<void> {
    const res = await this.exchangeRateService.getExchangeRateList()
      .pipe(take(1)).toPromise();
    if (res && res.status == StatusCode.success && res.body.length > 0) {
      this.exchangeRate = res.body[0].amount;
    }
  }

  //on select customer change
  async onSelectionCustomerChanged(event: any) {
    if (event.option.value) {
      let customer = event.option.value;
      this.isShowStampBilling(customer.name);
      await this.getMandatoryData(customer);
      await this.onGetVatList(customer);
      this.billingRequest.customerName = customer.name;
      this.billingRequest.attention = customer.contactName;
      this.billingRequest.vatNo = customer.VATNo;
      this.billingRequest.telephone = customer.telephone1;
      this.billingRequest.email = customer.email1;
      this.billingRequest.billingTo = customer;
      this.billingRequest.customerID = customer.ID;

      if (customer.duration) {
        this.durations = customer.duration;
        this.durationsChange(this.durations);
      }
    }
  }

  // search customer by name
  onSearchCustomerByName(): void {
    const billingToValue = this.billingDetailForm.value.billingTo;
    const customerName: string = billingToValue?.ID == null
      ? String(this.billingRequest.billingTo ?? '').trim()
      : (this.billingRequest.billingTo as CustomerModel)?.name?.trim() ?? '';

    if (!customerName) return;

    this.customerService.getCustomerByName(customerName).subscribe({
      next: res => {
        if (res.status !== StatusCode.success) {
          console.error('Failed to search customer:', res.body?.[0]);
          return;
        }
        if (!res.body?.length) return;

        const found: CustomerModel = res.body[0];
        found.name = found.name?.toUpperCase();
        const existingIndex = this.customersList.findIndex(c => c.ID === found.ID);
        if (existingIndex >= 0) {
          this.customersList.splice(existingIndex, 1);
        }
        this.customersList.unshift(found);
        this.billingDetailForm.get('billingTo').setValue(found);
      },
      error: err => console.error('Error searching customer by name:', err)
    });
  }

  //On Load Pre data
  loadPredata() {
    this.predataService.getPreDefinedsByCriterial(Criterial.carrier_THC_service).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.carrierTHCItem = res.body;
      }
    })

    this.predataService.getPreDefinedsByCriterial(Criterial.billing_format_type).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.billingFormatList = res.body;
        this.billingRequest.formatTypeID = this.billingFormatList[0].ID;
      }
    })

    this.predataService.getPreDefinedsByCriterial(Criterial.show_delivery_place).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.showDeliveryPlaceList = res.body;
      }
    })

    this.predataService.getPreDefinedsByCriterial(Criterial.show_invoice_billing).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.showInvoiceBillingList = res.body;
      }
    })

    this.bankAccountService.getBankAccountList().subscribe(async res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.bankAccountList = res.body as BankAccountModel[];
        await this.onGetBillingType();
        this.onValidationBankAccount();
      }
    });

    // get customer list
    this.customerService.getCustomerByType(Criterial.type_of_customer).subscribe({
      next: res => {
        if (res.status !== StatusCode.success) {
          console.error('Failed to load customers:', res.body?.[0]);
          return;
        }
        this.customersList = res.body ?? [];
        this.customersList.forEach(cus => cus.name = cus.name?.toUpperCase());
        this.filteredCustomer = this.billingDetailForm.get('billingTo').valueChanges.pipe(
          startWith(''),
          map(value => typeof value === 'string' ? value : value?.name ?? ''),
          map(name => name ? this.onFilterCustomer(name) : this.customersList.slice())
        );
      },
      error: err => console.error('Error loading customers:', err)
    });

    // get service KHR
    this.predataService.getPreDefinedsByCriterial(Criterial.bill_service_KHR).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.serviceKHRList = res.body;
      }
    })
  }

  getShowStampBilling(): Promise<any> {
    return new Promise(resolve => {
      this.predataService.getPreDefinedsByCriterial(Criterial.show_stamp_billing).subscribe(res => {
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.showStampBillingList = res.body;
        }
        resolve(res);
      })
    })
  }

  // validate bank account
  onValidationBankAccount() {
    if (this.billingRequest.billingType?.type === "DE" || this.billingRequest.billingType?.type === "CRN") {
      this.bankAccountList = this.bankAccountList.filter(bank => bank.bank_name != "CIMB BANK PLC");
    }

    if (this.billingRequest.bankAccountID == undefined && this.isEdit == '0') {
      // default select bank account
      this.billingDetailForm.get("bankAccount").setValue(this.bankAccountList[3].ID);
    }
  }

  onGetBillingType(): Promise<void> {
    return new Promise<void>((resolve) => {
      this.predataService.getPreDefinedsByCriterial(Criterial.billType).subscribe(res => {
        if (res.status == StatusCode.success && res.body.length > 0) {
          res.body.forEach(type => {
            if (type.ID == this.billingRequest.billingTypeID) {
              this.billingRequest.billingType = type;
              if (this.isEdit == "0") {
                // check not for declaration default with DE, DI
                this.billingRequest.isNotDeclaration =
                  this.billingRequest.billingType?.type === "DE" ||
                  this.billingRequest.billingType?.type === "DI";
              }
            }
          });
        }
        resolve();
      });
    });
  }

  // display function customer name
  onFilterCustomer(val: string): CustomerModel[] { return this.customersList.filter(cus => cus.name.toLowerCase().includes(val.toLowerCase())) }

  displayCustomer(customer: CustomerModel) { return customer ? customer.name : undefined; }

  //#region onloadData
  onLoadData() {
    if (this.billing.ID) {
      this.billingService.getBillingRequestByID(this.billing.ID).subscribe(async res => {
        if (res.status == StatusCode.success && res.body.length > 0) {
          let blank = "N/A"
          this.isEdit = "1"
          this.billingRequest = res.body[0] as BillingModuleRequest
          this.billingStatusID = res.body[0].billingStatusID;
          this.CKSNFile = this.billingRequest.booking.CKSNFile;
          this.userName = this.formatUserName(this.billingRequest.operation);

          this.consignee = this.billingRequest.booking.consignee != null ? this.billingRequest.booking.consignee.name : blank
          this.shipper = this.billingRequest.booking.shipperExporterSeller != null ? this.billingRequest.booking.shipperExporterSeller.name : blank
          this.pol = this.billingRequest.booking.pol != null ? this.billingRequest.booking.pol.port.toUpperCase() : blank
          this.pod = this.billingRequest.booking.pod != null ? this.billingRequest.booking.pod.port.toUpperCase() : blank
          this.commodity = this.billingRequest.booking.commodity != null ? this.billingRequest.booking.commodity : blank;
          this.etaPOD = this.billingRequest.booking.etaPOD != null ? this.datePip.formatdate(this.billingRequest.booking.etaPOD, 'dd-MMM-yyyy') : blank;
          this.etdPOL = this.billingRequest.booking.etdPOL != null ? this.datePip.formatdate(this.billingRequest.booking.etdPOL, 'dd-MMM-yyyy') : blank;
          this.demDue = this.billingRequest.booking.demDue != null ? this.datePip.formatdate(this.billingRequest.booking.demDue, 'dd-MMM-yy') : blank;
          this.detDue = this.billingRequest.booking.detDue != null ? this.datePip.formatdate(this.billingRequest.booking.detDue, 'dd-MMM-yy') : blank;
          this.term = this.billingRequest.booking.incoterm != null ? this.billingRequest.booking.incoterm.value : blank;
          this.mbl = this.billingRequest.booking.mbl != null ? this.billingRequest.booking.mbl : blank;
          this.hbl = this.billingRequest.booking.hbl != null ? this.billingRequest.booking.hbl : blank;
          this.bookingNumber = this.billingRequest.booking.bookingNumber ? this.billingRequest.booking.bookingNumber : blank;
          this.mode = this.billingRequest.booking.mode != null ? this.billingRequest.booking.mode.value : blank;
          this.modeType = this.billingRequest.booking.mode ? this.billingRequest.booking.mode.type : "";
          this.billingDetailForm.get('billing_date').setValue(new Date(this.billingRequest.billing_date));
          this.billingDetailForm.get('due_date').setValue(new Date(this.billingRequest.due_date));

          // check shipping mode
          this.checkShippingMode = this.mode == this.land_air_export || this.mode == this.air_export ? true : false;
          //customer info
          this.billingRequest.customerName = this.billingRequest.customerName == null ? this.billingRequest.booking.customer.name : this.billingRequest.customerName;

          if (this.billingRequest.customerID) {
            this.billingDetailForm.get('billingTo').setValue(this.billingRequest.billingTo);
            //customer info
            this.billingRequest.customerName = this.billingRequest.customerName ? this.billingRequest.customerName : this.billingRequest.billingTo?.name;
            this.billingRequest.attention = this.billingRequest.attention ? this.billingRequest.attention : this.billingRequest.billingTo?.contactName;
            this.billingRequest.vatNo = this.billingRequest.vatNo ? this.billingRequest.vatNo : this.billingRequest.billingTo?.VATNo;
            this.billingRequest.telephone = this.billingRequest.telephone ? this.billingRequest.telephone : this.billingRequest.billingTo?.telephone1;
            this.billingRequest.email = this.billingRequest.email ? this.billingRequest.email : this.billingRequest.billingTo?.email1;
          } else {
            this.customerService.getCustomerByName(this.billingRequest.customerName.trim()).subscribe(res => {
              if (res.status == StatusCode.success && res.body.length > 0) {
                let billingTo = res.body[0];
                // set billingTo to selection
                this.billingDetailForm.get('billingTo').setValue(billingTo);
                this.billingRequest.customerID = billingTo.ID;
              }
            });
          }

          // get first clearance date
          let clearance = this.billingRequest.booking.container[0] ? this.billingRequest.booking.container[0].clearanceDate ? this.billingRequest.booking.container[0].clearanceDate : blank : blank;
          // get max delivery date
          this.containers = this.billingRequest.booking.container.filter(res => res.isActive == 1);
          let DateMax = this.containers.length > 0 ? this.containers[0].deliveryDate : blank;
          let containerSize = "";

          // loop container to get max delivery date
          this.containers.forEach(con => {
            if (con.deliveryDate > DateMax) {
              DateMax = con.deliveryDate;
            }

            // get container size
            let conList = this.containers.filter(cl => (cl.containerSize.toLowerCase() == con.containerSize.toLowerCase()) && con.isActive == 1);
            if (conList.length > 1) {
              for (let i = 1; i < conList.length; i++) {
                conList[i].isActive = 0;
              }
            }

            if (conList.length >= 1) {
              containerSize += con.containerSize + "*" + conList.length + "/ ";
            }
          })

          let delivery: any
          if (DateMax != blank && DateMax != null) {
            let lastDateMax = new Date(DateMax)
            const currentmaxDate = new Date(DateMax).getFullYear();
            delivery = new Date(currentmaxDate, lastDateMax.getMonth(), lastDateMax.getDate());
          }

          // get container size
          this.containerSize = containerSize ? containerSize.slice(0, -2) : blank;
          this.billingRequest.containerSize = this.billingRequest.containerSize ? this.billingRequest.containerSize : this.containerSize;

          // get container number
          this.clearanceDate = clearance == blank ? blank : this.datePip.formatdate(clearance, 'dd-MMM-yyyy');
          this.deliveryDate = delivery == undefined ? blank : this.datePip.formatdate(delivery, 'dd-MMM-yyyy');

          this.billingRequest.clearance_date = this.billingRequest.clearance_date ? this.datePip.formatdate(this.billingRequest.clearance_date, 'dd-MMM-yy') : this.clearanceDate;
          this.billingRequest.delivery_date = this.billingRequest.delivery_date ? this.datePip.formatdate(this.billingRequest.delivery_date, 'dd-MMM-yy') : this.deliveryDate;

          // set vat amount if null
          this.billingRequest.rateService.forEach(service => {
            if (service.vatAmount == null) {
              service.vatAmount = service.quantity * service.Cost * (this.billingRequest.vat / 100);
            }
          });

          // set tile to billing type value
          this.billingRequest.title = this.billingRequest.title == null ? this.billingRequest.billingType.value : this.billingRequest.title;
          this.checkInvoiceNumber = this.hasNumber(this.billingRequest.invoiceNumber);
          await this.getShowStampBilling();
          this.isShowStamp = this.showStampBillingList.filter(ele => ele.value.toLowerCase().includes(this.billingRequest.customerName.toLowerCase()));

          //========call total amount======
          this.onCalculateRemarkAmount();
          this.getTotalBilling();
          this.getValidateBillingDate(this.billingRequest.billing_date);
          this.onDueDateChange();
          this.loadRateService();
          await this.onGetVatList(this.billingRequest.billingTo);
          await this.getMandatoryData(this.billingRequest.billingTo);
        }
      })
    }

  }

  //#region create new billing
  async onCreateBilling() {
    if (this.billing.ID == undefined) {
      let blank = "N/A"
      let user = this.session.getLoginSession() as UserModel;
      this.billingRequest = this.billing as BillingModuleRequest;
      this.billingRequest.operationID == undefined ? this.billingRequest.operationID = user.ID : "";
      this.CKSNFile = this.billingRequest.booking.CKSNFile;
      this.billingDetailForm.get("billing_date").setValue(new Date());
      this.getValidateBillingDate(new Date());
      this.checkInvoiceNumber = this.hasNumber(this.billingRequest.invoiceNumber);

      // check billing type is Non-Tax
      if (this.billingRequest.billingType.typeCode == 1) {
        this.getBillingDeposit(this.CKSNFile);
      }

      if (this.billingRequest.billingType.typeCode == 2) {
        this.billingRequest.exchangeRate = await this.getExchangeRateByDate(this.billingDetailForm.value.billing_date);
      }

      // set customer
      let customer = this.billingRequest.booking.customer as CustomerModel;
      await this.getMandatoryData(customer);
      await this.getShowStampBilling();
      await this.onGetVatList(customer);
      this.isShowStampBilling(customer.name);
      this.billingRequest.customerName = customer.name;
      this.billingRequest.attention = customer.contactName ? customer.contactName : "N/A";
      this.billingRequest.vatNo = customer.VATNo;
      this.billingRequest.telephone = customer.telephone1;
      this.billingRequest.email = customer.email1;
      this.billingRequest.billingTo = customer;
      this.billingRequest.customerID = customer.ID;

      // check credit term customer
      if (customer.duration > 0) {
        this.durations = customer.duration;
        this.durationsChange(this.durations);
      }

      // booking information
      this.consignee = this.billingRequest.booking.consignee != null ? this.billingRequest.booking.consignee.name : blank
      this.shipper = this.billingRequest.booking.shipperExporterSeller != null ? this.billingRequest.booking.shipperExporterSeller.name : blank
      this.pol = this.billingRequest.booking.pol != null ? this.billingRequest.booking.pol.port : blank
      this.pod = this.billingRequest.booking.pod != null ? this.billingRequest.booking.pod.port : blank
      this.commodity = this.billingRequest.booking.commodity != null ? this.billingRequest.booking.commodity : blank;
      this.etaPOD = this.billingRequest.booking.etaPOD != null ? this.datePip.formatdate(this.billingRequest.booking.etaPOD, 'dd-MMM-yyyy') : blank;
      this.etdPOL = this.billingRequest.booking.etdPOL != null ? this.datePip.formatdate(this.billingRequest.booking.etdPOL, 'dd-MMM-yyyy') : blank;
      this.demDue = this.billingRequest.booking.demDue != null ? this.datePip.formatdate(this.billingRequest.booking.demDue, 'dd-MMM-yy') : blank;
      this.detDue = this.billingRequest.booking.detDue != null ? this.datePip.formatdate(this.billingRequest.booking.detDue, 'dd-MMM-yy') : blank;
      this.term = this.billingRequest.booking.incoterm != null ? this.billingRequest.booking.incoterm.value : blank;
      this.mbl = this.billingRequest.booking.mbl != null ? this.billingRequest.booking.mbl : blank;
      this.hbl = this.billingRequest.booking.hbl != null ? this.billingRequest.booking.hbl : blank;
      this.bookingNumber = this.billingRequest.booking.bookingNumber ? this.billingRequest.booking.bookingNumber : blank;
      this.mode = this.billingRequest.booking.mode != null ? this.billingRequest.booking.mode.value : blank;
      this.modeType = this.billingRequest.booking.mode ? this.billingRequest.booking.mode.type : "";

      if (!this.mode || this.mode == blank) {
        this.matSnackbar.open("Shipping mode can't be empty, please select!", "close", {
          horizontalPosition: "end",
          verticalPosition: "top",
        });
      }

      // check shipping mode
      this.checkShippingMode = this.mode == this.land_air_export || this.mode == this.air_export ? true : false;
      // show bank account when user select shipment with TAX file
      this.billingRequest.isBankAccount = this.billingRequest.billingType.code !== 1;
      // check billing Tax set header = true other false
      this.billingRequest.isHeader = Number(this.billingRequest.booking.fileType.code) === Criterial.booking_file_type_tax;
      // for billing Non Tax set Logo = false, Tax = true
      this.billingRequest.isLogo = Number(this.billingRequest.booking.fileType.code) === Criterial.booking_file_type_tax;
      // check billing NON Tax set consignee = true other false
      this.billingRequest.isConsignee = Number(this.billingRequest.booking.fileType.code) === Criterial.booking_file_type_non_tax;
      // check not for declaration default with DE, RE
      this.billingRequest.isNotDeclaration =
        this.billingRequest.billingType?.type === "DE" ||
        this.billingRequest.billingType?.type === "DI";

      // get first clearance date
      let clearance = this.billingRequest.booking.container[0] ? this.billingRequest.booking.container[0].clearanceDate ? this.billingRequest.booking.container[0].clearanceDate : blank : blank;
      // get max delivery date
      this.containers = this.billingRequest.booking.container.filter(res => res.isActive == 1);
      let DateMax = this.containers.length > 0 ? this.containers[0].deliveryDate : blank;
      let ctnr = "";
      let containerSize = "";

      // if customer Maersk 
      // if (this.isCustomerMaersk.length > 0) {
      //   this.billingRequest.rateService.forEach(el => {
      //     const hasServiceContainer = el.serviceContainer && el.serviceContainer.length > 0;
      //     if (!hasServiceContainer) {
      //       el.quantity = this.containers.length >= 1 ? this.containers.length : 1;
      //     }
      //     let vatAmount = (Number(el.Cost) * Number(el.quantity)) * (this.billingRequest.vat / 100);
      //     el.vatAmount = vatAmount > 0 ? Number(vatAmount.toFixed(2)) : vatAmount;
      //   });
      // } else {
      //   this.billingRequest.formatTypeID = null;
      // }

      // loop container to get max delivery date
      this.containers.forEach(con => {
        ctnr = ctnr + con.containerNo + "/ "
        if (con.deliveryDate > DateMax) {
          DateMax = con.deliveryDate;
        }

        // get container size
        let conList = this.containers.filter(cl => (cl.containerSize.toLowerCase() == con.containerSize.toLowerCase()) && con.isActive == 1);
        if (conList.length > 1) {
          for (let i = 1; i < conList.length; i++) {
            conList[i].isActive = 0;
          }
        }

        if (conList.length >= 1) {
          containerSize += con.containerSize + "*" + conList.length + "/ ";
        }
      })

      // get delivery date
      let delivery: any
      if (DateMax != blank && DateMax != null) {
        let lastDateMax = new Date(DateMax)
        const currentmaxDate = new Date(DateMax).getFullYear();
        delivery = new Date(currentmaxDate, lastDateMax.getMonth(), lastDateMax.getDate());
      }

      // get container size
      this.billingRequest.containerSize = containerSize ? containerSize.slice(0, -2) : blank;
      // get container number
      this.billingRequest.container = ctnr ? ctnr.slice(0, -2) : blank;
      // set billing memo
      this.billingRequest.memo = this.mbl + ", " + this.commodity.substring(0, 20) + ", " + this.containers.length + " * CTNR" + ", " + this.billingRequest.container;
      // get clearance & delivery date
      this.billingRequest.clearance_date = clearance == blank ? blank : this.datePip.formatdate(clearance, 'dd-MMM-yyyy');
      this.billingRequest.delivery_date = delivery == undefined ? blank : this.datePip.formatdate(delivery, 'dd-MMM-yyyy');

      await this.loadRateService();
      await this.getUpdateVatAmount();
      this.getTotalBilling();
      this.onLinkDutyTaxAmount(this.billingRequest.booking.ID);
      this.onLinkCarrierTHC(this.billingRequest.booking.ID);
    }
  }

  onLinkDutyTaxAmount(id: number) {
    this.billingRequest.exchangeRate_remark = 0;
    this.billingRequest.total_remark = 0;
    if (this.billingRequest.isRemark) {
      this.dutyTaxService.getDutyTaxByBookingID(id).subscribe(res => {
        if (res.status == StatusCode.success) {
          let dutyTaxList = res.body as DutyTaxModel[];
          dutyTaxList.forEach(dutyTax => {
            if (dutyTax.dutyTaxStatusID == Criterial.dutyTax_status_submit ||
              dutyTax.dutyTaxStatusID == Criterial.dutyTax_status_approve) {
              this.billingRequest.exchangeRate_remark = Number(dutyTax.rateAmount);
              this.billingRequest.total_remark = this.billingRequest.total_remark + dutyTax.dutyTaxService.reduce((a, b) => a + Number(b.amountKH), 0);
            }
          })
          // calculate total remark
          this.onCalculateRemarkAmount();
        }
      })
    }
  }

  onLinkCarrierTHC(id: number) {
    let totalCarrierTHC = 0;
    let carrierService = "Carrier THC";
    if ((Number(this.billingRequest.booking.fileType.code) === Criterial.booking_file_type_tax && this.billingRequest.billingType?.type === "DI") ||
      (Number(this.billingRequest.booking.fileType.code) === Criterial.booking_file_type_non_tax && this.billingRequest.billingType?.type === "DE")) {
      this.thcService.getThcRequestByBookingID(id).subscribe(res => {
        if (res.status == StatusCode.success) {
          const calculatePromise = res.body.map(item => {
            let itemList = item.thcRequestcarrier.filter(el => el.serviceItemID != null);
            itemList.map(el => {
              if (el.serviceItem?.serviceName.toLowerCase().includes(carrierService.toLowerCase())) {
                totalCarrierTHC = totalCarrierTHC + Number(el.amount);
              }
            })
          })

          Promise.all(calculatePromise).then(async () => {
            if (res.body.length > 0) {
              const filterItem = new Set(this.carrierTHCItem.map(f => f.value));
              let rateItem = this.rateServiceList.find(item => filterItem.has(item.En_name));
              let service = new RateServiceModel();
              service.rateID = rateItem.ID;
              service.ratesBilling = rateItem;
              service.Cost = Number(totalCarrierTHC.toFixed(3));
              service.quantity = 1;
              service.isActive = 1;
              service.isFlexible = true;

              let isExist = this.billingRequest.rateService.filter(item => item.rateID == service.rateID);
              if (isExist.length == 0) {
                if (totalCarrierTHC > 0) {
                  this.billingRequest.rateService.push(service);
                  this.matSnackbar.open("Carrier THC is linked!", "Close", {
                    duration: 5000,
                  });
                }

              } else {
                this.billingRequest.rateService.forEach(el => {
                  if (el.rateID == rateItem.ID) {
                    el.Cost = Number(totalCarrierTHC.toFixed(3));
                  }
                })
                this.matSnackbar.open("Carrier THC amount is updated!", "Close", {
                  duration: 5000,
                });
              }
              this.getTotalBilling();
            }
          });
        }
      })
    }
  }

  getMandatoryData(customer: CustomerModel): Promise<void> {
    return new Promise(resolve => {
      if (!customer) { resolve(); return; }
      let name = "billingFormat";
      // filter billing module
      this.mandatoryData = customer.mandatoryData?.filter(el => el.module.toLowerCase().includes(this.module.toLowerCase()) && el.isActive == true) ?? [];
      // check customer Maersk
      this.isCustomerMaersk = this.mandatoryData.filter(el => el.name.toLowerCase().includes(name.toLowerCase()) && el.requiredItem == true);
      // check billing format
      this.isTruckingFormat = this.billingRequest.formatType ? this.billingRequest.formatType?.value.toLowerCase().includes(Criterial.format_trucking.toLowerCase()) : false;

      resolve();
    });
  }

  //Get Billing Deposit By File
  getBillingDeposit(CKSNFile: string | String) {
    let json = { "CKSNFile": CKSNFile.toUpperCase().trim() }
    this.billingDepositService.getBillingDepositByCKSNFile(json).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.billingRequest.deposit = 0;
        // sum amount deposit if multiple
        res.body.forEach(deposit => {
          if (deposit.amount > 0) {
            this.billingRequest.deposit += deposit.amount;
          }
        })
      }
    })
  }

  // Sum total amount billing
  getTotalBilling() {
    this.totalAmount = 0;
    this.totalVatAmount = 0;

    this.billingRequest.rateService.forEach(ele => {
      // get total amount
      this.totalAmount = this.totalAmount + (Number(ele.Cost) * Number(ele.quantity));
      // this.totalAmount = this.totalAmount > 0 ? Number(this.totalAmount.toFixed(2)) : this.totalAmount;

      if (ele.vatAmount) {
        this.totalVatAmount = this.totalVatAmount + (Number(ele.vatAmount));
        this.totalVatAmount = this.totalVatAmount > 0 ? Number(this.totalVatAmount.toFixed(2)) : this.totalVatAmount;
      }
    })
  }

  // update vat amount
  getUpdateVatAmount(): Promise<void> {
    return new Promise(resolve => {
      if (this.billingRequest.billingType != undefined &&
        this.billingRequest.billingType.type != 'CN') {
        this.billingRequest.rateService.forEach(ele => {
          if (ele.vatAmount > 0) {
            let vatAmount = (Number(ele.Cost) * Number(ele.quantity)) * (this.billingRequest.vat / 100);
            ele.vatAmount = vatAmount > 0 ? Number(vatAmount.toFixed(2)) : vatAmount;
          }
        });
      }
      resolve();
    });
  }

  rowSelected = new RateServiceModel();
  onEditEven(row: RateServiceModel) {
    if (this.isSave) {
      this.isSave = false
      this.rateSelected = false
      this.loadRateService();

      if (this.rowSelected == undefined) {
        this.rowSelected = row
      }

      if (this.rowSelected == row) {
        this.rowSelected.editing = true
      }
      else {
        this.rowSelected.editing = false
        row.editing = true
        this.rowSelected = row
      }
    }
  }

  async onEnter(row: RateServiceModel) {
    let status = this.onSaveValidation(row);
    if (status) {
      this.isSave = true
      this.rateSelected = true
      if (this.rowSelected == undefined) {
        this.rowSelected = row
      }

      if (this.rowSelected == row) {
        this.rowSelected.editing = true
        row.editing = false

        // service item no vatAmount
        if (this.billingRequest.billingType.typeCode == 1) {
          row.vatAmount = 0;
        }

        this.rowSelected = row
      }
      else {
        this.rowSelected.editing = false
      }

      await this.getUpdateVatAmount();
      this.loadRateService();
      this.getTotalBilling();
    }
  }

  // save,enter validation
  onSaveValidation(row) {
    let status = true;
    // let isExist = this.rowSelectect.rateID != undefined ? this.billingRequest.rateService.filter(bill => bill.rateID == this.rowSelectect.rateID) : "";
    // if (isExist.length > 1) {
    //   status = false
    //   this.matSnackbar.open("Data is existing!", "Invalid", {
    //     duration: 4000,
    //   });
    // }

    if (row.ratesBilling.ID == undefined) {
      status = false
      this.matSnackbar.open("Please select service item!", "invalid", {
        duration: 4000,
      });
    }

    if (row.Cost == null) {
      row.Cost = 0;
    }

    if (row.vatAmount == null) {
      row.vatAmount = 0;
    }

    if (row.quantity == null) {
      row.quantity = 0;
    }

    return status;
  }

  //#region validate VAT amount add
  onValidateVatAmountItem() {
    // check oversea charge
    let main_service = this.rateItem.ratesBilling ? this.rateItem.ratesBilling.main_service != null ? this.rateItem.ratesBilling.main_service.toUpperCase().trim() : "" : "";
    let typeCode = this.billingRequest.billingType ? this.billingRequest.billingType.typeCode : "";
    // service item vatAmount
    if ((typeCode != 1) && (main_service != "OVERSEA SERVICES" && main_service != "FREIGHT")) {
      this.vatAmount = this.Cost * this.qty * (this.vatSelection / 100);
      // format vat amount
      this.vatAmount = this.vatAmount > 0 ? Number(this.vatAmount.toFixed(2)) : this.vatAmount;
    }
  }

  // calculate vat amount
  onCalculateVatAmount(vat: number) {
    this.vatSelection = vat;
    this.onValidateVatAmountItem();
  }

  //#region validate VAT amount
  onValidateVatAmount(row) {
    let vatAmount = (Number(row.Cost) * Number(row.quantity)) * (this.billingRequest.vat / 100);
    row.vatAmount = vatAmount > 0 ? Number(vatAmount.toFixed(2)) : vatAmount;
  }

  // onCellClick(row: RateServiceModel) {
  //   if (this.rowSelectect.rateID != undefined) {
  //     let status = this.onServiceValidation(this.rowSelectect);

  //     if (status) {
  //       if (this.ratesBilling != undefined) {
  //         this.rateSelected = true
  //         this.loadRateService()
  //       }

  //       this.isSave = false
  //       this.billingRequest.rateService.filter(el => {
  //         if (el.rateID != row.rateID) {
  //           this.isSave = true
  //           el.editing = false
  //         }
  //       })

  //       this.getTotalBilling()
  //     }
  //   }
  // }

  // onSelectValidation() {
  //   let status = true;
  //   // let isExist = this.rowSelectect.rateID != undefined ? this.billingRequest.rateService.filter(bill => bill.rateID == this.rowSelectect.rateID) : "";

  //   // if (isExist.length > 1) {
  //   //   status = false
  //   //   this.matSnackbar.open("Data is existing!", "Invalid", {
  //   //     duration: 4000,
  //   //   });
  //   // }

  //   if (this.rowSelectect.rateID == undefined) {
  //     status = false
  //   }

  //   return status;
  // }

  //#region add billing service item
  onAddRateService() {
    if (this.rateItem.rateID != undefined) {
      let service = new RateServiceModel();
      service.rateID = this.rateItem.rateID;
      service.Description = this.billingDetailForm.value.description;
      service.ratesBilling = this.rateItem.ratesBilling;
      service.Cost = this.Cost;
      service.isActive = 1;
      service.isFlexible = true;

      // Auto-attach all containers and derive quantity — Maersk customers only
      if (this.isMaerskTrucking && this.containers?.length > 0) {
        service.serviceContainer = this.containers.map(c => ({
          containerID: c.ID,
          isActive: 1,
          createdDate: new Date(),
          container: c,
        } as ServiceContainerModel));
        service.quantity = this.containers.length;
      } else {
        service.serviceContainer = [];
        service.quantity = this.qty;
      }
      service.vatAmount = Number(((service.Cost * service.quantity) * (this.billingRequest.vat / 100)).toFixed(2));

      // service item no vatAmount
      if (this.billingRequest.billingType.typeCode == 1) {
        service.vatAmount = 0;
      }

      if (this.billingRequest.billingType.type == "CRN") {
        service.Cost = - Number(this.Cost)
      }

      let status = this.onServiceValidation(service);
      if (status) {
        this.billingRequest.rateService.push(service)
        this.getTotalBilling()
        this.matSnackbar.open("Success", "success", {
          duration: 4000,
        });

        // ============Clear input data==============
        this.Description = ""
        this.qty = 1
        this.Cost = 0
        this.vatAmount = 0
      }

    } else {
      this.matSnackbar.open("Please select service item!", "invalid", {
        duration: 4000,
      });
    }
  }

  onServiceValidation(service: RateServiceModel) {
    let status = true;
    let serviceName = service.ratesBilling.En_name;
    // check service KHR (duty tax item)
    let isDutyTaxService = this.serviceKHRList.filter(service => (service.value).toLowerCase().includes(serviceName.toLowerCase()));
    // check service duty tax 
    if (isDutyTaxService.length > 0 && (service.Cost != Number(this.tax_due_balance_USD.toFixed(2))) && this.billingRequest.isRemark) {
      status = false;
      this.matSnackbar.open("Service rate not match tax due balance USD!", "Invalid", {
        duration: 4000,
      });
    }

    if (service.Cost == null) {
      service.Cost = 0;
    }

    if (service.vatAmount == null) {
      service.vatAmount = 0;
    }

    if (service.quantity == null) {
      service.quantity = 0;
    }

    return status;
  }

  onClick_deleteService(element: RateServiceModel) {
    let indexArray = this.billingRequest.rateService.indexOf(element)

    if (this.billingRequest.rateService[indexArray].ID == undefined) {
      this.billingRequest.rateService.splice(indexArray, 1)
      this.matSnackbar.open("Deleted", "success", {
        duration: 4000,
      });
    }
    else {
      this.billingRequest.rateService[indexArray].isActive = 0
      this.billingRequest.rateService = this.billingRequest.rateService.filter(res => res.isActive == 1)
      this.matSnackbar.open("Deleted", "success", {
        duration: 4000,
      });
    }

    this.getTotalBilling();

  }

  //on load rate service
  loadRateService(): Promise<void> {
    return new Promise(async resolve => {
      this.rateServiceList = [];
      this.rateService.getAllListRateservice().subscribe(res => {
        if (res.status == StatusCode.success && res.body.length > 0) {
          res.body.forEach(service => {
            if (service.serviceMode && this.modeType) {
              if (service.serviceMode.type.toLocaleLowerCase() == this.modeType.toLocaleLowerCase()) {
                let existing = this.rateServiceList.filter(ex => ex.ID == service.ID);
                if (existing.length == 0) {
                  this.rateServiceList.push(service);
                }
              }
            }
          })

          // short service item by billing type RE and CRN
          let billType = this.billingRequest.billingType ? this.billingRequest.billingType.type : "";
          if (billType == "RE" || billType == "CR") {
            this.rateServiceList = this.rateServiceList.filter(service => service.main_service == "REIMBURSEMENT");
          }

          if (this.rateSelected) {
            this.filterRate = this.billingDetailForm.get('rateName').valueChanges.pipe(
              startWith(''),
              map(value => typeof value === 'string' ? value : value ? value.name : ''),
              map(name => name ? this.onfilterRateService(name) : this.rateServiceList.slice())
            )
          } else {
            this.filterRate = this.billingDetailForm.get('rateNameEdit').valueChanges.pipe(
              startWith(''),
              map(value => typeof value === 'string' ? value : value ? value.name : ''),
              map(name => name ? this.onfilterRateService(name) : this.rateServiceList.slice())
            )
          }

          resolve();
        } else {
          resolve();
        }
      })
    });
  }

  onfilterRateService(val: string): BillingRateModel[] { return this.rateServiceList.filter(rate => (rate.Kh_name + "" + rate.En_name).toLowerCase().includes(val.toLowerCase())) }
  displayFnRate(rate: BillingRateModel) { return rate ? rate.Kh_name + " - " + rate.En_name : undefined; }

  // select service item
  onSelectionServiceChanged(event: any, row: any) {
    if (event.option.value) {
      this.rateItem.ratesBilling = event.option.value;
      this.rateItem.rateID = this.rateItem.ratesBilling.ID;
      row.isFlexible == null ? "" : row.isFlexible = true;
      let serviceName = this.rateItem.ratesBilling.En_name;
      // check service KHR (duty tax item)
      let isDutyTaxService = this.serviceKHRList.filter(service => (service.value).toLowerCase().includes(serviceName.toLowerCase()));
      // if customer Maersk 
      if (this.isCustomerMaersk.length > 0) {
        this.qty = this.containers.length > 0 ? this.containers.length : 1;
      }

      if (row.Cost == undefined) {
        if (this.billingRequest.billingType.type == "CRN") {
          this.Cost = - Number(this.rateItem.ratesBilling.Cost);
        } else {
          // set cost to tax due balance USD
          if (isDutyTaxService.length > 0) {
            this.Cost = Number(this.tax_due_balance_USD.toFixed(2));
          } else {
            this.Cost = this.rateItem.ratesBilling.Cost;
          }
        }
      } else {
        if (this.billingRequest.billingType.type == "CRN") {
          row.Cost = - Number(this.rateItem.ratesBilling.Cost);
        } else {
          // set cost to tax due balance USD
          if (isDutyTaxService.length > 0) {
            row.Cost = Number(this.tax_due_balance_USD.toFixed(2));
          } else {
            row.Cost = this.rateItem.ratesBilling.Cost;
          }
        }
        row.rateID = this.rateItem.ratesBilling.ID;
      }
    }
  }

  // ====================Get Invoice number============
  async onGetInvoice() {
    let newDate = this.datePip.formatdate(new Date(), 'yyyy-MM-dd hh:mm aa');
    this.billingRequest.invoice_date = newDate;
    this.billingRequest.modify_date = newDate;
    this.billingRequest.billing_date = new Date();
    this.billingDetailForm.get("billing_date").setValue(new Date());
    this.getValidateBillingDate(newDate);
    this.durationsChange(this.durations);
    if (this.billingRequest.billingType.typeCode == 2) {
      this.billingRequest.exchangeRate = await this.getExchangeRateByDate(newDate);
    }

    let title = "Are you sure to Get Invoice Number?";
    swal({
      title: title,
      text: "You won't be able to revert this!",
      type: 'warning',
      showCancelButton: true,
      confirmButtonClass: 'btn btn-info',
      cancelButtonClass: 'btn btn-default',
      confirmButtonText: 'Yes',
      buttonsStyling: false

    }).then((result) => {
      if (result.value) {

        if (this.billingRequest.invoiceNumber == "" || this.billingRequest.invoiceNumber == undefined) {
          this.billingRequest.invoiceNumber = this.billingRequest.billingType.type
        }

        this.billingService.getBillingInvoice(this.billingRequest).subscribe(res => {
          if (res.status == StatusCode.success) {
            this.billingRequest.invoiceNumber = res.body[0].invoiceNumber;
            this.matSnackbar.open(res.status, res.status, {
              duration: 3000,
            });

          } else {
            this.matSnackbar.open(res.body[0], res.status, {
              duration: 3000,
            });
          }
        })
      }
    })
  }

  // on change bank account
  onChangeBankAccount(event: any) {
    let selectedID = event.value;
    this.billingRequest.bankAccount = this.bankAccountList.find(bank => bank.ID == selectedID);
  }

  // click print billing
  onClickPrint() {
    this.billingRequest.isDownload = false;
    if (this.billingRequest.booking == null) {
      this.matSnackbar.open("Could not print with blank booking number!", "Invalid", {
        duration: 4000
      });
    } else {
      this.print_page();
    }

  }

  //click download billing
  onClickDownload() {
    this.billingRequest.isDownload = true;
    this.print_page();
  }

  // On Print Page method
  async print_page() {
    const customerName = this.billingRequest.billingTo ? this.billingRequest.billingTo.name : this.billingRequest.customerName;
    const deliveryPlace = this.showDeliveryPlaceList.filter(ele => ele.value.toLowerCase().includes(customerName.toLowerCase()));
    const invoiceBilling = this.showInvoiceBillingList.filter(ele => ele.value.toLowerCase().includes(customerName.toLowerCase()));
    await this.getMandatoryData(this.billingRequest.billingTo);
    const status = this.billingRequest.billingType.value.trim();

    this.billingRequest.isDeliveryPlace = deliveryPlace.length > 0;
    this.billingRequest.isInvoiceBilling = invoiceBilling.length > 0;

    if (this.isTruckingFormat && this.isCustomerMaersk.length > 0) {
      this.printBillingService.onPrintBillingMaersk(this.billingRequest, 1);

    } else if (status == Criterial.billing_type_taxinvoice) {
      this.printBillingService.onPrintBillingTaxinvoice(this.billingRequest, 1);

    } else if (status == Criterial.billing_type_debitnot) {
      this.printBillingService.onPrintBillingDebitnot(this.billingRequest, 1);

    } else if (status == Criterial.billing_type_reimbursement) {
      this.printBillingService.onPrintBillingReimbusement(this.billingRequest, 1);

    } else if (status == Criterial.billing_type_creditnote) {
      this.printBillingService.onPrintBillingCreditnote(this.billingRequest, 1);

    } else if (status == Criterial.billing_type_creditnotetax) {
      this.printBillingService.onPrintBillingCreditnotetax(this.billingRequest, 1);

    } else if (status == Criterial.billing_type_creditnotereimbusment) {
      this.printBillingService.onPrintBillingCriditnotereimbusement(this.billingRequest, 1);
    }
  }

  //#region On Click Save Billing Request
  async onClickSaveBilling() {
    this.getBillingStatus();
    this.message = "";
    let billing_date = this.billingDetailForm.value.billing_date;
    let exchangeRate = await this.getExchangeRateByDate(billing_date);
    let date = new Date(billing_date);
    let day = date.getDay();
    let isWeekend = [6, 0].includes(day);

    if ((this.billingRequest.billingType.typeCode == 2 && this.billingRequest.billingType.type != "CN") &&
      (this.billingRequest.billingStatusID == Criterial.billing_status_draft ||
        this.billingRequest.billingStatusID == Criterial.billing_status_submitted) &&
      !isWeekend) {
      if (exchangeRate == this.billingRequest.exchangeRate) {
        this.onSaveBilling();
      } else {
        this.billingRequest.exchangeRate = exchangeRate;
        this.message = "Your exchange rate was updated based on the billing date!";
        this.onSaveBilling();

      }

    } else {
      this.onSaveBilling();
    }
  }

  // On Save Billing Request
  async onSaveBilling() {
    await this.getMandatoryData(this.billingRequest.billingTo);
    this.getTotalBilling();
    let billing = new BillingModuleRequest();
    let user = this.session.getLoginSession() as UserModel;
    let billForm = this.billingDetailForm.value;
    let newDate = this.datePip.formatdate(new Date(), 'yyyy-MM-dd hh:mm aa');

    billing.CKSNFile = this.billingRequest.CKSNFile
    billing.bookingID = this.billingRequest.bookingID
    billing.booking = this.billingRequest.booking
    billing.ID = this.billingRequest.ID;
    billing.operationID = this.billingRequest.operationID;
    billing.rateService = this.billingRequest.rateService;
    billing.billingTypeID = this.billingRequest.billingTypeID
    billing.billingStatusID = this.billingRequest.billingStatusID
    billing.customerID = this.billingRequest.customerID
    billing.totalAmount = this.totalAmount;
    billing.grandTotal = this.totalAmount + this.totalVatAmount;
    billing.billingType = this.billingRequest.billingType
    billing.invoiceNumber = this.billingRequest.invoiceNumber
    billing.remark = this.billingRequest.remark
    billing.vat = this.billingRequest.vat
    billing.exchangeRate = this.billingRequest.exchangeRate
    billing.deposit = this.billingRequest.deposit
    billing.quotNo = this.billingRequest.quotNo
    billing.jobNumber = this.billingRequest.jobNumber
    billing.incNumber = this.billingRequest.incNumber
    billing.isLogo = this.billingRequest.isLogo
    billing.isHeader = this.billingRequest.isHeader
    billing.container = this.billingRequest.container
    billing.containerSize = this.billingRequest.containerSize;
    billing.exchangeRate_remark = this.billingRequest.exchangeRate_remark
    billing.total_remark = this.billingRequest.total_remark
    billing.balance_remark = this.billingRequest.balance_remark
    billing.tax_paid_remark = this.billingRequest.tax_paid_remark
    billing.isRemark = this.billingRequest.isRemark
    billing.bankAccountID = this.billingRequest.bankAccountID
    billing.isBankAccount = this.billingRequest.isBankAccount
    billing.remarkType = this.billingRequest.remarkType
    billing.isFooter = this.billingRequest.isFooter
    billing.reference = this.billingRequest.reference
    billing.isConsignee = this.billingRequest.isConsignee
    billing.numOfReject = this.billingRequest.numOfReject
    billing.title = this.billingRequest.title
    billing.isNotDeclaration = this.billingRequest.isNotDeclaration
    billing.memo = this.billingRequest.memo
    billing.clearance_date = this.billingRequest.clearance_date;
    billing.delivery_date = this.billingRequest.delivery_date;
    billing.billing_date = new Date(billForm.billing_date);
    billing.due_date = new Date(billForm.due_date);
    billing.isActive = 1;
    billing.modify_date = newDate;
    billing.lastmodify_by = user.lastName.toUpperCase() + " " + user.firstName[0].toUpperCase() + user.firstName.substring(1).toLowerCase();
    billing.customerName = this.billingRequest.customerName;
    billing.attention = this.billingRequest.attention;
    billing.vatNo = this.billingRequest.vatNo;
    billing.telephone = this.billingRequest.telephone;
    billing.email = this.billingRequest.email;
    billing.isStamp = this.billingRequest.isStamp;
    billing.formatTypeID = this.billingRequest.formatTypeID;

    // check type code of billing no Vat
    if (this.billingRequest.billingType.typeCode == 1 && !this.isTruckingFormat) {
      billing.exchangeRate = 0;
      billing.vat = 0;
    }

    if (billing.billingStatusID == Criterial.billing_status_draft) {
      if (this.isEdit == "0") {
        // type = start billing invoice number. ex: CRN,DE,CKS,RE,CR,CN
        billing.invoiceNumber = this.billingRequest.billingType.type
      }
    }

    if (billing.billingStatusID == Criterial.billing_status_submitted) {
      billing.submitDate = newDate;
      billing.invoice_date = newDate;

      if (billing.invoiceNumber == "" || billing.invoiceNumber == undefined) {
        billing.invoiceNumber = this.billingRequest.billingType.type // type = start billing invoice number. ex: CRN,DE,CKS,RE,CR,CN
      }
    }
    else {
      if (this.billingRequest.submitDate == undefined) {
        billing.submitDate = undefined;
      } else {
        billing.submitDate = this.datePip.formatdate(this.billingRequest.submitDate, 'yyyy-MM-dd hh:mm aa');
      }
    }

    if (billing.billingStatusID == Criterial.billing_status_approved) {
      billing.approveID = user.ID
      billing.approve_date = newDate

      // type = start billing invoice number. ex: CRN,DE,CKS,RE,CR,CN
      if (billing.invoiceNumber == "" || billing.invoiceNumber == undefined) {
        billing.invoiceNumber = this.billingRequest.billingType.type;
      }
    }

    let completeNum = 0;
    if (billing.billingStatusID == Criterial.billing_status_completed) {
      completeNum++;
      billing.completeID = user.ID;
      billing.complete_date = newDate;
      billing.completedNumber = this.billingRequest.completedNumber + completeNum;
    }

    let num = 0;
    if (billing.billingStatusID == Criterial.billing_status_reject) {
      num++
      billing.numOfReject = this.billingRequest.numOfReject + num;
    }

    // break circular reference: booking.billing[] → billingRequest → booking
    if (billing.booking?.billing) {
      billing.booking = { ...billing.booking, billing: undefined };
    }

    let status = this.validateBillingData(billing);
    if (status) {
      let title = "Are you sure to " + this.billingStatus + " ?"
      let text = "You won't be able to revert this!";
      let textStyle = this.message ? '<p style="color: #ff5722;">' + this.message + '</p>' : text;

      swal({
        title: title,
        html: textStyle,
        type: 'warning',
        showCancelButton: true,
        confirmButtonClass: 'btn btn-info',
        cancelButtonClass: 'btn btn-default',
        confirmButtonText: 'Yes',
        buttonsStyling: false

      }).then((result) => {
        if (result.value) {
          this.isSaving = true;
          this.billingService.saveBillingRequest(billing).subscribe({
            next: (res) => {
              // console.log(res);
              this.isSaving = false;
              if (res.status == StatusCode.success) {
                this.isSaving = false;
                this.matSnackbar.open(res.status, res.status, { duration: 3000 });
                this.billingSaved.emit(billing);

                // download billing as PDF
                if (billing.billingStatusID == Criterial.billing_status_completed) {
                  this.onClickDownload();
                } else {
                  //reload page to update info
                  // window.location.reload();
                }

              } else {
                this.matSnackbar.open(res.body[0].toString(), res.status, { duration: 4000 });
              }
            },
            error: (err) => {
              this.isSaving = false;
              console.log(err);
              this.matSnackbar.open('Failed to create invoice!', 'Close');
            }
          })
        }
      }).catch(swal.noop)
    }
  }

  //On Validation Billing
  validateBillingData(billing: BillingModuleRequest) {
    let status = true;
    let billing_date = this.datePip.formatdate(billing.billing_date, "yyyy-MM-dd");
    let due_date = this.datePip.formatdate(billing.due_date, "yyyy-MM-dd");
    let billType = this.billingRequest.billingType ? this.billingRequest.billingType.type : "";
    let currentDate = new Date();
    let currentMonth = currentDate.getMonth();
    let currentYear = currentDate.getFullYear();

    let billingDate = new Date(billing_date);
    let billingMonth = billingDate.getMonth();
    let billingYear = billingDate.getFullYear();

    if ((billType == "CN" || billType == "CR" || billType == "CRN") && (billing.reference == null || billing.reference == "")) {
      status = false;
      this.matSnackbar.open("Please add reference of Invoice number", "invalid", {
        duration: 3000,
      });
    }

    if (due_date < billing_date) {
      status = false;
      this.matSnackbar.open("Due Date must be grater than billing date", "invalid", {
        duration: 3000,
      });
    }

    if (due_date == null) {
      status = false;
      this.matSnackbar.open("Due Date can't be empty", "invalid", {
        duration: 3000,
      });
    }

    if (billing.rateService.length <= 0) {
      status = false;
      this.matSnackbar.open("Please add rate service!", "invalid", {
        duration: 3000,
      });
    }

    if (billing.CKSNFile == undefined || billing.bookingID == undefined) {
      status = false;
      this.matSnackbar.open("CKSNFile can't be null!", "invalid", {
        duration: 3000,
      });
    }

    if (billing.billingStatusID == undefined) {
      status = false;
      this.matSnackbar.open("Billing Status is Null!", "invalid", {
        duration: 3000,
      });
    }

    if (billing.quotNo < 0) {
      status = false;
      this.matSnackbar.open("Quot Number Can not smaller than 0", "invalid", {
        duration: 3000,
      });
    }

    if (billing.billingStatusID == Criterial.billing_status_reject && (billing.remark == "" || billing.remark == null)) {
      status = false;
      this.matSnackbar.open("Please input remark!", "invalid", {
        duration: 3000,
      });
    }

    if (!this.isSave) {
      status = false;
      this.matSnackbar.open("Please save service item!", "invalid", {
        duration: 3000,
      });
    }

    if (billing.customerID == undefined) {
      status = false;
      this.matSnackbar.open("Customer can't be empty!", "invalid", {
        duration: 3000,
      });
    }

    if (billing.exchangeRate <= 0 && billing.billingType.typeCode == 2) {
      status = false;
      this.matSnackbar.open("Exchange Rate can't be zero!", "invalid", {
        duration: 3000,
      });
    }

    if (billing.billingStatusID == Criterial.billing_status_submitted ||
      billing.billingStatusID == Criterial.billing_status_draft) {
      billing.booking.container.forEach(con => {
        if (con.pickUpDate == null) {
          status = false;
          this.matSnackbar.open("Pick up date couldn't be empty!", "invalid", {
            duration: 3000,
          });
        }
      })

      if (!this.billingDetailForm.get("telephone")?.valid) {
        status = false;
        this.matSnackbar.open("Telephone invalid!", "invalid", {
          duration: 3000,
        });
      }
    }

    // check billing date and current date equal or not (DE and CRN only)
    if ((billing.billingStatusID == Criterial.billing_status_submitted || billing.billingStatusID == Criterial.billing_status_approved) &&
      !this.checkInvoiceNumber && billing.billingType.code == 1 && currentYear === billingYear && currentMonth > billingMonth) {
      status = false;
      this.matSnackbar.open("Billing month must be equal current month", "invalid", {
        duration: 3000,
      });
    }

    return status;
  }

  onClick_BtnStatus(billingStatus) {
    this.billingStatus = billingStatus
    this.onClickSaveBilling();
  }

  getBillingStatus() {
    if (this.billingStatus == Criterial.status_draft) {
      this.billingRequest.billingStatusID = Criterial.billing_status_draft
    }
    else if (this.billingStatus == Criterial.status_reject) {
      this.billingRequest.billingStatusID = Criterial.billing_status_reject
    }
    else if (this.billingStatus == Criterial.status_submit) {
      this.billingRequest.billingStatusID = Criterial.billing_status_submitted
    }
    else if (this.billingStatus == Criterial.status_approve) {
      this.billingRequest.billingStatusID = Criterial.billing_status_approved
    }
    else if (this.billingStatus == Criterial.status_complete) {
      this.billingRequest.billingStatusID = Criterial.billing_status_completed
    }

    return this.billingStatus;
  }

  // update Job Number 
  onUpdateJobNumber() {
    swal({
      title: "Are you sure to update Job Number?",
      text: "You won't be able to revert this!",
      type: 'warning',
      showCancelButton: true,
      confirmButtonClass: 'btn btn-info',
      cancelButtonClass: 'btn btn-default',
      confirmButtonText: 'Yes',
      buttonsStyling: false
    }).then((result) => {
      if (result.value) {
        let json = { "ID": this.billingRequest.ID, "jobNumber": this.billingRequest.jobNumber }
        this.isSaving = true;
        this.billingService.onUpdateJobNumber(json).subscribe(res => {
          if (res.status == StatusCode.success) {
            this.isSaving = false;
            this.matSnackbar.open(res.status, res.status, {
              duration: 3000,
            });
          } else {
            this.isSaving = false;
            this.matSnackbar.open(res.body[0].toString(), res.status, { duration: 4000 });
          }
        })
      }
    })
  }

  // change billing type
  onChangeBillType(event?: MouseEvent) {
    (event?.target as HTMLElement)?.blur();
    let fileTypeCode = this.billingRequest.booking?.fileType ? this.billingRequest.booking.fileType.code : null;
    let fileType = this.billingRequest.booking?.fileType ? " - " + this.billingRequest.booking.fileType.value : "";
    let billTypeID = this.billingRequest.billingTypeID;
    const dialogRef = this.dialog.open(BillingTypeDialogComponent, {
      width: '400px',
      data: {
        "message": "Are you sure to change Bill Type?",
        "title": "Change Billing Type" + fileType,
        "fileTypeCode": fileTypeCode,
        "billTypeID": billTypeID
      }
    });
    dialogRef.afterClosed().subscribe(result => {
      if (result != undefined) {
        if (result.id == 1) {
          this.billingRequest.billingTypeID = result.billingType.ID;
          this.billingRequest.billingType = result.billingType;

          let typeCode = this.billingRequest.billingType ? this.billingRequest.billingType.typeCode : "";
          if (typeCode == 1) {
            this.billingRequest.vat = 0;
            this.billingRequest.rateService.forEach(service => { service.vatAmount = 0 });

          } else {
            this.billingRequest.vat = 10;
            this.billingRequest.rateService.forEach(service => {
              let vatAmount = (Number(service.Cost) * Number(service.quantity)) * (this.billingRequest.vat / 100);
              service.vatAmount = vatAmount > 0 ? Number(vatAmount.toFixed(2)) : vatAmount;
            });
          }

          this.getTotalBilling();
        }
      }
    })
  }

  // check if have number 
  hasNumber(myString: any) {
    return /\d/.test(myString);
  }

  // get list selection
  async onGetVatList(customer: CustomerModel): Promise<void> {
    if (!customer) { return; }
    let vatNo = { "value": customer.VATNo };
    let vatNo2 = { "value": customer.VATNo2 };
    this.vatNoList = [];

    if (customer.VATNo) {
      this.vatNoList.push(vatNo);
    }

    if (customer.VATNo2) {
      this.vatNoList.push(vatNo2);
    }
  }

  // copy text
  copyText(text: string) {
    if (text) {
      this.clipboard.copy(text);
      this.matSnackbar.open("Copied", "Success", { duration: 3000 });
    }
  }

  formatAmount() {
    this.billingRequest.deposit = Number.parseFloat((this.billingRequest.deposit || 0).toFixed(2));
  }

  onAmountBlur() {
    this.isFocused = false;
    this.formatAmount();
  }

  // get previous month invoice
  async onGetPreviousMonthInvoice() {
    let newDate = this.datePip.formatdate(new Date(), 'yyyy-MM-dd hh:mm aa');
    this.billingRequest.invoice_date = newDate;
    this.billingRequest.modify_date = newDate;
    this.billingRequest.lastmodify_by = this.user.lastName.toUpperCase() + " " + this.user.firstName[0].toUpperCase() + this.user.firstName.substring(1).toLowerCase();
    this.billingRequest.billing_date = this.billingDetailForm.value.billing_date;

    let title = "Are you sure to Get Previous Month Invoice?";
    swal({
      title: title,
      text: "You won't be able to revert this!",
      type: 'warning',
      showCancelButton: true,
      confirmButtonClass: 'btn btn-info',
      cancelButtonClass: 'btn btn-default',
      confirmButtonText: 'Yes',
      buttonsStyling: false
    }).then((result) => {
      if (result.value) {
        this.billingService.getBillingPreviousMonthInvoice(this.billingRequest).subscribe(res => {
          if (res.status == StatusCode.success) {
            this.billingRequest.invoiceNumber = res.body[0].invoiceNumber;
            this.matSnackbar.open(res.status, res.status, {
              duration: 4000,
            });

          } else {
            this.matSnackbar.open(res.body[0], res.status, {
              duration: 4000,
            });
          }
        })
      }
    })
  }

  // check is not previous month
  isPreviousInvoice() {
    let status = true;
    let date = new Date();
    let billing_date = new Date(this.billingDetailForm.value.billing_date);

    let yearDiff = date.getFullYear() - billing_date.getFullYear();
    let monthDiff = date.getMonth() - billing_date.getMonth();

    if (yearDiff == 0 && monthDiff != 1) {
      status = false;
    }

    if (yearDiff != 0) {
      status = false;
    }

    return status;
  }

  // on change format type
  async onChangeFormatType(event: any) {
    let selectedID = event.value;
    this.billingRequest.formatType = this.billingFormatList.find(type => type.ID == selectedID);
    this.getMandatoryData(this.billingRequest.billingTo);

    this.billingRequest.exchangeRate = 0;
    if (this.billingRequest.formatType.value.toLowerCase().includes("trucking") || this.billingRequest.billingType?.typeCode == 2) {
      this.billingRequest.exchangeRate = await this.getExchangeRateByDate(this.billingDetailForm.value.billing_date);
    }
  }

  getActiveContainerCount(service: RateServiceModel): number {
    return service.serviceContainer?.filter(sc => sc.isActive === 1)?.length || 0;
  }

  onMultipleContainer(service: RateServiceModel, event: MouseEvent) {
    if (this.activeContainerOverlay) {
      this.activeContainerOverlay.dispose();
      this.activeContainerOverlay = null;
    }

    const triggerEl = event.currentTarget as HTMLElement;
    const positionStrategy = this.overlay.position()
      .flexibleConnectedTo(triggerEl)
      .withPositions([
        { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', offsetY: -8 },
        { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 8 },
      ]);

    const overlayRef = this.overlay.create({
      positionStrategy,
      scrollStrategy: this.overlay.scrollStrategies.reposition(),
      hasBackdrop: true,
      backdropClass: 'cdk-overlay-transparent-backdrop',
    });
    this.activeContainerOverlay = overlayRef;

    const injector = Injector.create({
      providers: [
        {
          provide: CONTAINER_OVERLAY_DATA,
          useValue: { title: 'Product/Service', service, serviceContainer: service.serviceContainer, containers: this.containers }
        },
        { provide: OverlayRef, useValue: overlayRef },
      ],
      parent: this.injector,
    });

    const portal = new ComponentPortal(BillingContainerDialogComponent, this.viewContainerRef, injector);
    const componentRef = overlayRef.attach(portal);

    overlayRef.backdropClick().subscribe(() => overlayRef.dispose());
    componentRef.instance.saved.subscribe((result) => {
      service.serviceContainer = result;
      const activeCount = result.filter(sc => sc.isActive === 1).length;
      service.quantity = activeCount > 0 ? activeCount : 1;
      service.vatAmount = Number(((service.Cost * service.quantity) * (this.billingRequest.vat / 100)).toFixed(2));
    });
  }

  private formatUserName(user: UserModel): string {
    const last = user.lastName.toUpperCase();
    const first = user.firstName[0].toUpperCase() + user.firstName.substring(1).toLowerCase();
    return `${last} ${first}`;
  }

  

}
