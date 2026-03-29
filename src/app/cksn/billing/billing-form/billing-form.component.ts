import { Component, ElementRef, HostListener, Injector, OnInit, OnDestroy, ViewChild, AfterViewInit, ViewContainerRef } from '@angular/core';
import { Observable, Subject, of, from } from 'rxjs';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatDialog } from '@angular/material/dialog';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { startWith, map, debounceTime, take, takeUntil, switchMap, distinctUntilChanged, catchError, tap } from 'rxjs/operators';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { SessionManagement } from 'src/app/utilities/session_management';
import { Permission } from 'src/app/model/permission.model';
import { UserModel } from 'src/app/model/user.model';
import { Criterial } from 'src/app/services/predata/criterial';
import { BookingModel } from 'src/app/model/booking.model';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import { BookingService } from 'src/app/services/booking/booking.service';
import { PredataService } from 'src/app/services/predata/predata.service';
import { RateServiceModel } from 'src/app/model/rate_service.model';
import { ServiceContainerModel } from 'src/app/model/billing_service_container.model';
import { BillingModuleRequest } from 'src/app/model/billing.model';
import { BillingRateModel } from 'src/app/model/rate_list.model';
import { BillingService } from 'src/app/services/billing/billing.service';
import { ExchangeRateService } from 'src/app/services/exchange_rate/exchange_rate.service';
import { BillingPrintPageService } from '../../print-page-component/billing-print-page';
import { BillingDepositService } from 'src/app/services/billing/billing_deposit.service';
import { ExchangeRateHistoryService } from 'src/app/services/exchange_rate/exchange_rate_history.service';
import { ServiceBilling } from 'src/app/services/service_billing/service_billing.service';
import { BankAccountService } from 'src/app/services/bank_account/bank_account.service';
import { BankAccountModel } from 'src/app/model/bank_account.model';
import { CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { CustomerModel } from 'src/app/model/customer.model';
import { CustomerService } from 'src/app/services/customer/customer.service';
import { COMMA, ENTER } from '@angular/cdk/keycodes';
import { SubBookingModel } from 'src/app/model/sub_booking.model';
import { BillingTypeDialogComponent } from './billing-type-dialog/billing-type-dialog.component';
import { ExpenseOperationModulRequest } from 'src/app/model/expenst_operation.model';
import { ExpenseRequest } from 'src/app/services/expenseoperation/expense.service';
import { GroupService } from 'src/app/services/group/group.service';
import { Clipboard } from '@angular/cdk/clipboard';
import { MandatoryCustomerModel } from 'src/app/model/mandatory_customer.model';
import { ContainerModel } from 'src/app/model/container.model';
import { PreData } from 'src/app/model/pre.data';
import swal from 'sweetalert2';
import { DutyTaxService } from 'src/app/services/duty_tax/duty_tax.service';
import { ThcRequestExpenseService } from 'src/app/services/thcrequest_expense/thcrequest.service';
import { DutyTaxModel } from 'src/app/model/duty_tax.model';
import { JWTHelper } from 'src/app/utilities/jwt';
import { environment_portal } from "src/environments/environment-portal.uat"
import { UserService } from 'src/app/services/user/user.service';
import { PartnerPortalService } from 'src/app/services/partnerPortal/partnerPortal.service';
import { PartnerPortalModel } from 'src/app/model/partnerPortal.model';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';
import { BillingContainerDialogComponent, CONTAINER_OVERLAY_DATA } from './billing-container-dialog/billing-container-dialog.component';
import { Overlay, OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import { BaseComponent } from '../../baseComponent';

@Component({
  selector: 'app-billing-form',
  templateUrl: './billing-form.component.html',
  styleUrls: ['./billing-form.component.scss']
})
export class BillingFormComponent extends BaseComponent implements OnInit, AfterViewInit, OnDestroy {
  rateItem = new RateServiceModel()
  billingRequest = new BillingModuleRequest();
  dataSource: RateServiceModel[] = []
  rateServiceList: BillingRateModel[] = [];
  rateSelected = true
  filterRate: Observable<BillingRateModel[]>;
  billingDetailForm: FormGroup;
  billingStatusList: PreData[] = [];
  bankAccountList: BankAccountModel[] = [];
  vatNoList = [];
  serviceKHRList: PreData[] = [];
  showDeliveryPlaceList: PreData[] = [];
  showInvoiceBillingList: PreData[] = [];
  showStampBillingList: PreData[] = [];
  mandatoryData: MandatoryCustomerModel[] = [];
  isCustomerMaersk: MandatoryCustomerModel[] = [];
  containers: ContainerModel[] = [];
  billingFormatList: PreData[] = [];
  carrierTHCItem: PreData[] = [];
  portalStatuses: PreData[] = [];
  expenseStatuses: PreData[] = [];
  gwContainerBilling: PreData[] = [];
  airExportModeList: PreData[] = [];

  // expense request
  expenseDetailForm: FormGroup;
  expenseRequestList: ExpenseOperationModulRequest[] = [];
  partnerExpenseRequestList: PartnerPortalModel[] = [];
  inviable = false;
  portalInviable = false;
  showCopy = false;

  selectable = true;
  removable = true;
  separatorKeysCodes: number[] = [ENTER, COMMA];
  @ViewChild('subCKSNFileInput') subCKSNFileInput: ElementRef<HTMLInputElement>;
  checkInvoiceNumber: boolean = false;

  qty = 1;
  Cost: number = 0;
  vatAmount = 0;
  totalAmount = 0;
  totalVatAmount = 0;

  ratesBilling: any;
  Description = '';
  message = "";
  module = "Billing";
  billingFormat = "billingFormat";

  isEdit = "0";
  isSave = true
  isModify = true
  isSaving = false;
  isClone: boolean = false;
  ifExpense = false;
  checked = false;
  showCopied = false;
  ifReject = false;
  isFocused: boolean = false;
  private activeContainerOverlay: OverlayRef | null = null;
  isTruckingFormat: boolean = false;

  get isMaerskTrucking(): boolean {
    return this.isCustomerMaersk.length > 0 && this.isTruckingFormat;
  }

  permissionList = []
  activeBtn: string;
  unActiveBtn: string;
  billingStatus = '';
  billingStatusID: number
  billingTypeID: number

  consignee: string = "N/A"
  shipper: string = "N/A"
  pol: string = "N/A"
  pod: string = "N/A"
  mbl: string = "N/A"
  hbl: string = "N/A"
  bookingNumber: string = "N/A"
  containerSize: string = ""
  commodity: string = "N/A"
  etaPOD: any = "N/A"
  etdPOL: any = "N/A"
  demDue: any = "N/A"
  detDue: any = "N/A"
  term: string = "N/A"
  modeType: string = ""

  get showConsignee(): boolean { return !this.modeType || this.modeType === 'Import' || this.modeType === 'Distribution'; }
  get showShipper(): boolean { return !this.modeType || this.modeType === 'Export'; }
  clearanceDate: any = "N/A"
  deliveryDate: any = "N/A"
  mode: string = "N/A"
  durations: number = 0;
  tax_due_balance_KHR: number = 0;
  tax_due_balance_USD: number = 0;
  exchangeRate: number = 0;
  vatSelection: number = 10;
  checkShippingMode: boolean = false;
  isShowStamp: any = [];
  clickGetInvoice$ = new Subject<void>();
  private readonly destroy$ = new Subject<void>();

  minDate: Date;
  maxDate: Date;
  minDueDate: Date;

  remarkList = [
    { "value": "Market" },
    { "value": "Declaration" }
  ];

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

  filter = new CriterialFilter();
  expPermission: Permission
  bookingPermission: Permission
  userName: string;
  expenseUserName: string;

  customersList: CustomerModel[];
  filteredCustomer: Observable<CustomerModel[]>
  cksnfileList: BookingModel[] = [];
  SubCKSNFileList: BookingModel[] = [];
  filterCKSNFile: Observable<BookingModel[]>;
  filteredSubCKSNFile: Observable<BookingModel[]>;

  billingStatusDraftID = Criterial.billing_status_draft;
  billingStatusSubmitID = Criterial.billing_status_submitted;
  billingStatusApproveID = Criterial.billing_status_approved;
  billingStatusCompleteID = Criterial.billing_status_completed;
  billingStatusRejectID = Criterial.billing_status_reject;

  expenseStatusDraftID = Criterial.expense_status_draft;
  expenseStatusSubmitID = Criterial.expense_status_submitted;
  expenseStatusApproveID = Criterial.expense_status_approved;
  expenseStatusCompleteID = Criterial.expense_status_completed;
  expenseStatusRejectID = Criterial.expense_status_reject;

  partnerStatusDraftID: number = Criterial.portal_status_draft;
  partnerStatusSubmitID: number = Criterial.portal_status_submitted;
  partnerStatusApproveID: number = Criterial.portal_status_approved;
  partnerStatusCompletedID: number = Criterial.portal_status_completed;
  partnerStatusRejectID: number = Criterial.portal_status_reject;

  constructor(
    public router: Router,
    private readonly formBuilder: FormBuilder,
    private readonly matSnackbar: MatSnackBar,
    private readonly dialog: MatDialog,
    private readonly rateService: ServiceBilling,
    private readonly datePip: DateFormatPipe,
    private readonly bookingService: BookingService,
    private readonly predataService: PredataService,
    private readonly printBillingService: BillingPrintPageService,
    private readonly activateRoute: ActivatedRoute,
    private readonly billingService: BillingService,
    private readonly exchangeRateService: ExchangeRateService,
    private readonly billingDepositService: BillingDepositService,
    private readonly exchangeHistoryService: ExchangeRateHistoryService,
    private readonly bankAccountService: BankAccountService,
    private readonly customerService: CustomerService,
    private readonly expenseRequestService: ExpenseRequest,
    private readonly groupService: GroupService,
    private readonly clipboard: Clipboard,
    private readonly dutyTaxService: DutyTaxService,
    private readonly thcService: ThcRequestExpenseService,
    private readonly sessionService: SessionManagement,
    private readonly jwtService: JWTHelper,
    private readonly userService: UserService,
    private readonly partnerPortalService: PartnerPortalService,
    private readonly overlay: Overlay,
    private readonly viewContainerRef: ViewContainerRef,
    private readonly injector: Injector
  ) {
    super(router);
  }

  ngOnInit(): void {
    this.user = this.session.getLoginSession() as UserModel;
    this.permission = this.user.group.groupPermission.find(res => res.pageID == Criterial.billingsummaryID);
    this.expPermission = this.user.group.groupPermission.find(res => res.pageID == Criterial.expenseRequestID);
    this.billingRequest.operationID = this.user.ID;
    this.userName = this.formatUserName(this.user);

    // prevent many request in the same time
    this.clickGetInvoice$.pipe(debounceTime(500), takeUntil(this.destroy$)).subscribe(() => this.onGetInvoice());

    if (this.permission?.isView) {
      this.onLoadData();
      this.loadRateService();
      this.initForm();
      this.loadPredata();
    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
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

  /** Show the Draft/Submit action button group (Operation role) */
  get showActionButtons(): boolean {
    const p = this.permission;
    const isEditing = this.isEdit === '1';
    const statusID = this.billingStatusID;
    const operatorStatuses = new Set([this.billingStatusDraftID, this.billingStatusRejectID, this.billingStatusSubmitID]);
    const approverStatuses = [this.billingStatusSubmitID, this.billingStatusApproveID, this.billingStatusCompleteID];

    if (this.permissionList.length === 0 || this.permissionList.length > 2) return false;
    if (p.isApprove) return false;
    if (this.ifReject) return false;
    if (!p.isUpdate && isEditing) return false;
    if (!p.isViewAll && (p.isDraft || p.isSubmit) && !operatorStatuses.has(statusID) && isEditing) return false;
    if (p.isViewAll && !p.isComplete && (p.isDraft || p.isSubmit) && !operatorStatuses.has(statusID) && isEditing) return false;
    if (!p.isViewAll && this.billingRequest.operationID !== this.user?.ID && !p.isDepartment) return false;
    if (p.isViewAll && p.isApprove && !approverStatuses.includes(statusID) && isEditing) return false;
    if (p.isViewAll && p.isComplete && !p.isDraft && !p.isSubmit && statusID !== this.billingStatusApproveID && isEditing) return false;

    return true;
  }

  initForm() {
    let Name = new FormControl('', { validators: Validators.compose([Validators.required]) })
    let qty = new FormControl('', { validators: Validators.compose([Validators.required]) })
    let ckfile = new FormControl('', { validators: Validators.compose([Validators.required]) })
    this.billingDetailForm = this.formBuilder.group(
      {
        CKSNFile: ckfile,
        invoiceNumber: new FormControl(),
        serviceName: Name,
        serviceNameEdit: new FormControl(),
        description: new FormControl(),
        qty: qty,
        Cost: new FormControl(),
        vat: new FormControl(),
        billingType: new FormControl(),
        quotNo: new FormControl(),
        revision: new FormControl(),
        billing_date: new FormControl(),
        due_date: new FormControl(),
        jobNumber: new FormControl(),
        incNumber: new FormControl(),
        subCKSNFile: new FormControl(),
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
    );

    // expense request
    let serviceName = new FormControl('', { validators: Validators.compose([Validators.required]) })
    this.expenseDetailForm = this.formBuilder.group(
      {
        serviceName: serviceName,
        description: new FormControl(),
        feedback: new FormControl(),
        qty: new FormControl(),
        Cost: new FormControl(),
        sop: new FormControl(),
      }
    )
  }

  ngAfterViewInit(): void {
    this.billingRequest.billingStatusID = Criterial.billing_status_draft;
    this.billingStatus = Criterial.status_draft;

    if (this.billingRequest.billing_date == undefined && this.isEdit == '0') {
      this.billingDetailForm.get("billing_date").setValue(new Date());
      this.getValidateBillingDate(new Date());
      this.billingRequest.remarkType = this.remarkList[0].value;
      this.billingRequest.title = this.titleList[0].value;
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  isShowStampBilling(customerName: string) {
    this.isShowStamp = this.showStampBillingList.filter(ele => ele.value.toLowerCase().includes(customerName.toLowerCase()));
    this.billingRequest.isStamp = this.isShowStamp.length > 0;
    return this.billingRequest.isStamp;
  }

  formatAmount() {
    this.billingRequest.deposit = Number.parseFloat((this.billingRequest.deposit || 0).toFixed(2));
  }

  onAmountBlur() {
    this.isFocused = false;
    this.formatAmount();
  }

  // validate exchange rate number
  validateExchangeRate(event: KeyboardEvent) {
    const input = event.target as HTMLInputElement;
    const value = input.value + event.key;
    if (!/^\d*$/.test(value)) {
      event.preventDefault();
    }
  }

  // Calculate remark amount
  onCalculateRemarkAmount() {
    this.tax_due_balance_KHR = 0;
    this.tax_due_balance_USD = 0;
    this.tax_due_balance_KHR = (Number(this.billingRequest.total_remark) - (Number(this.billingRequest.balance_remark) + Number(this.billingRequest.tax_paid_remark)));
    this.tax_due_balance_USD = this.billingRequest.exchangeRate_remark > 0 ? this.tax_due_balance_KHR / this.billingRequest.exchangeRate_remark : 0;
  }

  // validate billing date
  getValidateBillingDate(billing_date: any) {
    let date = new Date(billing_date);
    // get first date in month
    let firstDay = new Date(date.getFullYear(), date.getMonth(), 1);
    // get previous month
    let previousMonth = new Date(date.getFullYear(), date.getMonth() - 1, 1);
    // get last day in month
    let lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0);
    // set min, max date
    this.minDate = ((this.permission.isViewAll && (this.permission.isComplete || this.permissionList.length > 1)) || this.isEdit == "0") ? new Date(previousMonth.getFullYear(), previousMonth.getMonth(), previousMonth.getDate()) : new Date(firstDay.getFullYear(), firstDay.getMonth(), firstDay.getDate());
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

  // get latest change rate
  async getLatestExchangeRate(): Promise<void> {
    const res = await this.exchangeRateService.getExchangeRateList()
      .pipe(take(1)).toPromise();
    if (res && res.status == StatusCode.success && res.body.length > 0) {
      this.exchangeRate = res.body[0].amount;
    }
  }

  //on select customer change
  async onSelectionCustomerChanged($event) {
    let customer = $event.option.value;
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

  // search customer by name
  onSearchCustomerByName(): void {
    const billingToValue = this.billingDetailForm.value.billingTo;
    const customerName: string = billingToValue?.ID == null
      ? String(this.billingRequest.billingTo ?? '').trim()
      : (this.billingRequest.billingTo as CustomerModel)?.name?.trim() ?? '';

    if (!customerName) return;

    this.customerService.getCustomerByName(customerName).pipe(takeUntil(this.destroy$)).subscribe({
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

  //on select CKSNFile change
  async onSelectionCKSNFileChanged(event: any) {
    let booking = event.option.value as BookingModel;
    let blank = "N/A";
    this.billingDetailForm.value.CKSNFile = booking;
    this.billingRequest.bkUserID = booking.operation.ID;
    this.billingRequest.bkUser = booking.operation;
    // check billing type is Non-Tax
    if (this.billingRequest.billingType.typeCode == 1) {
      this.getBillingDeposit(booking.CKSNFile);
    }

    if (this.billingRequest.billingType.typeCode == 2) {
      this.billingRequest.exchangeRate = await this.getExchangeRateByDate(this.billingDetailForm.value.billing_date);
    }

    // set customer
    let customer = booking.customer as CustomerModel;
    this.isShowStampBilling(customer.name);
    await this.getMandatoryData(customer);
    await this.onGetVatList(customer);
    this.billingRequest.billingTo = customer;
    this.billingRequest.customerName = customer.name;
    this.billingRequest.attention = customer.contactName ? customer.contactName : blank;
    this.billingRequest.vatNo = customer.VATNo;
    this.billingRequest.telephone = customer.telephone1;
    this.billingRequest.email = customer.email1;
    this.billingRequest.billingTo = customer;
    this.billingRequest.customerID = customer.ID;

    // check credit term customer
    if (customer.duration > 0 && !this.isClone) {
      this.durations = customer.duration;
      this.durationsChange(this.durations);
    }

    // booking information
    this.billingRequest.booking = booking as BookingModel;
    this.billingRequest.booking.container = booking.container.filter(res => res.isActive == 1);
    this.consignee = booking.consignee ? booking.consignee.name : blank;
    this.shipper = booking.shipperExporterSeller ? booking.shipperExporterSeller.name : blank;
    this.pol = booking.pol ? booking.pol.port.toUpperCase() : blank;
    this.pod = booking.pod ? booking.pod.port.toUpperCase() : blank;
    this.commodity = booking.commodity ? booking.commodity : blank;
    this.etaPOD = booking.etaPOD ? this.datePip.formatdate(booking.etaPOD, 'dd-MMM-yy') : blank;
    this.etdPOL = booking.etdPOL ? this.datePip.formatdate(booking.etdPOL, 'dd-MMM-yy') : blank;
    this.demDue = booking.demDue ? this.datePip.formatdate(booking.demDue, 'dd-MMM-yy') : blank;
    this.detDue = booking.detDue ? this.datePip.formatdate(booking.detDue, 'dd-MMM-yy') : blank;
    this.term = booking.incoterm ? booking.incoterm.value : blank;
    this.mode = booking.mode ? booking.mode.value : blank;
    this.modeType = booking.mode ? booking.mode.type : "";
    this.mbl = booking.mbl ? booking.mbl : blank;
    this.hbl = booking.hbl ? booking.hbl : blank;
    this.bookingNumber = booking.bookingNumber ? booking.bookingNumber : blank;
    this.billingRequest.jobNumber = booking.jobNumber && booking.jobNumber != blank ? booking.jobNumber : "";

    if (!this.mode || this.mode == blank) {
      this.matSnackbar.open("Shipping mode can't be empty, please select!", "close", {
        horizontalPosition: "end",
        verticalPosition: "bottom",
      });
    } else {
      this.matSnackbar.dismiss();
    }

    // check shipping mode
    this.checkShippingMode = await this.onCheckShippingMode(this.mode);

    // preserve checkbox flags from the cloned billing; only re-derive them for fresh invoices
    if (!this.isClone) {
      // show bank account when user select shipment with TAX file
      this.billingRequest.isBankAccount = this.billingRequest.billingType.code !== 1;
      // check billing Tax set header = true other false
      this.billingRequest.isHeader = Number(booking.fileType.code) === Criterial.booking_file_type_tax;
      // for billing Non Tax set Logo = false, Tax = true
      this.billingRequest.isLogo = Number(booking.fileType.code) === Criterial.booking_file_type_tax;
      // check billing NON Tax set consignee = true other false
      this.billingRequest.isConsignee = Number(booking.fileType.code) === Criterial.booking_file_type_non_tax;
      // check not for declaration default with DE
      this.billingRequest.isNotDeclaration =
        this.billingRequest.billingType?.type === 'DE' ||
        this.billingRequest.billingType?.type === 'DI';
    }

    // get first clearance date
    let clearance = booking.container[0] ? booking.container[0].clearanceDate ? booking.container[0].clearanceDate : blank : blank;
    // get max delivery date
    this.containers = booking.container.filter(res => res.isActive == 1);
    let DateMax = this.containers.length > 0 ? this.containers[0].deliveryDate : blank;
    let ctnr = "";
    let containerSize = "";

    // if customer Maersk 
    // if (this.isCustomerMaersk.length > 0) {
    //   this.billingRequest.rateService.forEach(el => {
    //     el.quantity = this.containers.length >= 1 ? this.containers.length : 1;
    //     let vatAmount = (Number(el.Cost) * Number(el.quantity)) * (this.billingRequest.vat / 100);
    //     el.vatAmount = vatAmount > 0 ? Number(vatAmount.toFixed(2)) : vatAmount;
    //   });
    // } else {
    //   this.billingRequest.formatTypeID = null;
    // }

    // loop container to get max delivery date
    this.containers.forEach(con => {
      ctnr = ctnr + con.containerNo + "/ ";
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
    let delivery: any;
    if (DateMax != blank && DateMax != null) {
      let lastDateMax = new Date(DateMax);
      const currentMaxDate = new Date(DateMax).getFullYear();
      delivery = new Date(currentMaxDate, lastDateMax.getMonth(), lastDateMax.getDate());
    }

    // get container size
    this.billingRequest.containerSize = containerSize ? containerSize.slice(0, -2) : blank;
    // get container number
    this.billingRequest.container = ctnr ? ctnr.slice(0, -2) : blank;
    // set billing memo
    let bookingNo = this.modeType == 'Import' ? this.mbl : this.bookingNumber;
    this.billingRequest.memo = bookingNo + ", " + this.commodity.substring(0, 20) + ", " + this.containers.length + " * CTNR" + ", " + this.billingRequest.container;

    // get clearance & delivery date
    this.billingRequest.clearance_date = clearance == blank ? blank : this.datePip.formatdate(clearance, 'dd-MMM-yy');
    this.billingRequest.delivery_date = delivery == undefined ? blank : this.datePip.formatdate(delivery, 'dd-MMM-yy');

    await this.loadRateService();
    await this.getUpdateVatAmount();
    this.getTotalBilling();
    this.onLinkDutyTaxAmount(booking.ID);
    this.onLinkCarrierTHC(booking.ID);
    this.onLinkBookingContainer(booking);
  }

  // link data with billing
  onLinkDutyTaxAmount(id: number) {
    this.billingRequest.exchangeRate_remark = 0;
    this.billingRequest.total_remark = 0;
    if (this.billingRequest.isRemark) {
      this.dutyTaxService.getDutyTaxByBookingID(id).pipe(takeUntil(this.destroy$)).subscribe({
        next: res => {
          if (res.status == StatusCode.success) {
            let dutyTaxList = res.body as DutyTaxModel[];
            dutyTaxList.forEach(dutyTax => {
              if (dutyTax.dutyTaxStatusID == Criterial.dutyTax_status_submit ||
                dutyTax.dutyTaxStatusID == Criterial.dutyTax_status_approve) {
                this.billingRequest.exchangeRate_remark = Number(dutyTax.rateAmount);
                this.billingRequest.total_remark = this.billingRequest.total_remark + dutyTax.dutyTaxService.reduce((a, b) => a + Number(b.amountKH), 0);
              }
            });
            // calculate total remark
            this.onCalculateRemarkAmount();
          }
        },
        error: err => console.error('Error loading duty tax', err)
      });
    }
  }

  async onLinkCarrierTHC(id: number) {

    // Validate booking condition first
    const fileType = Number(this.billingRequest.booking.fileType.code);
    const billingType = this.billingRequest.billingType?.type;

    const isValid =
      (fileType === Criterial.booking_file_type_tax && billingType === 'DI') ||
      (fileType === Criterial.booking_file_type_non_tax && billingType === 'DE');

    if (!isValid) return;

    this.thcService.getThcRequestByBookingID(id).pipe(takeUntil(this.destroy$)).subscribe({
      next: async res => {
        if (res.status !== StatusCode.success || !res.body?.length) return;

        // Calculate total Carrier THC
        const CARRIER_SERVICE = 'carrier thc';
        let totalCarrierTHC = 0;

        res.body.forEach(thc => {
          if (
            thc.thcStatusID === Criterial.expense_status_approved ||
            thc.thcStatusID === Criterial.expense_status_completed
          ) {
            thc.thcRequestcarrier
              ?.filter(el =>
                el.serviceItemID &&
                el.serviceItem?.serviceName?.toLowerCase().includes(CARRIER_SERVICE)
              )
              .forEach(el => {
                totalCarrierTHC += Number(el.amount || 0);
              });
          }
        });

        if (totalCarrierTHC <= 0) return;

        // Load predefined carrier THC service
        await this.loadCarrierTHCPreData();

        const rateNames = new Set(this.carrierTHCItem.map(i => i.value));
        const rateItem = this.rateServiceList.find(r => rateNames.has(r.En_name));

        if (!rateItem) return;

        const cost = Number(totalCarrierTHC.toFixed(3));

        // Check existing service
        const existingService = this.billingRequest.rateService.find(s => s.rateID === rateItem.ID);

        if (existingService) {
          existingService.Cost = cost;
          this.matSnackbar.open('Carrier THC amount is updated!', 'Close', { duration: 4000 });
        } else {
          this.billingRequest.rateService.push({
            rateID: rateItem.ID,
            ratesBilling: rateItem,
            Cost: cost,
            quantity: 1,
            isActive: 1,
            isFlexible: true
          } as RateServiceModel);

          this.matSnackbar.open('Carrier THC is linked!', 'Close', { duration: 4000 });

        }

        this.getTotalBilling();
      }, error: err => console.error('Error loading carrier THC', err)
    });
  }

  // link container GW >= 23T
  async onLinkBookingContainer(booking: BookingModel) {

    // Validate booking condition first
    const fileType = Number(this.billingRequest.booking.fileType.code);
    const billingType = this.billingRequest.billingType?.type;

    const isValid =
      (fileType === Criterial.booking_file_type_tax && (billingType === 'CKS' || billingType === 'DE')) ||
      (fileType === Criterial.booking_file_type_non_tax && billingType === 'DE');

    if (!isValid) return;

    const CONTAINER_GW = 23000; // 23T
    const AMOUNT = 50;

    // Count valid containers (faster than filter)
    const validCount = booking.container.filter(c => c.gw >= CONTAINER_GW).length;
    if (validCount === 0) return;

    // Load predefined GW data
    await this.loadContainerGWPreData();

    // Find rate item
    const rateNames = new Set(this.gwContainerBilling.map(g => g.value));
    const rateItem = this.rateServiceList.find(r => rateNames.has(r.En_name));

    if (!rateItem) return;

    // Check existing service
    const existingService = this.billingRequest.rateService.find(s => s.rateID === rateItem.ID);
    const vatAmount = (Number(AMOUNT) * Number(validCount)) * (this.billingRequest.vat / 100);

    if (existingService) {
      existingService.Cost = Number(AMOUNT.toFixed(3));
      existingService.vatAmount = Number(vatAmount.toFixed(2));
      existingService.quantity = validCount;

      this.matSnackbar.open('Amount is updated!', 'Close', {
        duration: 4000,
      });
    } else {
      if (AMOUNT > 0) {
        this.billingRequest.rateService.push({
          rateID: rateItem.ID,
          ratesBilling: rateItem,
          Cost: Number(AMOUNT.toFixed(3)),
          vatAmount: Number(vatAmount.toFixed(2)),
          quantity: validCount,
          isActive: 1,
          isFlexible: true
        } as RateServiceModel);

        this.matSnackbar.open('Container GW is linked!', 'Close', {
          duration: 4000,
        });
      }
    }

    this.getTotalBilling();
  }

  loadContainerGWPreData(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.predataService.getPreDefinedsByCriterial(Criterial.gw_container_billing).subscribe({
        next: res => {
          if (res?.status === StatusCode.success && res.body?.length) {
            this.gwContainerBilling = res.body;
          }
          resolve();
        },
        error: err => reject(err)
      });
    });
  }

  loadCarrierTHCPreData(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.predataService.getPreDefinedsByCriterial(Criterial.carrier_THC_service).subscribe({
        next: res => {
          if (res?.status == StatusCode.success && res.body?.length > 0) {
            this.carrierTHCItem = res.body;
          }
          resolve();
        },
        error: err => reject(err)
      })
    })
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

  //Get Billing Deposit By File
  getBillingDeposit(CKSNFile: string) {
    let json = { "CKSNFile": CKSNFile.toUpperCase().trim() }
    this.billingDepositService.getBillingDepositByCKSNFile(json).pipe(takeUntil(this.destroy$)).subscribe({
      next: res => {
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.billingRequest.deposit = 0;
          // sum amount deposit if multiple
          res.body.forEach(deposit => {
            if (deposit.amount > 0) {
              this.billingRequest.deposit += deposit.amount;
            }
          });
        }
      },
      error: err => console.error('Error loading billing deposit', err)
    });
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
        // this.totalVatAmount = this.totalVatAmount > 0 ? Number(this.totalVatAmount.toFixed(2)) : this.totalVatAmount;
      }
    })
  }

  // update vat amount
  async getUpdateVatAmount(): Promise<void> {
    if (this.billingRequest.billingType != undefined &&
      this.billingRequest.billingType.type != 'CN') {
      this.billingRequest.rateService.forEach(ele => {
        if (ele.vatAmount > 0) {
          let vatAmount = (Number(ele.Cost) * Number(ele.quantity)) * (this.billingRequest.vat / 100);
          ele.vatAmount = vatAmount > 0 ? Number(vatAmount.toFixed(2)) : vatAmount;
        }
      });
    }
  }

  // filter booking by CKSNFile
  async onSearchFile(): Promise<void> {
    await this.onGetDepartmentByID();
    const raw = this.billingDetailForm.value.CKSNFile;
    const term = raw?.ID == undefined ? raw?.trim() : raw?.CKSNFile?.trim();
    this.searchFile(term, true).pipe(takeUntil(this.destroy$)).subscribe();
  }

  // Shared search: fetches file from backend, updates cksnfileList.
  // Pass checkOnSuccess=true to also run onCheckBookingFile (button/enter flow).
  private searchFile(term: string, checkOnSuccess = false): Observable<void> {
    if (!term) return of(void 0);
    if (!this.bookingPermission) return of(void 0);

    const filter = new CriterialFilter();
    filter.isViewAll = this.bookingPermission.isViewAll;
    filter.isDepartment = this.bookingPermission.isDepartment;
    filter.operationID = this.user.ID;
    filter.groupID = this.user.group.ID;
    filter.departmentID = this.user.group.departmentID;
    filter.CKSNFile = term;

    return this.bookingService.getBookingByFileBilling(filter).pipe(
      tap(res => {
        if (res.status !== StatusCode.success || res.body.length === 0) return;
        for (const booking of res.body) {
          booking.container = booking.container.filter((c: any) => c.isActive == 1);
        }
        const existing = this.cksnfileList.find(ex => ex.ID === res.body[0].ID);
        if (existing) {
          const idx = this.cksnfileList.indexOf(existing);
          this.cksnfileList.splice(idx, 1, res.body[0]);
        } else {
          this.cksnfileList.unshift(res.body[0]);
        }
      }),
      switchMap(res => checkOnSuccess && res.status === StatusCode.success && res.body.length > 0
        ? from(this.onCheckBookingFile())
        : of(void 0)
      ),
      map(() => void 0),
      catchError(() => of(void 0))
    );
  }

  // Search Sub File CKSNFile
  onSearchSubFile() {
    let filter = new CriterialFilter();
    let form = this.billingDetailForm.value;
    filter.isViewAll = this.permission.isViewAll;
    filter.operationID = this.user.ID;
    filter.CKSNFile = form.subCKSNFile ? form.subCKSNFile.trim() : "";

    if (filter.CKSNFile) {
      this.bookingService.getBookingByCKSNNoExpense(filter).pipe(takeUntil(this.destroy$)).subscribe({
        next: res => {
          if (res.status == StatusCode.success && res.body.length > 0) {
            let existing = this.SubCKSNFileList.filter(ex => ex.ID == res.body[0].ID);

            if (existing.length == 0) {
              this.SubCKSNFileList.unshift(res.body[0]);
            } else {
              let indexArray = this.SubCKSNFileList.indexOf(existing[0]);
              this.SubCKSNFileList.splice(indexArray, 1);
              this.SubCKSNFileList.unshift(res.body[0]);
            }

            this.filteredSubCKSNFile = this.billingDetailForm.get('subCKSNFile').valueChanges.pipe(
              startWith(''),
              map(value => typeof value === 'string' ? value : value ? value.name : ''),
              map(name => name ? this.onFilterSubFile(name) : this.SubCKSNFileList.slice())
            );
          }
        },
        error: err => console.error('Error searching sub file', err)
      });
    }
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

  // save service item by enter of click save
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

        this.rowSelected = row;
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
    let main_service = this.rateItem.ratesBilling ? this.rateItem.ratesBilling.main_service == null ? "" : this.rateItem.ratesBilling.main_service.toUpperCase().trim() : "";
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

  //#region validate VAT amount edit
  onValidateVatAmount(row) {
    let vatAmount = (Number(row.Cost) * Number(row.quantity)) * (this.billingRequest.vat / 100);
    row.vatAmount = vatAmount > 0 ? Number(vatAmount.toFixed(2)) : vatAmount;
  }

  //#region add billing service item
  onAddRateService() {
    if (this.rateItem.rateID == undefined) {
      this.matSnackbar.open("Please select service item!", "invalid", {
        duration: 4000,
      });
    } else {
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
        service.Cost = - Number(this.Cost);
      }

      const maxOrder = this.billingRequest.rateService.reduce((max, s) => Math.max(max, s.sortOrder ?? 0), 0);
      service.sortOrder = maxOrder + 1;

      let status = this.onServiceValidation(service);
      if (status) {
        this.billingRequest.rateService.push(service)
        this.getTotalBilling()
        this.matSnackbar.open("Success", "success", {
          duration: 4000,
        });

        // ============Clear input data==============
        this.Description = "";
        this.qty = 1;
        this.Cost = 0;
        this.vatAmount = 0;
        this.vatSelection = this.billingRequest.vat;
      }

    }
  }

  //#region on validation service item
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

  // delete service item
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

  //#region On Click Save Billing Request
  async onClickSaveBilling() {
    if (this.billingStatus == Criterial.status_reject && !this.billingRequest.remark) {
      this.matSnackbar.open("Please add billing remark!", "Close");
      return;
    }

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
    let bookingID: number;
    let billForm = this.billingDetailForm.value;
    let newDate = this.datePip.formatdate(new Date(), 'yyyy-MM-dd hh:mm aa');

    billForm.CKSNFile == undefined ? undefined : bookingID = billForm.CKSNFile.ID;
    billing.CKSNFile = billForm.CKSNFile == undefined ? '' : billForm.CKSNFile.CKSNFile;
    billing.bookingID = bookingID;
    billing.booking = this.billingRequest.booking;
    billing.ID = this.billingRequest.ID;
    billing.operationID = this.billingRequest.operationID;
    billing.bkUserID = this.billingRequest.bkUserID;
    billing.billingStatusID = this.billingRequest.billingStatusID;
    billing.customerID = this.billingRequest.customerID;
    billing.isActive = 1;
    billing.rateService = this.billingRequest.rateService;
    billing.billingTypeID = this.billingRequest.billingTypeID;
    billing.totalAmount = this.totalAmount;
    billing.grandTotal = this.totalAmount + this.totalVatAmount;
    billing.billingType = this.billingRequest.billingType;
    billing.invoiceNumber = this.billingRequest.invoiceNumber;
    billing.remark = this.billingRequest.remark;
    billing.exchangeRate = this.billingRequest.exchangeRate;
    billing.vat = this.billingRequest.vat;
    billing.deposit = this.billingRequest.deposit;
    billing.quotNo = this.billingRequest.quotNo;
    billing.jobNumber = this.billingRequest.jobNumber;
    billing.incNumber = this.billingRequest.incNumber;
    billing.isLogo = this.billingRequest.isLogo;
    billing.isHeader = this.billingRequest.isHeader;
    billing.container = this.billingRequest.container;
    billing.containerSize = this.billingRequest.containerSize;
    billing.exchangeRate_remark = this.billingRequest.exchangeRate_remark;
    billing.total_remark = this.billingRequest.total_remark;
    billing.balance_remark = this.billingRequest.balance_remark;
    billing.tax_paid_remark = this.billingRequest.tax_paid_remark;
    billing.isRemark = this.billingRequest.isRemark;
    billing.bankAccountID = this.billingRequest.bankAccountID;
    billing.isBankAccount = this.billingRequest.isBankAccount;
    billing.remarkType = this.billingRequest.remarkType;
    billing.isFooter = this.billingRequest.isFooter;
    billing.reference = this.billingRequest.reference;
    billing.isConsignee = this.billingRequest.isConsignee;
    billing.numOfReject = this.billingRequest.numOfReject;
    billing.title = this.billingRequest.title;
    billing.subBooking = this.billingRequest.subBooking;
    billing.isNotDeclaration = this.billingRequest.isNotDeclaration;
    billing.memo = this.billingRequest.memo;
    billing.clearance_date = this.billingRequest.clearance_date;
    billing.delivery_date = this.billingRequest.delivery_date;
    billing.billing_date = new Date(billForm.billing_date);
    billing.due_date = new Date(billForm.due_date);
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
        // type = start billing invoice number. ex: CRN,DE,CKS,DI,CR,CN
        billing.invoiceNumber = this.billingRequest.billingType.type;
      }
    }

    if (billing.billingStatusID == Criterial.billing_status_submitted) {
      billing.submitDate = newDate;
      billing.invoice_date = newDate;

      if (billing.invoiceNumber == "" || billing.invoiceNumber == undefined) {
        billing.invoiceNumber = this.billingRequest.billingType.type; // type = start billing invoice number. ex: CRN,DE,CKS,DI,CR,CN
      }

    } else {

      if (this.billingRequest.submitDate == undefined) {
        billing.submitDate = undefined;
      } else {
        billing.submitDate = this.datePip.formatdate(this.billingRequest.submitDate, 'yyyy-MM-dd hh:mm aa');
      }
    }

    if (billing.billingStatusID == Criterial.billing_status_approved) {
      billing.approveID = user.ID;
      billing.approve_date = newDate;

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

    // if clone billing remove ID
    if (this.isClone) {
      delete billing.ID;
    }

    // console.log(billing);

    let status = this.validateBillingData(billing);
    if (status) {
      let title = "Are you sure to " + this.billingStatus + " ?";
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
          this.billingService.saveBillingRequest(billing).pipe(takeUntil(this.destroy$)).subscribe({
            next: (res) => {
              this.isSaving = false;
              if (res.status == StatusCode.success) {
                this.billingStatusID = billing.billingStatusID;
                // check is all expense is approved
                if (this.expenseRequestList.length > 0 && this.ifExpense && this.permission.isApprove) {
                  let status = this.onValidateExitForm();
                  if (status) {
                    this.router.navigate(["/billing-summary"]);
                  }

                } else {
                  this.router.navigate(["/billing-summary"]);
                }

                this.matSnackbar.open(res.status, res.status, {
                  duration: 3000,
                });

                // download billing as PDF
                if (billing.billingStatusID == Criterial.billing_status_completed) {
                  this.onClickDownload();
                }
              } else {
                this.matSnackbar.open(res.body[0].toString(), res.status, { duration: 4000 });
              }

            },
            error: (err) => {
              this.isSaving = false;
              console.error('Error creating invoice', err);
              this.matSnackbar.open('Failed to create invoice.', 'Close', { duration: 4000 });
            }
          })
        }
      }).catch(swal.noop)
    }
  }

  // check if have number 
  hasNumber(myString: any) {
    return /\d/.test(myString);
  }

  // ==============Billing Validation============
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
        this.billingService.onUpdateJobNumber(json).pipe(takeUntil(this.destroy$)).subscribe({
          next: res => {
            this.isSaving = false;
            if (res.status == StatusCode.success) {
              this.router.navigate(["/billing-summary"]);
              this.matSnackbar.open(res.status, res.status, { duration: 3000 });
            } else {
              this.matSnackbar.open(res.body[0].toString(), res.status, { duration: 4000 });
            }
          },
          error: err => {
            this.isSaving = false;
            console.error('Error updating job number', err);
          }
        });
      }
    })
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
    this.billingRequest.billingStatus = this.billingStatusList.find(status => status.ID == this.billingRequest.billingStatusID);
  }

  // get department by id
  async onGetDepartmentByID(): Promise<void> {
    const res = await this.groupService.getPermissionByGroupID(this.user.group.ID)
      .pipe(take(1)).toPromise();
    if (res && res.status == StatusCode.success && res.body.length > 0) {
      this.bookingPermission = res.body[0].groupPermission.find(r => r.pageID == Criterial.bookingsPageID);
    }
  }

  //On Load Pre data
  async loadPredata() {
    this.predataService.getPreDefinedsByCriterial(Criterial.air_export_mode).pipe(takeUntil(this.destroy$)).subscribe({
      next: res => {
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.airExportModeList = res.body;
        }
      },
      error: err => console.error('Error loading air export mode', err)
    });

    this.predataService.getPreDefinedsByCriterial(Criterial.billing_format_type).pipe(takeUntil(this.destroy$)).subscribe({
      next: res => {
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.billingFormatList = res.body;
          this.billingRequest.formatTypeID = this.billingFormatList[0].ID;
        }
      },
      error: err => console.error('Error loading billing format type', err)
    });

    this.predataService.getPreDefinedsByCriterial(Criterial.show_delivery_place).pipe(takeUntil(this.destroy$)).subscribe({
      next: res => {
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.showDeliveryPlaceList = res.body;
        }
      },
      error: err => console.error('Error loading delivery place list', err)
    });

    this.predataService.getPreDefinedsByCriterial(Criterial.show_invoice_billing).pipe(takeUntil(this.destroy$)).subscribe({
      next: res => {
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.showInvoiceBillingList = res.body;
        }
      },
      error: err => console.error('Error loading invoice billing list', err)
    });

    this.predataService.getPreDefinedsByCriterial(Criterial.show_stamp_billing).pipe(takeUntil(this.destroy$)).subscribe({
      next: res => {
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.showStampBillingList = res.body;
        }
      },
      error: err => console.error('Error loading stamp billing list', err)
    });

    this.bankAccountService.getBankAccountList().pipe(takeUntil(this.destroy$)).subscribe({
      next: async res => {
        this.bankAccountList = [];
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.bankAccountList = res.body as BankAccountModel[];
          await this.onGetBillingType();
          this.onValidationBankAccount();
        }
      },
      error: err => console.error('Error loading bank accounts', err)
    });

    this.predataService.getPreDefinedsByCriterial(Criterial.billing_status).pipe(takeUntil(this.destroy$)).subscribe({
      next: res => {
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.billingStatusList = res.body;
        }
      },
      error: err => console.error('Error loading billing status', err)
    });

    // get service KHR
    this.predataService.getPreDefinedsByCriterial(Criterial.bill_service_KHR).pipe(takeUntil(this.destroy$)).subscribe({
      next: res => {
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.serviceKHRList = res.body;
        }
      },
      error: err => console.error('Error loading KHR service list', err)
    });

    // get customer list
    this.customerService.getCustomerByType(Criterial.type_of_customer).pipe(takeUntil(this.destroy$)).subscribe({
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

    // get CKSNFile list
    let fromDate = new Date();
    fromDate.setDate(fromDate.getDate());
    this.filter.fromDate = this.datePip.formatdate(fromDate, "yyyy-MM-dd");
    let toDate = new Date();
    toDate.setDate(toDate.getDate());
    this.filter.toDate = this.datePip.formatdate(toDate, "yyyy-MM-dd");
    await this.onGetDepartmentByID();
    await this.onGetBillingType();
    this.filter.isViewAll = this.bookingPermission.isViewAll;
    this.filter.isDepartment = this.bookingPermission.isDepartment;
    this.filter.operationID = this.user.ID;
    this.filter.groupID = this.user.group.ID;
    this.filter.departmentID = this.user.group.departmentID;

    this.bookingService.getNewBooking(this.filter).pipe(takeUntil(this.destroy$)).subscribe({
      next: async res => {
        this.cksnfileList = [];
        this.SubCKSNFileList = [];

        if (res.status == StatusCode.success && res.body.length > 0) {
          for (let con in res.body) {
            res.body[con].container = res.body[con].container.filter(r => r.isActive == 1);
          }

          this.cksnfileList = res.body;
          await this.onCheckBookingFile();

          this.SubCKSNFileList = res.body;
          this.filteredSubCKSNFile = this.billingDetailForm.get('subCKSNFile').valueChanges.pipe(
            startWith(''),
            map(value => typeof value === 'string' ? value : value ? value.name : ''),
            map(name => name ? this.onFilterSubFile(name) : this.SubCKSNFileList.slice())
          );
        } else if (res.status == StatusCode.logic_error) {
          console.error('Error loading bookings', res);
        }

        this.setupFilterCKSNFile();
      },
      error: err => console.error('Error loading booking list', err)
    });
  }

  async onCheckBookingFile(): Promise<void> {
    const billingCode = this.billingRequest?.billingType?.code;
    const billingType = this.billingRequest?.billingType?.type;

    if (!billingCode || !billingType) return;

    let allowedFileTypes: number[] = [];

    // DE → allow BOTH tax & non-tax
    if (billingType === 'DE' || billingType === 'CRN') {
      allowedFileTypes = [
        Number(Criterial.booking_file_type_tax),
        Number(Criterial.booking_file_type_non_tax)
      ];

      // NON-DE rules
    } else if (billingCode === 2) {
      allowedFileTypes = [Number(Criterial.booking_file_type_tax)];

    } else if (billingCode === 1) {
      allowedFileTypes = [Number(Criterial.booking_file_type_non_tax)];

    } else {
      return;
    }

    // Filter from source list then refresh autocomplete
    this.cksnfileList = this.cksnfileList.filter(
      booking => allowedFileTypes.includes(booking?.fileType?.code)
    );
    this.setupFilterCKSNFile();
  }

  private setupFilterCKSNFile(): void {
    this.filterCKSNFile = this.billingDetailForm.get('CKSNFile')?.valueChanges.pipe(
      startWith(''),
      debounceTime(400),
      map(value => typeof value === 'string' ? value : value?.CKSNFile?.trim() ?? ''),
      distinctUntilChanged(),
      switchMap(name => {
        if (!name) return of([...this.cksnfileList]);
        const local = this.onFilterCKSNFile(name.trim());
        if (local.length > 0) return of(local);
        // No local match — fetch from backend then filter again
        return this.searchFile(name.trim()).pipe(
          map(() => this.onFilterCKSNFile(name.trim()))
        );
      })
    );
  }

  async onGetBillingType(): Promise<void> {
    const res = await this.predataService.getPreDefinedsByCriterial(Criterial.billType)
      .pipe(take(1)).toPromise();
    if (res && res.status == StatusCode.success && res.body.length > 0) {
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
  }

  // display function customer name
  onFilterCustomer(val: string): CustomerModel[] { return this.customersList.filter(cus => cus.name.toLowerCase().includes(val.toLowerCase())) }

  displayCustomer(customer: CustomerModel) { return customer ? customer.name.toUpperCase() : undefined; }

  // display function CKSN FILE
  onFilterCKSNFile(val: string): BookingModel[] { return this.cksnfileList.filter(tem => tem.CKSNFile.toLowerCase().includes(val.toLowerCase())) }

  onFilterSubFile(val: string): BookingModel[] { return this.SubCKSNFileList.filter(tem => tem.CKSNFile.toLowerCase().includes(val.toLowerCase())) }

  displayFnCKSNFile(cksnfile: BookingModel) { return cksnfile ? cksnfile.CKSNFile : undefined; }

  selectedSubCKSNFile(event: any): void {
    let newDate = this.datePip.formatdate(new Date(), 'yyyy-MM-dd hh:mm aa');
    let booking = event.option.value;
    let existingFile = this.billingRequest.subBooking.filter(ck => ck.billing_SubBooking.CKSNFile == booking.CKSNFile);

    if (existingFile.length == 0) {
      let subBooking = new SubBookingModel();
      subBooking.bookingID = booking.ID;
      subBooking.billing_SubBooking = booking;
      subBooking.modify_date = newDate;

      this.billingRequest.subBooking.push(subBooking);
      this.subCKSNFileInput.nativeElement.value = '';
      this.billingDetailForm.get("subCKSNFile").setValue(null);

    } else {
      this.matSnackbar.open("Sub booking is existing!", "invalid", {
        duration: 3000,
      });
    }
  }

  remove(subCKSNFile: SubBookingModel): void {
    const index = this.billingRequest.subBooking.indexOf(subCKSNFile);
    if (index >= 0) {
      this.billingRequest.subBooking.splice(index, 1);
    }
  }

  // on load data
  onLoadData() {
    const newBilling = this.activateRoute.snapshot.queryParamMap.get('type');
    const id = this.activateRoute.snapshot.paramMap.get('id');
    const view = this.activateRoute.snapshot.queryParamMap.get('view');
    const reject = this.activateRoute.snapshot.queryParamMap.get('reject');
    this.ifExpense = view === 'true';
    this.ifReject = reject === 'true';
    if (Number.parseInt(atob(newBilling))) {
      this.billingRequest.billingTypeID = Number.parseInt(atob(newBilling));
      this.checkInvoiceNumber = this.hasNumber(this.billingRequest.invoiceNumber);
      this.getUserPermission();

    } else {
      if (id) {
        this.isEdit = "1";
        this.isSaving = true;
        this.billingService.getBillingRequestByID(Number.parseInt(id)).pipe(takeUntil(this.destroy$)).subscribe({
          next: async res => {
            this.isSaving = false;
            if (res.status == StatusCode.success && res.body.length > 0) {
              let blank = "N/A";
              this.billingRequest = res.body[0] as BillingModuleRequest;
              this.billingStatusID = res.body[0].billingStatusID;
              this.userName = this.formatUserName(this.billingRequest.operation);
              this.billingDetailForm.get('billing_date').setValue(new Date(this.billingRequest.billing_date));
              this.billingDetailForm.get('due_date').setValue(new Date(this.billingRequest.due_date));

              if (this.billingRequest.booking) {
                this.consignee = this.billingRequest.booking.consignee ? this.billingRequest.booking.consignee.name : blank
                this.shipper = this.billingRequest.booking.shipperExporterSeller ? this.billingRequest.booking.shipperExporterSeller.name : blank
                this.pol = this.billingRequest.booking.pol ? this.billingRequest.booking.pol.port.toUpperCase() : blank
                this.pod = this.billingRequest.booking.pod ? this.billingRequest.booking.pod.port.toUpperCase() : blank
                this.billingDetailForm.get('CKSNFile').setValue(this.billingRequest.booking)
                this.billingRequest.booking.container = this.billingRequest.booking.container.filter(res => res.isActive == 1)

                //customer info
                this.billingRequest.customerName = this.billingRequest.customerName ? this.billingRequest.customerName : this.billingRequest.billingTo?.name;
                this.billingRequest.attention = this.billingRequest.attention ? this.billingRequest.attention : this.billingRequest.billingTo?.contactName;
                this.billingRequest.vatNo = this.billingRequest.vatNo ? this.billingRequest.vatNo : this.billingRequest.billingTo?.VATNo;
                this.billingRequest.telephone = this.billingRequest.telephone ? this.billingRequest.telephone : this.billingRequest.billingTo?.telephone1;
                this.billingRequest.email = this.billingRequest.email ? this.billingRequest.email : this.billingRequest.billingTo?.email1;

                if (this.billingRequest.customerID) {
                  this.billingDetailForm.get('billingTo').setValue(this.billingRequest.billingTo);

                } else {

                  this.customerService.getCustomerByName(this.billingRequest.customerName.trim()).pipe(takeUntil(this.destroy$)).subscribe({
                    next: res => {
                      if (res.status == StatusCode.success && res.body.length > 0) {
                        let billingTo = res.body[0];
                        // set billingTo to selection
                        this.billingDetailForm.get('billingTo').setValue(billingTo);
                        this.billingRequest.customerID = billingTo.ID;
                      }
                    },
                    error: err => console.error('Error looking up customer', err)
                  });
                }

                this.commodity = this.billingRequest.booking.commodity ? this.billingRequest.booking.commodity : blank;
                this.etaPOD = this.billingRequest.booking.etaPOD ? this.datePip.formatdate(this.billingRequest.booking.etaPOD, 'dd-MMM-yy') : blank;
                this.etdPOL = this.billingRequest.booking.etdPOL ? this.datePip.formatdate(this.billingRequest.booking.etdPOL, 'dd-MMM-yy') : blank;
                this.demDue = this.billingRequest.booking.demDue ? this.datePip.formatdate(this.billingRequest.booking.demDue, 'dd-MMM-yy') : blank;
                this.detDue = this.billingRequest.booking.detDue ? this.datePip.formatdate(this.billingRequest.booking.detDue, 'dd-MMM-yy') : blank;
                this.term = this.billingRequest.booking.incoterm ? this.billingRequest.booking.incoterm.value : blank;
                this.mbl = this.billingRequest.booking.mbl ? this.billingRequest.booking.mbl : blank;
                this.hbl = this.billingRequest.booking.hbl ? this.billingRequest.booking.hbl : blank;
                this.bookingNumber = this.billingRequest.booking.bookingNumber ? this.billingRequest.booking.bookingNumber : blank;
                this.mode = this.billingRequest.booking.mode ? this.billingRequest.booking.mode.value : blank;
                this.modeType = this.billingRequest.booking.mode ? this.billingRequest.booking.mode.type : "";

                // check shipping mode
                this.checkShippingMode = await this.onCheckShippingMode(this.mode);

                // get first clearance date
                let clearance = this.billingRequest.booking.container[0] ? this.billingRequest.booking.container[0].clearanceDate ? this.billingRequest.booking.container[0].clearanceDate : blank : blank;
                // get max delivery date
                this.containers = this.billingRequest.booking.container.filter(res => res.isActive == 1);
                let DateMax = this.containers.length > 0 ? this.containers[0].deliveryDate : blank;
                let containerSize = "";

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
                    containerSize += con.containerSize + "*" + conList.length + "/ "
                  }
                })

                // get container size
                this.containerSize = containerSize ? containerSize.slice(0, -2) : blank;
                this.billingRequest.containerSize = this.billingRequest.containerSize ? this.billingRequest.containerSize : this.containerSize;

                // get delivery date
                let delivery: any
                if (DateMax != blank && DateMax != null) {
                  let lastDateMax = new Date(DateMax)
                  const currentmaxDate = new Date(DateMax).getFullYear();
                  delivery = new Date(currentmaxDate, lastDateMax.getMonth(), lastDateMax.getDate());
                }

                // get clearance date
                this.clearanceDate = clearance == blank ? blank : this.datePip.formatdate(clearance, 'dd-MMM-yy');
                this.deliveryDate = delivery == undefined ? blank : this.datePip.formatdate(delivery, 'dd-MMM-yy');

                this.billingRequest.clearance_date = this.billingRequest.clearance_date ? this.datePip.formatdate(this.billingRequest.clearance_date, 'dd-MMM-yy') : this.clearanceDate;
                this.billingRequest.delivery_date = this.billingRequest.delivery_date ? this.datePip.formatdate(this.billingRequest.delivery_date, 'dd-MMM-yy') : this.deliveryDate;
              }

              // set vat amount if null
              this.billingRequest.rateService.forEach(service => {
                if (service.vatAmount == null) {
                  service.vatAmount = service.quantity * service.Cost * (this.billingRequest.vat / 100);
                }
              })

              // set tile to billing type value
              this.billingRequest.title = this.billingRequest.title == null ? this.billingRequest.billingType.value : this.billingRequest.title;
              this.checkInvoiceNumber = this.hasNumber(this.billingRequest.invoiceNumber);
              this.isShowStamp = this.showStampBillingList.filter(ele => ele.value.toLowerCase().includes(this.billingRequest.customerName.toLowerCase()));

              // call view expense request
              if (this.ifExpense) {
                this.onViewExpense();
                this.getPartnerExpense();
              }

              //========call method======
              this.getUserPermission();
              this.onCalculateRemarkAmount();
              this.getValidateBillingDate(this.billingRequest.billing_date);
              this.getTotalBilling();
              this.onDueDateChange();
              this.onLoadingStatus(res.body[0].billingStatus);
              this.loadRateService();
              this.onValidationBankAccount();
              this.onGetVatList(this.billingRequest.billingTo);
              this.getMandatoryData(this.billingRequest.billingTo);
            }
          }, error: err => {
            this.isSaving = false;
            console.error('Error loading billing request', err);
          }
        })
      }
    }
  }

  // validate bank account
  onValidationBankAccount() {
    if (this.billingRequest.billingType?.type === "DE" || this.billingRequest.billingType?.type === "CRN") {
      this.bankAccountList = this.bankAccountList.filter(bank => bank.bank_name != "CIMB BANK PLC");
    }

    if (this.billingRequest.bankAccountID == undefined && this.isEdit == '0') {
      // CMB BANK for the default select bank account
      this.billingDetailForm.get("bankAccount").setValue(this.bankAccountList[3].ID);
    }
  }

  // get expense by CKSNFile
  onViewExpense(): void {
    this.inviable = true;
    this.getExpenseStatuses();

    this.expenseRequestService.getBillingExpenseRequestByCKSNFile(this.buildExpenseFilter())
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: res => {
          this.inviable = false;
          if (res.status === StatusCode.success && res.body?.length > 0) {
            this.expenseRequestList = (res.body as ExpenseOperationModulRequest[]).map(ex => {
              ex['userName'] = this.formatUserName(ex.operation);
              ex.clearanceDate = ex.clearanceDate ? this.datePip.formatdate(ex.clearanceDate, 'dd-MMM-yy') : 'N/A';
              ex.submitDate = ex.submitDate ? this.datePip.formatdate(ex.submitDate, 'dd-MMM-yy') : 'N/A';
              ex.booking.commodity = ex.booking.commodity || 'N/A';
              (ex.booking as any).consignee = ex.booking.consignee?.name ?? 'N/A';
              (ex.booking as any).shipperExporterSeller = ex.booking.shipperExporterSeller?.name ?? 'N/A';
              (ex.booking as any).customer = ex.booking.customer?.name ?? 'N/A';
              ex['totalAmount'] = ex.expensetemplate.reduce(
                (sum, ele) => sum + Number(ele.Cost) * Number(ele.quantity), 0
              );
              if (ex.booking) {
                const { bizPartner, truckNo } = this.buildTruckInfo(ex);
                ex['bizPartner'] = bizPartner;
                ex['truckNo'] = truckNo;
              }
              return ex;
            });
          } else {
            this.ifExpense = false;
            if (!res.body?.length && this.partnerExpenseRequestList.length === 0) {
              this.matSnackbar.open("This billing doesn't have expenses yet!", 'invalid', { duration: 3000 });
            }
          }
        },
        error: err => {
          this.inviable = false;
          console.error('Error loading expense requests', err);
        }
      });
  }

  private buildExpenseFilter(): CriterialFilter {
    const filter = new CriterialFilter();
    filter.CKSNFile = this.billingRequest.CKSNFile?.toUpperCase().trim();
    filter.isViewAll = this.expPermission.isViewAll;
    filter.isDepartment = this.expPermission.isDepartment;
    filter.departmentID = this.user.group.departmentID;
    filter.groupID = this.user.group.ID;
    filter.operationID = this.user.ID;
    return filter;
  }

  private buildTruckInfo(ex: ExpenseOperationModulRequest): { bizPartner: string; truckNo: string } {
    const containers = ex.booking.container;
    const clearanceDate = new Date(ex.clearanceDate);
    let bizPartner = '';
    let truckNo = '';
    let truckCount = 0;

    containers.forEach(con => {
      const clearance = new Date(con.clearanceDate);
      if (clearanceDate == null || clearance.toDateString() !== clearanceDate.toDateString()) return;

      const bizPartnerList = containers.filter(
        item => item.bizpartner && con.bizpartner &&
          item.bizpartner.name === con.bizpartner.name &&
          con.isActive === 1
      );
      bizPartnerList.forEach(c => c.isActive = 0);

      if (bizPartnerList.length > 0) {
        bizPartner += `${con.bizpartner.name}*${bizPartnerList.length} / `;
      }
      if (con.truck?.plateNo) {
        truckCount++;
        truckNo += `${con.truck.plateNo} / `;
      }
    });

    const truckPrefix = truckCount > 0 ? `Truck*${truckCount} / ` : '';
    return {
      bizPartner: bizPartner.slice(0, -3),
      truckNo: (truckPrefix + truckNo).slice(0, -3),
    };
  }

  getExpenseStatuses() {
    this.predataService.getPreDefinedsByCriterial(Criterial.expense_status).pipe(takeUntil(this.destroy$)).subscribe({
      next: res => {
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.expenseStatuses = res.body;
        }
      },
      error: err => console.error('Error loading expense statuses', err)
    });
  }

  async getPartnerExpense() {
    this.filter.isViewAll = true;
    this.filter.CKSNFile = this.billingRequest.CKSNFile ? this.billingRequest.CKSNFile.toUpperCase().trim() : "";
    this.portalInviable = true;
    const status = await this.loginPortal();
    if (status) {
      this.partnerPortalService.getPortalRequestByFile(this.filter).pipe(takeUntil(this.destroy$)).subscribe({
        next: res => {
          this.partnerExpenseRequestList = [];
          this.portalInviable = false;
          if (res.status == StatusCode.success && res.body.length > 0) {
            this.formatPortalPartner(res.body);
            this.matSnackbar.open("Expense Partner Linked", "Close", { duration: 4000 });
          } else {
            this.matSnackbar.open("This billing doesn't have expenses partner yet!", "Close", { duration: 4000 });
          }
        },
        error: err => {
          this.portalInviable = false;
          console.error('Error loading partner expense requests', err);
        }
      });

      this.partnerPortalService.getPartnerPortalStatus(Criterial.portal_status).pipe(takeUntil(this.destroy$)).subscribe({
        next: res => {
          if (res.status == StatusCode.success && res.body.length > 0) {
            this.portalStatuses = res.body;
          }
        },
        error: err => console.error('Error loading portal statuses', err)
      });
    }
  }

  async formatPortalPartner(data: PartnerPortalModel[]): Promise<void> {
    for (const ex of data) {
      ex.booking = await this.getBookingPartnerByID(ex.bookingID);
      if (ex.user) {
        ex.user.firstName = ex.user.firstName ? ex.user.firstName.toLowerCase() : "";
        ex.user.firstName = ex.user.firstName[0]?.toUpperCase() + ex.user.firstName.slice(1);
        ex.user.lastName = ex.user.lastName ? ex.user.lastName.toUpperCase() : "";
      }

      ex.approveBy = await this.getApproveByID(ex.approveID);
      if (ex.approveBy) {
        ex.approveBy.firstName = ex.approveBy.firstName ? ex.approveBy.firstName.toLowerCase() : "";
        ex.approveBy.firstName = ex.approveBy.firstName[0]?.toUpperCase() + ex.approveBy.firstName.slice(1);
        ex.approveBy.lastName = ex.approveBy.lastName ? ex.approveBy.lastName.toUpperCase() : "";
      }

      // sum total amount expense item
      let totalAmount = 0;
      ex.portalServiceItem.forEach(ele => {
        totalAmount = totalAmount + (Number(ele.cost) * Number(ele.quantity));
      });
      ex["totalAmount"] = totalAmount;

      // show truck information
      if (ex.booking) {
        let container = ex.booking.container;
        let bizPartner = "";
        let truckNo = "";
        let biz_partner = "";
        let truck_no = "";
        let truck_number = 0;
        let bizPartnerList = [];
        let clearanceDate = new Date(ex.clearance_date);
        container.forEach(con => {
          let clearance = new Date(con.clearanceDate);
          bizPartnerList = container.filter(item => item.bizpartner && con.bizpartner && item.bizpartner.name == con.bizpartner.name && con.isActive == 1);
          // check clearance date
          if (clearance.toDateString() == clearanceDate.toDateString() && clearanceDate != null) {
            bizPartnerList.forEach(c => c.isActive = 0);
            // check biz partner
            if (bizPartnerList.length > 0) {
              biz_partner += con.bizpartner.name + "*" + bizPartnerList.length + " / ";
            }

            if (con.truck && con.truck.plateNo) {
              truck_number += 1;
              truck_no += con.truck.plateNo + " / ";
            }
          }
        });

        // set value
        bizPartner = biz_partner.slice(0, -3);
        let truck = truck_number > 0 ? "Truck*" + truck_number + " / " : "";
        truckNo = truck ? truck + truck_no.slice(0, -3) : truck_no.slice(0, -3);
        ex["bizPartner"] = bizPartner;
        ex["truckNo"] = truckNo;
      }
    }

    this.partnerExpenseRequestList = data;
  }

  getBookingPartnerByID(bookingID: number): Promise<any> {
    return new Promise((resolve) => {
      this.bookingService.getBookingPartnerByID(bookingID).subscribe({
        next: (res) => {
          if (res.status == StatusCode.success && res.body.length > 0) {
            resolve(res.body[0]);
          } else {
            resolve(undefined);
          }
        },
        error: (err) => {
          console.error('Error fetching booking:', err);
          resolve(undefined);
        }
      });
    });
  }

  getApproveByID(approveID: number): Promise<any> {
    return new Promise((resolve) => {
      this.userService.getApproveByID(approveID).subscribe({
        next: (res) => {
          if (res.status == StatusCode.success && res.body.length > 0) {
            resolve(res.body[0]);
          } else {
            resolve(undefined);
          }
        },
        error: (err) => {
          console.error('Error fetching approver', err);
          resolve(undefined);
        }
      });
    });
  }

  async loginPortal(): Promise<boolean> {
    let portal_token = this.sessionService.getAcTokenPortal();
    let isTokenExpired = portal_token ? this.jwtService.isTokenExpired(portal_token) : true;

    if (isTokenExpired) {
      let user = new UserModel();
      user.userName = environment_portal.portal_user;
      user.password = environment_portal.portal_password;
      try {
        const res = await this.userService.loginPortal(user).pipe(take(1)).toPromise();
        if (res && res.status === StatusCode.success) {
          this.sessionService.setAcTokenPortal(res.body[0].access_token);
        }
        return true;
      } catch {
        return false;
      }
    }
    return true;
  }

  // compair status for display
  onLoadingStatus(status: { value: string; }) {
    let billStatus = status.value.toLocaleLowerCase()
    if (billStatus == Criterial.status_draft.toLocaleLowerCase()) {
      this.billingStatus = Criterial.status_draft

    } else if (billStatus == Criterial.status_reject.toLocaleLowerCase()) {
      this.billingStatus = Criterial.status_reject

    } else if (billStatus == Criterial.status_submitted.toLocaleLowerCase()) {
      this.billingStatus = Criterial.status_submit

    } else if (billStatus == Criterial.status_approved.toLocaleLowerCase()) {
      this.billingStatus = Criterial.status_approve

    } else if (billStatus == Criterial.status_completed.toLocaleLowerCase()) {
      this.billingStatus = Criterial.status_complete
    }
  }

  // on load billing service item
  async loadRateService(): Promise<void> {
    this.rateServiceList = [];
    const res = await this.rateService.getAllListRateservice()
      .pipe(take(1)).toPromise();
    if (res && res.status == StatusCode.success && res.body.length > 0) {
      res.body.forEach(service => {
        if (service.serviceMode && this.modeType) {
          if (service.serviceMode.type.toLocaleLowerCase() == this.modeType.toLocaleLowerCase()) {
            let existing = this.rateServiceList.filter(ex => ex.ID == service.ID);
            if (existing.length == 0) {
              this.rateServiceList.push(service);
            }
          }
        }
      });

      // short service item by billing type RE and CRN
      let billType = this.billingRequest.billingType ? this.billingRequest.billingType.type : "";
      if (billType == "DI" || billType == "CR") {
        this.rateServiceList = this.rateServiceList.filter(service => service.main_service == "REIMBURSEMENT");
      }

      if (this.rateSelected) {
        this.filterRate = this.billingDetailForm.get('serviceName').valueChanges.pipe(
          startWith(''),
          map(value => typeof value === 'string' ? value : value ? value.name : ''),
          map(name => name ? this.onfilterserviceoperation(name) : this.rateServiceList.slice())
        );
      } else {
        this.filterRate = this.billingDetailForm.get('serviceNameEdit').valueChanges.pipe(
          startWith(''),
          map(value => typeof value === 'string' ? value : value ? value.name : ''),
          map(name => name ? this.onfilterserviceoperation(name) : this.rateServiceList.slice())
        );
      }
    }
  }

  onfilterserviceoperation(val: string): BillingRateModel[] { return this.rateServiceList.filter(tem => (tem.Kh_name + "" + tem.En_name).toLowerCase().includes(val.toLowerCase())) }
  displayFnServiceOps(rateService: BillingRateModel) {
    return rateService ? rateService.Kh_name + " " + rateService.En_name : undefined;
  }

  // select service item
  onSelectionServiceChanged(event: any, row: any) {
    if (event.option.value) {
      let data = event.option.value;
      this.rateItem.ratesBilling = data;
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

  onClickGetInvoice(): void {
    this.clickGetInvoice$.next();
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
          this.billingRequest.invoiceNumber = this.billingRequest.billingType.type;
        }

        let status = this.onValidationGetInvoice(this.billingRequest);
        if (status) {
          this.billingService.getBillingInvoice(this.billingRequest).pipe(takeUntil(this.destroy$)).subscribe({
            next: res => {
              if (res.status == StatusCode.success) {
                this.billingRequest.invoiceNumber = res.body[0].invoiceNumber;
                this.matSnackbar.open(res.status, res.status, { duration: 4000 });
              } else {
                this.matSnackbar.open(res.body[0], res.status, { duration: 4000 });
              }
            },
            error: err => console.error('Error getting invoice number', err)
          });
        }
      }
    })
  }

  // validation Get Invoice Number
  onValidationGetInvoice(billing: BillingModuleRequest) {
    let status = true;

    if (billing.exchangeRate <= 0 && billing.billingType.typeCode == 2) {
      status = false;
      this.matSnackbar.open("Exchange Rate can't be zero!", "invalid", {
        duration: 3000,
      });
    }

    return status;
  }

  // checking status
  onClick_BtnStatus(billingStatus: any) {
    this.billingStatus = billingStatus;

    if (this.ifReject) {
      this.onClick_updateStatus();
    } else {
      this.onClickSaveBilling();
    }
  }

  // update billing status
  onClick_updateStatus() {
    this.getBillingStatus();
    let title = "Are you sure to " + this.billingStatus + " ?";
    let text = "You won't be able to revert this!";
    if (this.billingRequest.remark) {
      swal({
        title: title,
        html: text,
        type: 'warning',
        showCancelButton: true,
        confirmButtonClass: 'btn btn-info',
        cancelButtonClass: 'btn btn-default',
        confirmButtonText: 'Yes',
        buttonsStyling: false
      }).then((result) => {
        if (result.value) {
          let user = this.session.getLoginSession() as UserModel;
          let newDate = this.datePip.formatdate(new Date(), 'yyyy-MM-dd hh:mm aa');
          let billing = new BillingModuleRequest();
          billing.ID = this.billingRequest.ID;
          billing.invoiceNumber = this.billingRequest.invoiceNumber;
          billing.operationID = this.billingRequest.operationID;
          billing.operation = this.billingRequest.operation;
          billing.billingStatusID = this.billingRequest.billingStatusID;
          billing.modify_date = newDate;
          billing.lastmodify_by = user.lastName.toUpperCase() + " " + user.firstName[0].toUpperCase() + user.firstName.substring(1).toLowerCase();
          billing.remark = this.billingRequest.remark;

          let num = 0;
          if (billing.billingStatusID == Criterial.billing_status_reject) {
            num++
            billing.numOfReject = this.billingRequest.numOfReject + num;
            billing.isRequestReject = false;
          }

          this.isSaving = true;
          this.billingService.updateBillingStatusByID(billing).pipe(takeUntil(this.destroy$)).subscribe({
            next: res => {
              this.isSaving = false;
              if (res.status == StatusCode.success) {
                this.matSnackbar.open(res.status, res.status, { duration: 3000 });
                this.router.navigate(["/billing-summary"]);
              } else {
                this.matSnackbar.open(res.status.toString(), "invalid", { duration: 3000 });
              }
            },
            error: err => {
              this.isSaving = false;
              console.error('Error updating billing status', err);
            }
          });
        }
      })
    } else {
      this.matSnackbar.open("Please input remark!", "invalid", {
        duration: 3000,
      });
    }
  }

  // ================== print billing request ==================
  @HostListener('document:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent): void {
    // Check if Ctrl + P is pressed
    if (event.ctrlKey && (event.key === 'p' || event.key === 'P' || event.key === 'ផ' || event.key === 'ភ')) {
      event.preventDefault(); // Prevent the default browser behavior for Ctrl + P (printing)
      this.print_page(); // Call your function when Ctrl + P is pressed

    } else if (event.key === "Escape") {
      this.router.navigate(["./billing-summary"]);
    }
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
    if (this.billingRequest.booking == null) {
      this.matSnackbar.open("Could not download with blank booking number!", "Invalid", {
        duration: 4000
      });
    } else {
      this.print_page();
    }
  }

  // on print page billing form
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

  // on click clone billing
  async onClick_CloneBilling(): Promise<void> {
    this.isClone = true;
    this.isEdit = '0';

    this.resetBillingRequestForClone();
    this.resetBookingInfoDisplay();
    this.resetServiceItemsForClone();

    this.billingDetailForm.get('billing_date').setValue(new Date());
    this.billingDetailForm.get('CKSNFile').setValue(null);
    this.getMinDueDate();
    this.durationsChange(this.durations);
    this.getValidateBillingDate(new Date());
    this.checkInvoiceNumber = this.hasNumber(this.billingRequest.invoiceNumber);

    await this.getUpdateVatAmount();
    this.getTotalBilling();

    this.matSnackbar.open('Invoice has been cloned!', 'Success', { duration: 4000 });
  }

  private resetBillingRequestForClone(): void {
    // Remove IDs and booking linkage so the API treats this as a new record
    delete this.billingRequest.ID;
    delete this.billingRequest.approveID;
    delete this.billingRequest.completeID;
    delete this.billingRequest.bookingID;
    delete this.billingRequest.booking;
    delete this.billingRequest.subBooking;

    // Remove all dates — new record will get fresh timestamps
    delete this.billingRequest.createdDate;
    delete this.billingRequest.invoice_date;
    delete this.billingRequest.modify_date;
    delete this.billingRequest.submitDate;
    delete this.billingRequest.approve_date;
    delete this.billingRequest.complete_date;
    delete this.billingRequest.clearance_date;
    delete this.billingRequest.delivery_date;

    // Reset editable fields to defaults
    this.billingRequest.invoiceNumber = '';
    this.billingRequest.CKSNFile = '';
    this.billingRequest.billingStatusID = Criterial.billing_status_draft;
    this.billingRequest.remark = '';
    this.billingRequest.reference = '';
    this.billingRequest.jobNumber = '';
    this.billingRequest.incNumber = '';
    this.billingRequest.memo = '';
    this.billingRequest.numOfReject = 0;
    this.billingRequest.deposit = 0;
    this.billingRequest.containerSize = '';
    this.billingRequest.container = '';

    // Assign current user as the operation owner
    this.billingRequest.operation = this.user;
    this.billingRequest.operationID = this.user.ID;
    this.userName = this.formatUserName(this.user);
  }

  private resetBookingInfoDisplay(): void {
    const blank = 'N/A';
    this.consignee = blank;
    this.shipper = blank;
    this.pol = blank;
    this.pod = blank;
    this.commodity = blank;
    this.etaPOD = blank;
    this.etdPOL = blank;
    this.demDue = blank;
    this.detDue = blank;
    this.term = blank;
    this.mode = blank;
    this.mbl = blank;
    this.bookingNumber = blank;
    this.modeType = blank;
    this.clearanceDate = blank;
    this.deliveryDate = blank;
  }

  private resetServiceItemsForClone(): void {
    const isVatApplicable = this.billingRequest.billingType?.typeCode !== 1;
    const vatRate = this.billingRequest.vat / 100;

    this.billingRequest.rateService.forEach(service => {
      delete service.ID;
      delete service.billingID;
      service.createdDate = new Date();

      if (isVatApplicable && service.vatAmount > 0) {
        const raw = Number(service.Cost) * Number(service.quantity) * vatRate;
        service.vatAmount = raw > 0 ? Number(raw.toFixed(2)) : raw;
      }
    });
  }

  private formatUserName(user: UserModel): string {
    const last = user.lastName.toUpperCase();
    const first = user.firstName[0].toUpperCase() + user.firstName.substring(1).toLowerCase();
    return `${last} ${first}`;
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
    dialogRef.afterClosed().pipe(take(1)).subscribe(result => {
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

  // update expense request status
  updateExpenseStatus(expenseRequest: ExpenseOperationModulRequest, expenseStatusID: number) {
    if (expenseStatusID == this.expenseStatusRejectID && !expenseRequest.feedback) {
      this.matSnackbar.open("Please add expense remark!", "Close");
      return;
    }

    let newDate = this.datePip.formatdate(new Date(), 'yyyy-MM-dd hh:mm aa');
    expenseRequest.expenseStatusID = expenseStatusID;
    expenseRequest.modify_date = newDate;
    expenseRequest.lastmodify_by = this.user.lastName + " " + this.user.firstName;

    if (expenseStatusID == this.expenseStatusApproveID) {
      expenseRequest.approveID = this.user.ID;
      expenseRequest.approve_date = newDate;
    }

    if (expenseStatusID == this.expenseStatusRejectID) {
      let num = 0;
      num++
      expenseRequest.numOfReject = expenseRequest.numOfReject + num;
    }

    this.expenseRequestService.updateExpenseStatus(expenseRequest).pipe(takeUntil(this.destroy$)).subscribe({
      next: res => {
        if (res.status == StatusCode.success) {
          expenseRequest.expenseStatus = this.expenseStatuses.find(status => status.ID == expenseRequest.expenseStatusID);
          let status = this.onValidateExitForm();
          if (status) {
            this.router.navigate(["/billing-summary"]);
          }
          this.matSnackbar.open(res.status, res.status, { duration: 4000 });
        } else {
          this.matSnackbar.open(res.body[0].toString(), "Close");
        }
      },
      error: err => console.error('Error updating expense status', err)
    });
  }

  updatePartnerPortalStatus(partnerRequest: PartnerPortalModel, partnerPortalStatusID: number) {
    if (partnerPortalStatusID == this.partnerStatusRejectID && !partnerRequest.remark) {
      this.matSnackbar.open("Please add portal remark!", "Close");
      return;
    }

    let newDate = this.datePip.formatdate(new Date(), 'yyyy-MM-dd hh:mm aa');
    partnerRequest.portalStatusID = partnerPortalStatusID;
    partnerRequest.modify_date = newDate;
    partnerRequest.modify_by = this.user.lastName + " " + this.user.firstName;

    if (partnerPortalStatusID == this.partnerStatusApproveID) {
      partnerRequest.approveID = this.user.ID;
      partnerRequest.approve_date = newDate;
    }

    if (partnerPortalStatusID == this.partnerStatusRejectID) {
      let num = 0;
      num++
      partnerRequest.rejectNo = partnerRequest.rejectNo + num;
    }

    this.partnerPortalService.updatePartnerPortalStatus(partnerRequest).pipe(takeUntil(this.destroy$)).subscribe({
      next: res => {
        if (res.status == StatusCode.success) {
          partnerRequest.portalStatus = this.portalStatuses.find(status => status.ID == partnerRequest.portalStatusID);
          let status = this.onValidateExitForm();
          if (status) {
            this.router.navigate(["/billing-summary"]);
          }
          this.matSnackbar.open(res.status, res.status, { duration: 4000 });
        } else {
          console.error('Error updating partner portal status', res.body);
          this.matSnackbar.open(res.body[0].toString(), "Close");
        }
      },
      error: err => console.error('Error updating partner portal status', err)
    });
  }

  // copy text
  copyText(text: string) {
    if (text) {
      this.clipboard.copy(text);
      this.matSnackbar.open("Copied", "Success", { duration: 3000 });
    }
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
        this.billingService.getBillingPreviousMonthInvoice(this.billingRequest).pipe(takeUntil(this.destroy$)).subscribe({
          next: res => {
            if (res.status == StatusCode.success) {
              this.billingRequest.invoiceNumber = res.body[0].invoiceNumber;
              this.matSnackbar.open(res.status, res.status, { duration: 4000 });
            } else {
              this.matSnackbar.open(res.body[0], res.status, { duration: 4000 });
            }
          },
          error: err => console.error('Error getting previous month invoice', err)
        });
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

  // validation exit form
  onValidateExitForm() {
    let status = true;
    let isNotExpenseApprove = this.expenseRequestList.filter(el => el.expenseStatusID != this.expenseStatusApproveID);
    let isNotPartnerExpenseApprove = this.partnerExpenseRequestList.filter(el => el.portalStatusID != this.partnerStatusApproveID);

    if (isNotExpenseApprove.length > 0) {
      status = false;
    }

    if (isNotPartnerExpenseApprove.length > 0) {
      status = false;
    }

    if (this.billingStatusID != this.billingStatusApproveID) {
      status = false;
    }

    return status;
  }

  async onCheckShippingMode(mode: string): Promise<boolean> {
    if (!mode) return false;

    return this.airExportModeList.some(item =>
      item.value.toLowerCase().includes(mode.toLowerCase())
    );
  }

  onDropRow(event: CdkDragDrop<RateServiceModel[]>): void {
    moveItemInArray(this.billingRequest.rateService, event.previousIndex, event.currentIndex);

    // Assign sortOrder based on new index for every item
    this.billingRequest.rateService.forEach((item, index) => {
      item.sortOrder = index + 1;
    });
  }
}
