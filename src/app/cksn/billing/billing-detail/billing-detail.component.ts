import { Component, OnInit, OnDestroy, AfterViewInit, ViewChild } from '@angular/core';
import { FormControl, FormGroup } from '@angular/forms';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatTable, MatTableDataSource } from '@angular/material/table';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, Subject } from 'rxjs';
import { BillingModuleRequest } from 'src/app/model/billing.model';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { Permission } from 'src/app/model/permission.model';
import { PreData } from 'src/app/model/pre.data';
import { UserModel } from 'src/app/model/user.model';
import { BillingService } from 'src/app/services/billing/billing.service';
import { Criterial } from 'src/app/services/predata/criterial';
import { UserService } from 'src/app/services/user/user.service';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import { SessionManagement } from 'src/app/utilities/session_management';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { map, startWith, take, takeUntil } from 'rxjs/operators';
import { PredataService } from 'src/app/services/predata/predata.service';
import swal from 'sweetalert2';
import { MatSnackBar } from '@angular/material/snack-bar';
import * as XLSX from 'xlsx';
import { CustomerModel } from 'src/app/model/customer.model';
import { CustomerService } from 'src/app/services/customer/customer.service';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { SettingModel } from 'src/app/model/setting.model';
import { SettingService } from 'src/app/services/setting/setting.service';

export interface DateFilter {
  value: string
  label: string
}

@Component({
  selector: 'app-billing-detail',
  templateUrl: './billing-detail.component.html',
  styleUrls: ['./billing-detail.component.scss']
})

export class BillingDetailComponent implements OnInit, AfterViewInit, OnDestroy {
  displayedColumns: string[] = ['invoiceNumber', 'CKSNFile', 'billing_to', 'shippingmode', 'totalAmount', 'remark', 'user', 'approve_by', 'billing_date', 'submitDate', 'modify_date', 'status', 'action'];
  public dataSourceBilling: MatTableDataSource<BillingModuleRequest> = new MatTableDataSource();

  @ViewChild('tblBilling', { static: false }) tblBilling: MatTable<any>;
  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;
  billingStatusList: PreData[] = [];

  pageLength = 0;
  pageSize = 30;
  pageSizeOptions: number[] = [30, 50, 100];

  filter: CriterialFilter;
  private readonly destroy$ = new Subject<void>();
  session: SessionManagement = new SessionManagement();
  permission: Permission;
  permissionBilling: Permission;
  user: UserModel;
  userSettings = new SettingModel();

  loading = false;
  checked = false;
  criterial = "";
  isFocused = false;
  fromDate: Date;
  toDate: Date;
  billing: BillingModuleRequest;
  billingStatusID: number = Criterial.billing_status_draft;
  userListFilter: UserModel[];
  filteredUserOperation: Observable<UserModel[]>;
  filteredUserOperationFilter: Observable<UserModel[]>;
  customersList: CustomerModel[];
  filteredCustomer: Observable<CustomerModel[]>;

  dateFilter: DateFilter[] = [
    { label: "Create date", value: "create_date" },
    { label: "Billing Date", value: "billing_date" }
  ]

  draftStatusID = Criterial.billing_status_draft;
  rejectStatusID = Criterial.billing_status_reject;
  submitStatusID = Criterial.billing_status_submitted;
  approveStatusID = Criterial.billing_status_approved;
  completeStatusID = Criterial.billing_status_completed;

  filterForm = new FormGroup({
    fromDate: new FormControl(),
    toDate: new FormControl(),
    userOperationFilter: new FormControl(),
    billingTo: new FormControl(),
    billingStatusID: new FormControl(),
    selectionDate: new FormControl()
  });

  constructor(
    private readonly route: ActivatedRoute,
    private readonly datePip: DateFormatPipe,
    private readonly billingService: BillingService,
    public router: Router,
    private readonly userService: UserService,
    private readonly predataService: PredataService,
    private readonly matSnackbar: MatSnackBar,
    private readonly customerService: CustomerService,
    private readonly settingService: SettingService
  ) { }

  ngOnInit(): void {
    this.user = this.session.getLoginSession() as UserModel;
    this.permission = this.user.group.groupPermission.find(res => res.pageID == Criterial.dashboardID);
    this.permissionBilling = this.user.group.groupPermission.find(res => res.pageID == Criterial.billingsummaryID);

    if (this.permission && this.permission.isView) {
      this.onLoadData();
      this.getListOperationFilter();
      this.loadPreData();
      this.loadListCustomers(Criterial.type_of_customer);
      this.initFilter();

    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  ngAfterViewInit(): void {
    this.filterForm.get("fromDate").setValue(this.datePip.formatdate(this.fromDate, "yyyy-MM-dd"));
    this.filterForm.get("toDate").setValue(this.datePip.formatdate(this.toDate, "yyyy-MM-dd"));
    this.dataSourceBilling.sort = this.sort;
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private mapBillingRow(bill: BillingModuleRequest): void {
    if (bill.billing_date != null) {
      bill.billing_date = this.datePip.formatdate(bill.billing_date, "dd-MMM-yyyy hh:mm aa");
    }
    if (bill.modify_date != null) {
      bill.modify_date = this.datePip.formatdate(bill.modify_date, "dd-MMM-yyyy hh:mm aa");
    }
    if (bill.submitDate != null) {
      bill.submitDate = this.datePip.formatdate(bill.submitDate, "dd-MMM-yyyy hh:mm aa");
    }
    if (bill.operationID) {
      bill["user"] = bill.operation.lastName.toUpperCase() + " " + bill.operation.firstName[0].toUpperCase() + bill.operation.firstName.substr(1).toLowerCase();
    }
    if (bill.approveID) {
      bill["approve_by"] = bill.approveby.lastName.toUpperCase() + " " + bill.approveby.firstName[0].toUpperCase() + bill.approveby.firstName.substr(1).toLowerCase();
    }
  }

  applyFilter(event: Event) {
    const filterValue = (event.target as HTMLInputElement).value;
    this.dataSourceBilling.filter = filterValue.trim().toLowerCase();

    if (this.dataSourceBilling.paginator) {
      this.dataSourceBilling.paginator.firstPage();
    }
  }

  onLoadData() {
    this.route.paramMap.pipe(take(1)).subscribe({
      next: params => {
        this.fromDate = this.datePip.formatdate(params.get('fromDate')!, "yyyy-MM-dd");
        this.toDate = this.datePip.formatdate(params.get('toDate')!, "yyyy-MM-dd");
        this.billingStatusID = Number.parseInt(params.get('statusID')!);
      },
      error: err => console.error('Error reading route params', err)
    });
  }

  // init filter billing
  initFilter() {
    this.filter = new CriterialFilter();
    this.filter.fromDate = this.fromDate;
    this.filter.toDate = this.toDate;
    this.filter.billingStatusID = this.billingStatusID;
    this.filter.selectionDate = this.dateFilter[1].value;
    this.filterForm.get("billingStatusID").setValue(this.billingStatusID);
    this.filterForm.get("selectionDate").setValue(this.dateFilter[1].value);
    this.filter.userID = (this.permission.isViewAll || this.permission.isDepartment) ? Criterial.allValue : Number.parseInt(this.session.getUID());
    this.filter.customerID = 0;
    this.filter.pageIndex = 0;
    this.filter.pageSize = this.pageSize;
    this.filter.departmentID = this.user.group.departmentID;
    this.filter.isDepartment = this.permission.isDepartment;
    this.filter.isViewAll = this.permission.isViewAll;

    this.getBillingRequestByFilter(this.filter);
  }

  paginatorEvent(event: any) {
    let pageIndex = ((event.pageIndex) * event.pageSize);
    this.filter.pageIndex = pageIndex;
    this.filter.pageSize = event.pageSize;
    this.getBillingRequestByFilter(this.filter);
  }

  getBillingRequestByFilter(filter: CriterialFilter) {
    this.loading = true;
    this.dataSourceBilling.data = [];
    this.billingService.getBillingRequestByFilter(filter).pipe(takeUntil(this.destroy$)).subscribe({
      next: res => {
        this.loading = false;
        console.log(res);

        if (res.status == StatusCode.success && res.body.length > 0) {
          const result = res.body[0];
          result?.data?.forEach(el => this.mapBillingRow(el as BillingModuleRequest));
          this.dataSourceBilling.data = result.data;
          this.pageLength = result.total;
        }
      },
      error: err => {
        this.loading = false;
        console.error('Error loading billing data', err);
      }
    });
  }

  refreshData(value: string) {
    this.dataSourceBilling.data = [];
    this.dataSourceBilling.filter = value;
    this.initFilter();
  }

  // on filter billing
  onFilter() {
    if (this.filter) {
      let fromDate = this.filterForm.value.fromDate;
      let toDate = this.filterForm.value.toDate;
      this.filter.fromDate = this.datePip.formatdate(fromDate, "yyyy-MM-dd");
      this.filter.toDate = this.datePip.formatdate(toDate, "yyyy-MM-dd");
      this.filter.billingStatusID = this.filterForm.value.billingStatusID;
      this.filter.userID = this.filterForm.value.userOperationFilter.ID;
      this.filter.selectionDate = this.filterForm.value.selectionDate;
      this.filter.customerID = this.filterForm.value.billingTo.ID;

      this.getBillingRequestByFilter(this.filter);
    }
  }

  //On Edit Billing By ID
  onClick_edit(id: number) {
    this.router.navigate(['/billing-form', id], { queryParams: { view: this.checked } });
  }

  // edit billing in booking form
  onClick_OpenBooking(id: number) {
    let index = "2";
    this.router.navigate(["/booking-form", id, index]);
  }

  //delete billing by ID
  onClick_remove(element: BillingModuleRequest) {
    let title = "Are you sure to delete ?"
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
        let newDate = this.datePip.formatdate(new Date(), 'yyyy-MM-dd hh:mm aa');
        let lastmodify_by = this.user.lastName.toUpperCase() + " " + this.user.firstName[0].toUpperCase() + this.user.firstName.substr(1).toLowerCase();

        let billing = {
          "billingID": element.ID,
          "modify_date": newDate,
          "lastmodify_by": lastmodify_by
        }

        this.billingService.removeBilling(billing).pipe(takeUntil(this.destroy$)).subscribe({
          next: res => {
            if (res.status == StatusCode.success) {
              this.dataSourceBilling.data.splice(this.dataSourceBilling.data.indexOf(element), 1);
              this.dataSourceBilling.sort = this.sort;
              this.tblBilling.renderRows();
              this.matSnackbar.open(res.status, "success", { duration: 3000 });
              this.router.navigate(["/billing-detail"]);
            } else {
              this.matSnackbar.open(res.body[0].toString(), res.status, { duration: 3000 });
            }
          },
          error: err => console.error('Error removing billing', err)
        });
      }
    }).catch(swal.noop);

  }

  // filter billing by invoice or file number
  onClick_Search(criterial: string) {
    let filter = new CriterialFilter();
    filter.invoiceNumber = criterial == null ? '' : criterial.toUpperCase().trim();
    filter.isViewAll = this.permission.isViewAll;
    filter.groupID = this.user.group.ID;
    filter.userID = this.user.ID;
    this.loading = true;

    this.billingService.getBillingRequestByFile(filter).pipe(takeUntil(this.destroy$)).subscribe({
      next: res => {
        this.loading = false;
        this.pageLength = res.body.length;
        this.dataSourceBilling.data = [];
        if (res.status == StatusCode.success && res.body.length > 0) {
          res.body.forEach(el => this.mapBillingRow(el as BillingModuleRequest));
          this.dataSourceBilling.data = res.body;
        }
      },
      error: err => {
        this.loading = false;
        console.error('Error loading billing data', err);
      }
    });
  }

  //on load pre data
  loadPreData() {
    this.predataService.getPreDefinedsByCriterial(Criterial.billing_status).pipe(takeUntil(this.destroy$)).subscribe({
      next: res => {
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.billingStatusList = res.body;
          let pre = new PreData();
          pre.ID = Criterial.allValue;
          pre.value = Criterial.all;
          this.billingStatusList.unshift(pre);
        }
      },
      error: err => console.error('Error loading billing status', err)
    });

    // get setting list data
    let filter = {
      "pageID": this.permissionBilling.pageID,
      "userID": this.user.ID
    }
    this.settingService.getSettingByPage(filter).pipe(takeUntil(this.destroy$)).subscribe({
      next: res => {
        if (res.status == StatusCode.success && res.body[0] != null) {
          this.userSettings = res.body[0] as SettingModel;
          this.checked = this.userSettings.isViewExpense;
        }
      },
      error: err => console.error('Error loading user settings', err)
    });
  }

  // get user list filter
  getListOperationFilter() {
    this.userService.getListOperationBilling(this.filter).pipe(takeUntil(this.destroy$)).subscribe({
      next: res => {
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.userListFilter = res.body;
          if (this.permission.isViewAll || this.permission.isDepartment) {
            let pre = new UserModel();
            pre.ID = Criterial.allValue;
            pre.firstName = Criterial.all;
            pre.lastName = "";
            this.userListFilter.unshift(pre);
          } else {
            this.userListFilter = this.userListFilter.filter(us => (us.ID == this.user.ID));
          }

          this.filteredUserOperationFilter = this.filterForm.get("userOperationFilter").valueChanges.pipe(
            startWith(''),
            map(value => typeof value === 'string' ? value : value ? value.name : ''),
            map(name => name ? this.onFilteredUserOperationFilter(name) : this.userListFilter.slice())
          );

          this.filterForm.get("userOperationFilter").setValue(this.userListFilter[0]);
          this.filter.userID = this.userListFilter[0].ID;
        }
      },
      error: err => console.error('Error loading user filter list', err)
    });
  }

  onFilteredUserOperationFilter(val: string): UserModel[] { return this.userListFilter.filter(us => (us.firstName.toLowerCase() + "" + us.lastName.toLowerCase()).includes(val.toLowerCase())) }

  displayFNUserOperation(us: UserModel) { return us ? us.lastName + " " + us.firstName : undefined; }

  // load customers
  loadListCustomers(customerType: Criterial) {
    this.customerService.getCustomerByType(customerType).pipe(takeUntil(this.destroy$)).subscribe({
      next: res => {
        if (res.status == StatusCode.success && res.body.length > 0) {
          if (customerType == Criterial.type_of_customer) {
            try {
              res.body.forEach(cus => cus.name = cus.name.toUpperCase());
              this.customersList = res.body;
              let pre = new CustomerModel();
              pre.ID = Criterial.allValue;
              pre.name = Criterial.all;
              this.customersList.unshift(pre);
              this.filteredCustomer = this.filterForm.get("billingTo").valueChanges.pipe(
                startWith(''),
                map(value => typeof value === 'string' ? value : value ? value.name : ''),
                map(name => name ? this.onFilteredCustomers(name) : this.customersList.slice())
              );

              this.filterForm.get("billingTo").setValue(this.customersList[0]);
              this.filter.customerID = this.customersList[0].ID;
            } catch (err) {
              console.error('Error setting up customer filter', err);
            }
          }
        }
      },
      error: err => console.error('Error loading customers', err)
    });
  }

  onFilteredCustomers(name: string): CustomerModel[] { return this.customersList.filter(cus => (cus.name).toLowerCase().includes(name.toLowerCase()) == true) }

  displayCustomer(customer: CustomerModel) { return customer ? (customer.name) : undefined }

  onSelectionCustomerChanged(event: MatAutocompleteSelectedEvent) {
    if (event.option.value) {
      let customer = event.option.value as CustomerModel;
      this.filter.customerID = customer.ID;
    }
  }

  // export billing
  exportBilling() {
    this.filter.isDepartment = this.permission.isDepartment ? 1 : 0;
    this.filter.isViewAll = this.permission.isViewAll ? 1 : 0;
    this.billingService.getBillingDetailReport(this.filter).pipe(takeUntil(this.destroy$)).subscribe({
      next: res => {
        if (res.status == StatusCode.success) {
          let data = res.body;
          let fileNameReport = "Billing Detail Report";
          const ws: XLSX.WorkSheet = XLSX.utils.json_to_sheet(data);
          const wb: XLSX.WorkBook = XLSX.utils.book_new();
          XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
          let fileName = fileNameReport + " " + this.datePip.formatdate(new Date(), "dd-MMM-yyyy");
          XLSX.writeFile(wb, fileName + '.xlsx');
        }
      },
      error: err => console.error('Error exporting billing report', err)
    });
  }

  statusClassMap: Record<number, string> = {
    [this.draftStatusID]: 'onDraftStatus',
    [this.rejectStatusID]: 'onRejectStatus',
    [this.submitStatusID]: 'onSubmitStatus',
    [this.approveStatusID]: 'onApproveStatus',
    [this.completeStatusID]: 'onCompleteStatus'
  };
}
