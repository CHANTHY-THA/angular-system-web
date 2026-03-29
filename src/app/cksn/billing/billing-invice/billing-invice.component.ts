import { Component, HostListener, OnInit, OnDestroy, ViewChild, AfterViewInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, Router } from '@angular/router';
import { UserModel } from 'src/app/model/user.model';
import { Criterial } from 'src/app/services/predata/criterial';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';
import { BillingTypeDialogComponent } from '../billing-form/billing-type-dialog/billing-type-dialog.component';
import { MatSort } from '@angular/material/sort';
import { MatPaginator } from '@angular/material/paginator';
import { MatTable, MatTableDataSource } from '@angular/material/table';
import { PredataService } from 'src/app/services/predata/predata.service';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { FormControl, FormGroup } from '@angular/forms';
import { PreData } from 'src/app/model/pre.data';
import { BillingModuleRequest } from 'src/app/model/billing.model';
import { BillingService } from 'src/app/services/billing/billing.service';
import { BillingPrintPageService } from '../../print-page-component/billing-print-page';
import { UserService } from 'src/app/services/user/user.service';
import { Observable, Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged, map, startWith, take, takeUntil } from 'rxjs/operators';
import swal from 'sweetalert2';
import { SelectionModel } from '@angular/cdk/collections';
import { CustomerModel } from 'src/app/model/customer.model';
import { CustomerService } from 'src/app/services/customer/customer.service';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { SettingService } from 'src/app/services/setting/setting.service';
import { SettingModel } from 'src/app/model/setting.model';
import { MandatoryCustomerModel } from 'src/app/model/mandatory_customer.model';
import { ImportModalComponent } from './import-modal/import-modal.component';
import { BaseComponent } from '../../baseComponent';

interface BillingStatusPayload {
  ID: number;
  billingStatusID: number;
  numOfReject: number;
  isRequestReject: boolean;
  completedNumber: number;
  modify_date: string;
  lastmodify_by: string;
  submitDate?: string;
  invoice_date?: string;
  approveID?: number;
  approve_date?: string;
  completeID?: number;
  complete_date?: string;
}

export interface DateFilter {
  value: string
  label: string
}

@Component({
  selector: 'app-billing-invice',
  templateUrl: './billing-invice.component.html',
  styleUrls: ['./billing-invice.component.scss']
})
export class BillingInvoiceComponent extends BaseComponent implements OnInit, AfterViewInit, OnDestroy {
  displayedColumns: string[] = ['checkbox', 'invoiceNumber', 'CKSNFile', 'billing_to', 'shippingmode', 'totalAmount', 'remark', 'bk_user', 'user', 'approve_by', 'billing_date', 'submitDate', 'modify_date', 'status', 'action'];
  public dataSourceBilling: MatTableDataSource<BillingModuleRequest> = new MatTableDataSource();

  @ViewChild('tblBilling', { static: false }) tblBilling: MatTable<any>;
  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;

  selection = new SelectionModel<BillingModuleRequest>(true, []);
  billingStatusList: PreData[] = [];
  billingStatusUpdate: PreData[] = [];
  showDeliveryPlaceList: PreData[] = [];
  showInvoiceBillingList: PreData[] = [];
  mandatoryData: MandatoryCustomerModel[] = [];
  isCustomerMaersk: MandatoryCustomerModel[] = [];

  pageLength = 0;
  pageSize = 30;
  pageSizeOptions: number[] = [30, 50, 100];
  userID: number;
  groupID: number;
  filter: CriterialFilter;
  billingID: number;
  operation: any;
  invoiceNo: string;
  filteredUserOperation: Observable<UserModel[]>;
  filteredUserOperationFilter: Observable<UserModel[]>;
  userList: UserModel[];
  userListFilter: UserModel[];
  customersList: CustomerModel[];
  filteredCustomer: Observable<CustomerModel[]>;
  userSettings = new SettingModel();

  criterial = "";
  permissionStatus = "";
  billingStatus = '';
  selectedStatusID: number;
  isFilter = false;
  isRequestReject = false;
  loading = false;
  isSearching = false;
  exportSuccess = 0;
  checked = false;
  exportStatus = false;
  progress: number = 0;
  startTime: number = 0;
  elapsedTime: string = "";

  // update status progress
  updateInProgress = false;
  updateProgressText = '';
  updatePhase: 'updating' | 'pdf' | '' = '';
  updatePdfProgress = 0;
  updatePdfTotal = 0;
  alert = "";
  isFocused: boolean = false;
  isTruckingFormat: boolean = false;
  module = "Billing";
  billingFormat = "billingFormat";
  search$ = new Subject<string>();
  private readonly destroy$ = new Subject<void>();

  dateFilter: DateFilter[] = [
    { label: "Create Date", value: "create_date" },
    { label: "Billing Date", value: "billing_date" },
    { label: "Submit Date", value: "submit_date" },
    { label: "Approve Date", value: "approve_date" },
    { label: "Complete Date", value: "complete_date" }
  ]

  draftStatusID = Criterial.billing_status_draft;
  rejectStatusID = Criterial.billing_status_reject;
  submitStatusID = Criterial.billing_status_submitted;
  approveStatusID = Criterial.billing_status_approved;
  completeStatusID = Criterial.billing_status_completed;

  filterForm = new FormGroup({
    fromDate: new FormControl(),
    toDate: new FormControl(),
    billingStatusID: new FormControl(),
    userOperation: new FormControl(),
    userOperationFilter: new FormControl(),
    selectionDate: new FormControl("create_date"),
    billingTo: new FormControl(),
  });

  constructor(
    public router: Router,
    private readonly datePip: DateFormatPipe,
    private readonly dialog: MatDialog,
    private readonly matSnackbar: MatSnackBar,
    private readonly predataService: PredataService,
    private readonly billingService: BillingService,
    private readonly printBillingService: BillingPrintPageService,
    private readonly userService: UserService,
    private readonly customerService: CustomerService,
    private readonly activateRoute: ActivatedRoute,
    private readonly settingService: SettingService
  ) { super(router) }

  ngOnInit(): void {
    this.user = this.session.getLoginSession() as UserModel;
    this.userID = this.user.ID;
    this.groupID = this.user.group.ID;
    this.permission = this.user.group.groupPermission.find(res => res.pageID == Criterial.billingsummaryID);

    if (this.permission?.isView) {
      this.loading = true;
      this.loadPredata();
      this.initFilter();
      this.getListOperationBilling();
      this.getListOperationFilter();
      this.loadListCustomers(Criterial.type_of_customer);
      this.initializeGlobalSearch();
    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  //select checkbox
  isAllSelected() {
    const numSelected = this.selection.selected.length;
    const numRows = this.dataSourceBilling.filteredData.filter(row => this.isSelectable(row)).length;
    return numSelected === numRows;
  }

  masterToggle() {
    this.isAllSelected() ? this.selection.clear() : this.dataSourceBilling.filteredData.forEach(row => {
      if (this.isSelectable(row)) {
        this.selection.select(row);
      }
    });
  }

  // check billing status is disabled
  isSelectable(element: BillingModuleRequest): boolean {
    const p = this.permission;
    const s = element.billingStatusID;
    const r = element.isRequestReject;

    return !(
      (!p.isViewAll && p.isSubmit && s !== this.draftStatusID) ||
      (p.isSubmit && s === this.draftStatusID && element.operationID !== this.user.ID) ||
      (p.isViewAll && p.isApprove && !r && s !== this.submitStatusID) ||
      (p.isViewAll && p.isComplete && s !== this.approveStatusID) ||
      (p.isViewAll && p.isApprove && r &&
        s !== this.approveStatusID &&
        s !== this.completeStatusID
      )
    );
  }

  ngAfterViewInit() {
    this.dataSourceBilling.sort = this.sort;
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  initializeGlobalSearch() {
    this.search$
      .pipe(debounceTime(400), distinctUntilChanged(), takeUntil(this.destroy$))
      .subscribe({ next: value => this.onClick_Search(value) });
  }

  applyFilter(event: any) {
    this.selection.clear();
    const filterValue = (event.target as HTMLInputElement).value.trim();
    this.dataSourceBilling.filter = filterValue.toLowerCase();

    if (filterValue === '') {
      this.initFilter();
      return;
    }

    // global search
    this.search$.next(filterValue);
  }

  refreshData(value: string) {
    this.dataSourceBilling.data = [];
    this.dataSourceBilling.filter = value;
    this.initFilter();
    this.selection.clear();
  }

  initFilter() {
    this.filter = new CriterialFilter();
    const fromDate = new Date();
    fromDate.setDate(fromDate.getDate() - 30);
    this.filter.fromDate = this.datePip.formatdate(fromDate, "yyyy-MM-dd");

    const toDate = new Date();
    this.filter.toDate = this.datePip.formatdate(toDate, "yyyy-MM-dd");

    this.filterForm.get("fromDate").setValue(fromDate);
    this.filterForm.get("toDate").setValue(toDate.toISOString());

    if ((this.permission.isDraft || this.permission.isSubmit) && !this.permission.isComplete) {
      this.filter.billingStatusID = Criterial.billing_status_draft;  // Operation
      this.permissionStatus = Criterial.status_submit;
      this.selectedStatusID = Criterial.billing_status_submitted;

    } else if (this.permission.isApprove) { // Team Leader
      this.filter.billingStatusID = Criterial.billing_status_submitted;
      this.permissionStatus = Criterial.status_approve;
      this.selectedStatusID = Criterial.billing_status_approved;

    } else if (this.permission.isComplete) { // Accounting 
      this.filter.billingStatusID = Criterial.billing_status_approved;
      this.permissionStatus = Criterial.status_complete;
      this.selectedStatusID = Criterial.billing_status_completed;

    } else if (this.permission.isViewAll) { // Admin management
      this.filter.billingStatusID = Criterial.allValue;
    }

    this.filter.userID = Number.parseInt(this.session.getUID());
    this.filter.groupID = this.groupID;
    this.filter.pageIndex = 0;
    this.filter.pageSize = this.pageSize;
    this.filter.departmentID = this.user.group.departmentID;
    this.filter.isDepartment = this.permission.isDepartment;
    this.filter.isViewAll = this.permission.isViewAll;

    // check is reject billing
    const reject = this.activateRoute.snapshot.queryParamMap.get('reject');
    this.filter.isRequestReject = reject === "true";
    this.isRequestReject = reject === "true";

    if (reject === "true") {
      this.getRequestRejectBillingList(this.filter);
      this.getCountRequestRejectBilling(this.filter);
      return;
    }

    this.getBillingRequestList(this.filter);
  }

  getRequestRejectBillingList(filter: CriterialFilter) {
    this.dataSourceBilling.data = [];
    this.billingService.getRequestRejectBillingList(filter)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: res => {
          this.loading = false;
          if (res.status == StatusCode.success && res.body.length > 0) {
            const result = res.body[0];
            result.data.forEach(el => this.mapBillingDisplayNames(el as BillingModuleRequest));
            this.dataSourceBilling.data = result.data;
            this.pageLength = result.total;
          }
        },
        error: err => { this.loading = false; console.error('Error loading reject billing list', err); }
      });
  }

  getCountRequestRejectBilling(filter: CriterialFilter) {
    this.billingService.getCountRequestRejectBilling(filter)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: res => {
          if (res.status == StatusCode.success && res.body.length > 0) {
            this.pageLength = res.body[0];
          }
        },
        error: err => console.error('Error loading reject billing count', err)
      });
  }

  paginatorEvent(event: { pageIndex: number; pageSize: number }) {
    const pageIndex = event.pageIndex * event.pageSize;
    this.filter.pageIndex = pageIndex;
    this.filter.pageSize = event.pageSize;
    this.selection.clear();

    if (this.isFilter) {
      this.getBillingRequestByFilter(this.filter);

    } else if (this.isRequestReject) {
      this.getRequestRejectBillingList(this.filter);

    } else {
      this.getBillingRequestList(this.filter);
    }
  }

  // get list billing
  getBillingRequestList(dataFilter: CriterialFilter) {
    this.loading = true;
    this.dataSourceBilling.data = [];
    if (dataFilter.fromDate && dataFilter.toDate) {
      this.billingService.getBillingRequestList(dataFilter)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: res => {
            this.loading = false;
            if (res.status == StatusCode.success && res.body.length > 0) {
              const result = res.body[0];
              result.data.forEach(el => this.mapBillingDisplayNames(el as BillingModuleRequest));
              this.dataSourceBilling.data = result.data;
              this.pageLength = result.total;
            }
          },
          error: err => { this.loading = false; console.error('Error loading billing list', err); }
        });
    }
  }

  // load customers
  loadListCustomers(customerType: Criterial) {
    this.customerService.getCustomerByType(customerType)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: res => {
          if (res.status == StatusCode.success && res.body.length > 0) {
            if (customerType == Criterial.type_of_customer) {
              try {
                res.body.forEach(cus => cus.name = cus.name.toUpperCase());
                this.customersList = res.body;
                const pre = new CustomerModel();
                pre.ID = Criterial.allValue;
                pre.name = Criterial.all;
                this.customersList.unshift(pre);
                this.filteredCustomer = this.filterForm.get('billingTo').valueChanges.pipe(
                  startWith(''),
                  map(value => typeof value === 'string' ? value : value ? value.name : ''),
                  map(name => name ? this.onFilteredCustomers(name) : this.customersList.slice())
                );
                this.filterForm.get('billingTo').setValue(this.customersList[0]);
              } catch (err) {
                console.error('Error setting up customer filter', err);
              }
            }
          }
        },
        error: err => console.error('Error loading customers', err)
      });
  }

  displayCustomer(customer: CustomerModel) { return customer ? (customer.name) : undefined }
  onSelectionCustomerChanged(event: MatAutocompleteSelectedEvent) {
    if (event.option.value) {
      let customer = event.option.value as CustomerModel;
      this.filter.customerID = customer.ID;
    }
  }
  onFilteredCustomers(name: string): CustomerModel[] { return this.customersList.filter(cus => cus.name.toLowerCase().includes(name.toLowerCase())) }


  // on filter billing request
  onFilter() {
    if (this.filter) {
      this.exportSuccess = 0;
      this.progress = 0;
      this.elapsedTime = "";

      const fromDate = this.filterForm.value.fromDate
      const toDate = this.filterForm.value.toDate
      this.filter.fromDate = this.datePip.formatdate(fromDate, "yyyy-MM-dd")
      this.filter.toDate = this.datePip.formatdate(toDate, "yyyy-MM-dd")
      this.filter.billingStatusID = this.filterForm.value.billingStatusID
      this.filter.userID = this.filterForm.value.userOperationFilter.ID
      this.filter.selectionDate = this.filterForm.value.selectionDate
      this.filter.customerID = this.filterForm.value.billingTo.ID

      this.getBillingRequestByFilter(this.filter);
    }
  }

  // get billing by status
  getBillingRequestByStatus(billingStatusID: number) {
    const fromDate = this.filterForm.value.fromDate;
    const toDate = this.filterForm.value.toDate;
    this.filter.fromDate = this.datePip.formatdate(fromDate, "yyyy-MM-dd");
    this.filter.toDate = this.datePip.formatdate(toDate, "yyyy-MM-dd");
    this.filter.billingStatusID = billingStatusID;
    this.filter.userID = this.filterForm.value.userOperationFilter.ID;
    this.filter.selectionDate = this.filterForm.value.selectionDate;
    this.filter.customerID = this.filterForm.value.billingTo.ID;

    this.getBillingRequestByFilter(this.filter);
  }

  // get billing request by status
  getBillingRequestByFilter(filter: CriterialFilter) {
    this.isFilter = true;
    this.loading = true;
    this.dataSourceBilling.data = [];
    this.selection.clear();
    this.billingService.getBillingRequestByFilter(filter)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: res => {
          this.loading = false;
          if (res.status == StatusCode.success && res.body.length > 0) {
            const result = res.body[0];
            result.data.forEach(el => this.mapBillingDisplayNames(el as BillingModuleRequest));
            this.dataSourceBilling.data = result.data;
            this.pageLength = result.total;
          }
        },
        error: err => { this.loading = false; console.error('Error loading filtered billing list', err); }
      });
  }

  onClick_OpenBooking(id: number) {
    this.router.navigate(["/booking-form", id, "2"]);
  }

  openFormDetail(id: number) {
    this.router.navigate(["/form-detail", id]);
  }

  //on click create new billing request
  onClickNew() {
    const dialogRef = this.dialog.open(BillingTypeDialogComponent, {
      width: '500px',
      data: { message: "Are you sure to create new Billing", title: "Select Billing Type" }
    });
    dialogRef.afterClosed().pipe(take(1)).subscribe(result => {
      if (result != undefined) {
        if (result.id == 1) {
          let billTypeID = result.billingType.ID;
          this.router.navigate(["/create"], {
            queryParams: {
              "type": btoa(billTypeID),
            }
          });
        }
      }
    })
  }

  //on load pre data
  loadPredata() {
    this.predataService.getPreDefinedsByCriterial(Criterial.show_delivery_place)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: res => {
          if (res.status == StatusCode.success && res.body.length > 0) {
            this.showDeliveryPlaceList = res.body;
          }
        },
        error: err => console.error('Error loading delivery place list', err)
      });

    this.predataService.getPreDefinedsByCriterial(Criterial.show_invoice_billing)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: res => {
          if (res.status == StatusCode.success && res.body.length > 0) {
            this.showInvoiceBillingList = res.body;
          }
        },
        error: err => console.error('Error loading invoice billing list', err)
      });

    this.predataService.getPreDefinedsByCriterial(Criterial.billing_status)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: res => {
          if (res.status == StatusCode.success && res.body.length > 0) {
            this.billingStatusList = res.body;
            const pre = new PreData();
            pre.ID = Criterial.allValue;
            pre.value = Criterial.all;
            this.billingStatusList.unshift(pre);
            this.filterForm.get('billingStatusID').setValue(Criterial.allValue);

            res.body.forEach(bill => {
              if (this.permission.isDraft && !this.permission.isComplete && this.draftStatusID == bill.ID)
                this.billingStatusUpdate.push(bill);
              else if (this.permission.isSubmit && !this.permission.isComplete && this.submitStatusID == bill.ID)
                this.billingStatusUpdate.push(bill);
              else if (this.permission.isApprove && (this.approveStatusID == bill.ID || this.rejectStatusID == bill.ID))
                this.billingStatusUpdate.push(bill);
              else if (this.permission.isComplete && this.completeStatusID == bill.ID)
                this.billingStatusUpdate.push(bill);
            });
          }
        },
        error: err => console.error('Error loading billing status', err)
      });

    this.activateRoute.queryParams
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: param => {
          if (param['billing-summary']) {
            const element = JSON.parse(param['billing-summary']);
            element.view = Number.parseInt(atob(element.view));
            this.checked = element.view == 1;
          }
        },
        error: err => console.error('Error reading query params', err)
      });

    // get setting list data
    const filter = {
      'pageID': this.permission.pageID,
      'userID': this.userID
    };

    this.settingService.getSettingByPage(filter)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: res => {
          if (res.status == StatusCode.success && res.body[0] != null) {
            this.userSettings = res.body[0] as SettingModel;
            this.checked = this.userSettings.isViewExpense;
          }
        },
        error: err => console.error('Error loading page settings', err)
      });
  }

  //On Edit Billing By ID
  onClick_edit(id: number) {
    this.router.navigate(['/billing-form', id], { queryParams: { view: this.checked } });
  }

  //delete billing by ID
  onClick_remove(element: BillingModuleRequest) {
    swal({
      title: "Are you sure to delete?",
      text: "You won't be able to revert this!",
      type: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes',
    }).then((result) => {
      if (result.value) {
        const newDate = this.datePip.formatdate(new Date(), 'yyyy-MM-dd hh:mm aa');
        const lastmodify_by = this.formatDisplayName(this.user);

        const billing = {
          "billingID": element.ID,
          "modify_date": newDate,
          "lastmodify_by": lastmodify_by
        }

        this.billingService.removeBilling(billing)
          .pipe(takeUntil(this.destroy$))
          .subscribe({
            next: res => {
              if (res.status == StatusCode.success) {
                this.dataSourceBilling.data.splice(this.dataSourceBilling.data.indexOf(element), 1);
                this.dataSourceBilling.sort = this.sort;
                this.tblBilling.renderRows();
                this.matSnackbar.open('Billing deleted successfully', 'Close', { duration: 3000 });
                this.router.navigate(['/billing-summary']);
              } else {
                this.matSnackbar.open(res.body[0].toString(), 'Close');
              }
            },
            error: err => console.error('Error deleting billing', err)
          });
      }
    });
  }

  // filter billing by invoice or file number
  onClick_Search(criterial: string) {
    this.loading = true;
    this.isSearching = true;
    this.pageLength = 0;
    this.dataSourceBilling.data = [];
    this.selection.clear();

    this.filter.invoiceNumber = criterial == null ? '' : criterial.toUpperCase().trim();
    this.billingService.getBillingRequestByFile(this.filter)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: res => {
          this.loading = false;
          this.isSearching = false;

          if (res.status == StatusCode.success && res.body.length > 0) {
            res.body.forEach(el => this.mapBillingDisplayNames(el as BillingModuleRequest));
            this.dataSourceBilling.data = res.body;
          }
        },
        error: err => {
          this.loading = false;
          this.isSearching = false;
          console.error('Error searching billing', err);
          this.matSnackbar.open('Failed to search billing.', 'Close', { duration: 4000 });
        }
      });
  }

  // get user by billing ID for transfer to other user
  onClickTransferInvoiceNo(element) {
    this.billingService.getBillingRequestByID(element.ID)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: res => {
          if (res.status == StatusCode.success && res.body.length > 0) {
            this.invoiceNo = res.body[0].invoiceNumber;
            this.billingID = res.body[0].ID;
            this.filterForm.get('userOperation').setValue(res.body[0].operation);
          }
        },
        error: err => console.error('Error loading billing for transfer', err)
      });
  }

  // get user that have in billing
  getListOperationBilling() {
    this.userService.getListOperationBilling(this.filter)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: res => {
          if (res.status == StatusCode.success && res.body.length > 0) {
            this.userList = res.body;
            this.filteredUserOperation = this.filterForm.get('userOperation').valueChanges.pipe(
              startWith(''),
              map(value => typeof value === 'string' ? value : value ? value.name : ''),
              map(name => name ? this.onfilteredUserOperation(name) : this.userList.slice())
            );
            this.filterForm.get('userOperation').setValue(this.userList[0]);
            this.userList.forEach(us => this.capitalizeUser(us));
          }
        },
        error: err => console.error('Error loading operation user list', err)
      });
  }

  // get list operation filter
  getListOperationFilter() {
    this.userService.getListOperationBilling(this.filter)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: res => {
          if (res.status == StatusCode.success && res.body.length > 0) {
            this.userListFilter = res.body;
            if (this.permission.isViewAll || this.permission.isDepartment) {
              const pre = new UserModel();
              pre.ID = Criterial.allValue;
              pre.firstName = Criterial.all;
              pre.lastName = '';
              this.userListFilter.unshift(pre);
            } else {
              this.userListFilter = this.userListFilter.filter(us => us.ID == this.user.ID);
            }
            this.filteredUserOperationFilter = this.filterForm.get('userOperationFilter').valueChanges.pipe(
              startWith(''),
              map(value => typeof value === 'string' ? value : value ? value.name : ''),
              map(name => name ? this.onfilteredUserOperationFilter(name) : this.userListFilter.slice())
            );
            this.filterForm.get('userOperationFilter').setValue(this.userListFilter[0]);
            this.userListFilter.forEach(us => this.capitalizeUser(us));
          }
        },
        error: err => console.error('Error loading operation filter user list', err)
      });
  }

  onfilteredUserOperation(val: string): UserModel[] { return this.userList.filter(us => (us.firstName + ' ' + us.lastName).toLowerCase().includes(val.toLowerCase())) }

  onfilteredUserOperationFilter(val: string): UserModel[] { return this.userListFilter.filter(us => (us.firstName + ' ' + us.lastName).toLowerCase().includes(val.toLowerCase())) }

  displayFNUserOperation(us: UserModel) { return us ? us.lastName + " " + us.firstName : undefined; }

  // transfer billing invoice to other user (Management only)
  transferInvoiceNo() {
    const operationID = this.filterForm.value.userOperation.ID;
    const newDate = this.datePip.formatdate(new Date(), 'yyyy-MM-dd hh:mm aa');
    const lastmodify_by = this.formatDisplayName(this.user);
    const billingStatusID = Criterial.billing_status_draft;

    const billing = {
      "billingID": this.billingID,
      "billingStatusID": billingStatusID,
      "operationID": operationID,
      "bookingID": undefined,
      "CKSNFile": "",
      "modify_date": newDate,
      "lastmodify_by": lastmodify_by
    }

    this.billingService.transferInvoiceNo(billing)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: res => {
          if (res.status == StatusCode.success) {
            this.tblBilling.renderRows();
            this.matSnackbar.open(res.body[0], 'Close', { duration: 3000 });
            this.initFilter();
          }
        },
        error: err => console.error('Error transferring invoice number', err)
      });
  }

  //=============On update billing status============
  async onClick_updateStatus(): Promise<void> {
    const billingStatus = this.billingStatusList.find(bill => bill.ID === this.selectedStatusID);
    this.onLoadingStatus(billingStatus);

    const result = await swal({
      title: 'Are you sure to ' + this.billingStatus + ' ?',
      text: `You won't be able to revert this ${this.selection.selected.length} billing!`,
      type: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes',
    });
    if (!result.value) return;

    this.loading = true;
    const isComplete = billingStatus.ID === Criterial.billing_status_completed;
    this.updateInProgress = isComplete;
    this.updatePdfProgress = 0;
    this.updatePdfTotal = 0;
    const total = this.selection.selected.length;
    const newDate = this.datePip.formatdate(new Date(), 'yyyy-MM-dd hh:mm aa');
    const lastmodify_by = this.formatDisplayName(this.user);

    // Phase 1: Updating status (progress card only shown for Complete)
    if (isComplete) {
      this.updatePhase = 'updating';
      this.updateProgressText = `Updating ${total} billing(s)...`;
    }

    // Compute status-specific fields once (same for all selected items)
    const statusFields = this.getStatusSpecificFields(billingStatus.ID, newDate);

    // Build lightweight payloads from table row data (no pre-fetch needed)
    const payloads = this.selection.selected.map(element =>
      this.buildStatusPayload(element, billingStatus.ID, statusFields, newDate, lastmodify_by)
    );

    // Update all statuses in parallel
    const saveResults = await Promise.all(
      payloads.map(payload =>
        this.billingService.updateBillingStatus(payload)
          .pipe(takeUntil(this.destroy$), take(1)).toPromise()
          .then(saveRes => ({ payload, saveRes }))
          .catch(err => { console.error('Error updating billing ID', payload.ID, err); return null; })
      )
    );

    const succeeded = saveResults.filter(r => r?.saveRes?.status === StatusCode.success);
    const failed = saveResults.filter(r => !r || r.saveRes?.status !== StatusCode.success);

    // For completed billings: fetch full data in parallel, then generate PDFs sequentially
    const completedPayloads = succeeded
      .filter(r => r.payload.billingStatusID === Criterial.billing_status_completed)
      .map(r => r.payload);

    if (completedPayloads.length > 0) {
      // Phase 2: PDF generation
      this.updatePdfTotal = completedPayloads.length;
      this.updatePhase = 'pdf';
      this.updateProgressText = `Generating PDF 0/${this.updatePdfTotal}...`;

      // Chunked parallel fetch: splits IDs into groups of 10, runs all chunks in parallel
      const ids = completedPayloads.map(p => p.ID);
      const billings = await this.fetchBillingsByIdsChunked(ids, 10);

      for (const [index, billing] of billings.entries()) {
        if (billing.booking) {
          billing.booking.container = billing.booking.container?.filter(c => c.isActive == 1) ?? [];
          billing.isDownload = true;
          await this.print_page(billing, index);
        } else {
          this.matSnackbar.open('Could not print: billing has no booking number!', 'Close', { duration: 4000 });
        }
        this.updatePdfProgress = index + 1;
        this.updateProgressText = `Generating PDF ${this.updatePdfProgress}/${this.updatePdfTotal}...`;
      }
    }

    // Done
    if (isComplete) {
      this.updateProgressText = `Done: ${succeeded.length} updated${failed.length > 0 ? ', ' + failed.length + ' failed' : ''}`;
      this.updatePhase = '';
      setTimeout(() => { this.updateInProgress = false; }, 2000);
    }

    if (succeeded.length > 0 && billingStatus.ID === Criterial.billing_status_approved) {
      this.matSnackbar.open(`${succeeded.length} billing(s) approved successfully`, 'Close', { duration: 3000 });
    }
    if (failed.length > 0) {
      this.matSnackbar.open(`${failed.length} billing(s) failed to update`, 'Close', { duration: 4000 });
    }

    this.loading = false;
    this.initFilter();
    this.selection.clear();
  }

  private getStatusSpecificFields(billingStatusID: number, newDate: string): Partial<BillingStatusPayload> {
    switch (billingStatusID) {
      case Criterial.billing_status_submitted:
        return { submitDate: newDate, invoice_date: newDate };
      case Criterial.billing_status_approved:
        return { approveID: this.user.ID, approve_date: newDate };
      case Criterial.billing_status_completed:
        return { completeID: this.user.ID, complete_date: newDate };
      default:
        return {};
    }
  }

  private buildStatusPayload(
    element: BillingModuleRequest,
    billingStatusID: number,
    statusFields: Partial<BillingStatusPayload>,
    newDate: string,
    lastmodify_by: string
  ): BillingStatusPayload {
    return {
      ID: element.ID,
      billingStatusID,
      numOfReject: billingStatusID === Criterial.billing_status_reject
        ? (element.numOfReject ?? 0) + 1
        : (element.numOfReject ?? 0),
      isRequestReject: billingStatusID === Criterial.billing_status_reject ? false : element.isRequestReject,
      completedNumber: billingStatusID === Criterial.billing_status_completed
        ? (element.completedNumber ?? 0) + 1
        : (element.completedNumber ?? 0),
      modify_date: newDate,
      lastmodify_by,
      ...statusFields,
    };
  }

  // Fetch billings in parallel chunks to balance network efficiency vs DB load.
  // chunkSize=10 → 50 billings = 5 parallel requests instead of 1 massive query or 50 individual ones.
  private async fetchBillingsByIdsChunked(ids: number[], chunkSize = 10): Promise<BillingModuleRequest[]> {
    const chunks: number[][] = [];
    for (let i = 0; i < ids.length; i += chunkSize) {
      chunks.push(ids.slice(i, i + chunkSize));
    }

    const chunkResults = await Promise.all(
      chunks.map(chunk =>
        this.billingService.getBillingRequestByIDs(chunk)
          .pipe(takeUntil(this.destroy$), take(1)).toPromise()
          .catch(err => { console.error('Error fetching billing chunk', chunk, err); return null; })
      )
    );

    return chunkResults
      .filter(res => res?.status === StatusCode.success)
      .reduce((acc, res) => acc.concat(res.body as BillingModuleRequest[]), [] as BillingModuleRequest[]);
  }

  // load billing status for display
  onLoadingStatus(status: PreData) {
    const billStatus = status.value.toLocaleLowerCase();

    if (billStatus == Criterial.status_draft.toLocaleLowerCase()) {
      this.billingStatus = Criterial.status_draft;

    } else if (billStatus == Criterial.status_reject.toLocaleLowerCase()) {
      this.billingStatus = Criterial.status_reject;

    } else if (billStatus == Criterial.status_submitted.toLocaleLowerCase()) {
      this.billingStatus = Criterial.status_submit;

    } else if (billStatus == Criterial.status_approved.toLocaleLowerCase()) {
      this.billingStatus = Criterial.status_approve;

    } else if (billStatus == Criterial.status_completed.toLocaleLowerCase()) {
      this.billingStatus = Criterial.status_complete;
    }
  }

  // ================== print billing request ==================
  @HostListener('document:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent): void {
    // Check if Ctrl + P is pressed
    if (event.ctrlKey && (event.key === 'p' || event.key === 'P' || event.key === 'ផ' || event.key === 'ភ')) {
      event.preventDefault(); // Prevent the default browser behavior for Ctrl + P (printing)
    }
  }

  // ================Print Page=============
  onClick_print(billing: BillingModuleRequest) {
    const index = this.dataSourceBilling.data.indexOf(billing);
    this.billingService.getBillingRequestByID(billing.ID)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: res => {
          if (res.status == StatusCode.success) {
            const print_billing = res.body[0] as BillingModuleRequest;
            if (print_billing.booking == null) {
              this.matSnackbar.open('Could not print with blank booking number!', 'Invalid', { duration: 4000 });
            } else {
              print_billing.booking.container = print_billing.booking.container.filter(c => c.isActive == 1);
              this.print_page(print_billing, index);
            }
          }
        },
        error: err => console.error('Error loading billing for print', err)
      });
  }

  // export billing as PDF
  async onExportBillingPDF(): Promise<void> {
    this.exportStatus = true;
    this.exportSuccess = 0;
    this.progress = 0;
    this.alert = '';
    this.startTime = Date.now();
    this.printBillingService.onResetCompletedDownload();

    const items = [...this.dataSourceBilling.data]; // snapshot to avoid mutation during iteration
    let count = 0;
    let message = '';

    for (const [index, element] of items.entries()) {
      try {
        const res = await this.billingService.getBillingRequestByID(element.ID)
          .pipe(takeUntil(this.destroy$), take(1)).toPromise();
        if (res && res.status == StatusCode.success && res.body.length > 0) {
          const billing = res.body[0] as BillingModuleRequest;
          if (billing.booking == null) {
            message += element.invoiceNumber + ', ';
          } else {
            billing.isDownload = true;
            billing.booking.container = billing.booking.container.filter(c => c.isActive == 1);
            this.exportSuccess = await this.print_page(billing, index);
            count++;
            this.progress = Math.round((count / items.length) * 100);
            this.elapsedTime = ((Date.now() - this.startTime) / 60000).toFixed(2);
          }
        }
      } catch (err) {
        console.error('Error exporting billing ID', element.ID, err);
      }
    }

    this.exportStatus = false;
    this.alert = message.slice(0, -2);
  }

  // click print billing
  async print_page(billing: BillingModuleRequest, index: number) {
    const customerName = (billing.billingTo?.name ?? billing.customerName ?? '').toLocaleLowerCase();
    const deliveryPlace = customerName ? this.showDeliveryPlaceList.filter(ele => ele.value.toLowerCase().includes(customerName)) : [];
    const invoiceBilling = customerName ? this.showInvoiceBillingList.filter(ele => ele.value.toLowerCase().includes(customerName)) : [];
    this.setupMandatoryData(billing);

    billing.isDeliveryPlace = deliveryPlace.length > 0;
    billing.isInvoiceBilling = invoiceBilling.length > 0;

    const status = billing.billingType.value.trim();
    if (status == Criterial.billing_type_taxinvoice) {
      // billing format customer Maersk 
      if (this.isTruckingFormat && this.isCustomerMaersk.length > 0) {
        return await this.printBillingService.onPrintBillingMaersk(billing, index);
      } else {
        return await this.printBillingService.onPrintBillingTaxinvoice(billing, index);
      }

    } else if (status == Criterial.billing_type_debitnot) {
      return await this.printBillingService.onPrintBillingDebitnot(billing, index);

    } else if (status == Criterial.billing_type_reimbursement) {
      // billing format customer Maersk
      if (this.isTruckingFormat && this.isCustomerMaersk.length > 0) {
        return await this.printBillingService.onPrintBillingMaersk(billing, index);
      } else {
        return await this.printBillingService.onPrintBillingReimbusement(billing, index);
      }

    } else if (status == Criterial.billing_type_creditnote) {
      return await this.printBillingService.onPrintBillingCreditnote(billing, index);

    } else if (status == Criterial.billing_type_creditnotetax) {
      return await this.printBillingService.onPrintBillingCreditnotetax(billing, index);

    } else if (status == Criterial.billing_type_creditnotereimbusment) {
      return await this.printBillingService.onPrintBillingCriditnotereimbusement(billing, index);
    }
  }

  // on click save setting
  saveSetting() {
    this.userSettings.isViewExpense = this.checked;
    this.userSettings.pageID = this.permission.pageID;
    this.userSettings.userID = this.userID;

    this.settingService.saveSetting(this.userSettings)
      .pipe(take(1))
      .subscribe({ error: err => console.error('Error saving setting', err) });
  }

  // request reject billing invoice
  onClick_RequestReject(id: number) {
    this.router.navigate(["/reject-billing", id]);
  }

  // import approve expense
  openModal(): void {
    this.dialog.open(ImportModalComponent, {
      width: '600px',
      data: {
        title: "Import Approve Billing Invoice",
        message: "Are you sure to save this?"
      }
    });
  }

  statusClassMap: Record<number, string> = {
    [this.draftStatusID]:    'badge-draft',
    [this.rejectStatusID]:   'badge-rejected',
    [this.submitStatusID]:   'badge-confirmed',
    [this.approveStatusID]:  'badge-approved',
    [this.completeStatusID]: 'badge-done',
  };

  private capitalizeUser(us: UserModel): void {
    us.firstName = us.firstName[0].toUpperCase() + us.firstName.slice(1).toLowerCase();
    us.lastName = us.lastName.toUpperCase();
  }

  private formatDisplayName(user: { firstName: string; lastName: string }): string {
    return user.lastName.toUpperCase() + ' ' + user.firstName[0].toUpperCase() + user.firstName.substring(1).toLowerCase();
  }

  private mapBillingDisplayNames(bill: BillingModuleRequest): void {
    if (bill.operationID) {
      bill['user'] = this.formatDisplayName(bill.operation);
    }
    if (bill.approveID) {
      bill['approve_by'] = this.formatDisplayName(bill.approveby);
    }
    if (bill.bkUserID) {
      bill['bk_user'] = this.formatDisplayName(bill.bkUser);
    } else if (bill.booking) {
      bill['bk_user'] = this.formatDisplayName(bill.booking.operation);
    }
  }

  private setupMandatoryData(billing: BillingModuleRequest): void {
    this.mandatoryData = billing.billingTo?.mandatoryData?.filter(el => el.module.toLowerCase().includes(this.module.toLowerCase()) && el.isActive == true) ?? [];
    this.isCustomerMaersk = this.mandatoryData?.filter(el => el.name.toLowerCase().includes(this.billingFormat.toLowerCase()) && el.requiredItem == true) ?? [];
    this.isTruckingFormat = billing.formatType ? billing.formatType?.value.toLowerCase().includes(Criterial.format_trucking.toLowerCase()) : false;
  }

}
