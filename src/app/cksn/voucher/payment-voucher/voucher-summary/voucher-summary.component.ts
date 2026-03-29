import { Component, OnInit, OnDestroy, ViewChild, AfterViewInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { UserModel } from 'src/app/model/user.model';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';
import { Criterial } from 'src/app/services/predata/criterial';
import { FormControl, FormGroup } from '@angular/forms';
import { MatTable, MatTableDataSource } from '@angular/material/table';
import { MatPaginator, PageEvent } from '@angular/material/paginator';
import swal from 'sweetalert2';
import { UserService } from 'src/app/services/user/user.service';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { Observable, Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged, filter, map, startWith, takeUntil } from 'rxjs/operators';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { PredataService } from 'src/app/services/predata/predata.service';
import { PreData } from 'src/app/model/pre.data';
import { PaymentVoucherPrintService } from '../../../print-page-component/payment-voucher-print-page';
import { VoucherModel } from 'src/app/model/voucher.model';
import { BaseComponent } from 'src/app/cksn/baseComponent';
import { VoucherTypeDialogComponent } from './voucher-type-dialog/voucher-type-dialog.component';
import { VoucherService } from 'src/app/services/voucher/voucher.service';
import { MatSort } from '@angular/material/sort';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import { SelectionModel } from '@angular/cdk/collections';

@Component({
  selector: 'app-voucher-summary',
  templateUrl: './voucher-summary.component.html',
  styleUrls: ['./voucher-summary.component.scss']
})
export class VoucherSummaryComponent extends BaseComponent implements OnInit, AfterViewInit, OnDestroy {
  displayedColumns: string[] = ['checkbox', 'voucherNo', 'VoucherRef', 'paymentTo', 'fullName', 'voucher_date', 'amount', 'remark', 'modified_by', 'modified_at', 'status', 'action'];
  dataSource = new MatTableDataSource<any>([]);

  @ViewChild('tblVoucher', { static: false }) tblVoucher: MatTable<any>;
  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;

  pageLength = 0;
  pageSize = 30;
  pageSizeOptions = [30, 50, 100];
  loading = false;
  isSearching = false;
  criterial: string = '';
  isFocused: boolean = false;
  isFilter: boolean = false;
  isFiltering: boolean = false;
  filter = new CriterialFilter();
  voucherStatusList: PreData[] = [];
  voucherStatusListUpdate: PreData[] = [];
  voucherTypeList: PreData[] = [];
  filteredUserPaymentFilter: Observable<UserModel[]>;
  userList: UserModel[];
  userListFilter: UserModel[];
  search$ = new Subject<string>();
  private readonly destroy$ = new Subject<void>();
  selection = new SelectionModel<VoucherModel>(true, []);
  selectedStatusID: number;
  selectionPop = false;

  filterForm = new FormGroup({
    fromDate: new FormControl(),
    toDate: new FormControl(),
    voucherStatusID: new FormControl(),
    userPaymentFilter: new FormControl(),
    voucherType: new FormControl(),
  });

  voucherStatusDraftID: number = Criterial.voucher_status_draftID;
  voucherStatusCompleteID: number = Criterial.voucher_status_completeID;

  constructor(
    public router: Router,
    private readonly matSnackbar: MatSnackBar,
    private readonly dialog: MatDialog,
    private readonly userService: UserService,
    private readonly predataService: PredataService,
    private readonly printService: PaymentVoucherPrintService,
    private readonly voucherService: VoucherService,
    private readonly datePip: DateFormatPipe,
  ) {
    super(router);
  }

  ngOnInit(): void {
    this.user = this.session.getLoginSession() as UserModel;
    this.permission = this.user.group.groupPermission.find(res => res.pageID == Criterial.voucherPageID);
    if (this.permission && this.permission.isView) {
      this.loadPredata();
      this.initFilter();
      this.getListUserPaymentFilter();
      this.setDefaultDateRange();
      this.initializeGlobalSearch();
      this.onLoadPermission();
      this.initSelectionAnimation();
    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  // load user permission
  onLoadPermission() {
    if (this.permission.isDraft) {
      this.selectedStatusID = this.voucherStatusDraftID;
    }
    else if (this.permission.isComplete) {
      this.selectedStatusID = this.voucherStatusCompleteID;
    }
    else {
      this.selectedStatusID = this.voucherStatusDraftID;
    }
  }

  //select checkbox
  isAllSelected(): boolean {
    const selectableRows = this.dataSource.filteredData.filter(row => this.isSelectable(row));
    return selectableRows.length > 0 && selectableRows.every(row => this.selection.isSelected(row));
  }

  masterToggle() {
    const selectableRows = this.dataSource.filteredData.filter(row => this.isSelectable(row));
    const allSelected = selectableRows.length > 0 && selectableRows.every(row => this.selection.isSelected(row));

    if (allSelected) {
      selectableRows.forEach(row => this.selection.deselect(row));
    } else {
      selectableRows.forEach(row => this.selection.select(row));
    }
  }

  // check status is disabled
  isSelectable(element: VoucherModel): boolean {
    const p = this.permission;
    const s = element.voucherStatusID;

    if (!p.isUpdate) return false;

    if (!p.isDraft && !p.isComplete) return false;

    if (!p.isViewAll && p.isDraft && element.userID === this.user.ID && s === this.voucherStatusCompleteID) return false;

    if (p.isViewAll && p.isDraft && !p.isComplete && s === this.voucherStatusCompleteID) return false;

    if (p.isViewAll && !p.isDraft && !p.isComplete) return false;

    return true;
  }

  ngAfterViewInit() {
    this.dataSource.sort = this.sort;
  }

  initializeGlobalSearch() {
    this.search$
      .pipe(
        debounceTime(400),
        distinctUntilChanged(),
        takeUntil(this.destroy$)
      )
      .subscribe(value => {
        this.onClick_Search(value);
      });
  }

  applyFilter(event: any) {
    if (this.loading) return;

    const filterValue = (event.target as HTMLInputElement).value.trim();
    this.dataSource.filter = filterValue.toLowerCase();

    if (filterValue === '') {
      this.initFilter();
      return;
    }

    // global search
    this.search$.next(filterValue);
  }

  refreshData(value: string) {
    this.dataSource.data = [];
    this.dataSource.filter = value;
    this.initFilter();
  }

  initFilter() {
    let fromDate = new Date();
    fromDate.setDate(fromDate.getDate() - 30); // start from the last 1 months
    this.filter.fromDate = this.datePip.formatdate(fromDate, "yyyy-MM-dd");

    let toDate = new Date();
    this.filter.toDate = this.datePip.formatdate(toDate, "yyyy-MM-dd");

    this.filterForm.get("fromDate").setValue(fromDate);
    this.filterForm.get("toDate").setValue(toDate.toISOString());

    this.filter.userID = Number.parseInt(this.session.getUID());
    this.filter.groupID = this.user.group.ID;
    this.filter.pageIndex = 0;
    this.filter.pageSize = this.pageSize;
    if (this.paginator) {
      this.paginator.pageIndex = 0;
    }
    this.filter.departmentID = this.user.group.departmentID;
    this.filter.isDepartment = this.permission.isDepartment;
    this.filter.isViewAll = this.permission.isViewAll;
    this.filter.voucherTypeID = Criterial.allValue;

    this.getPaymentVoucherList(this.filter);
  }

  getPaymentVoucherList(filter: CriterialFilter) {
    this.loading = true;
    this.dataSource.data = [];
    this.pageLength = 0;

    this.voucherService.getPaymentVoucherList(filter).subscribe({
      next: (res) => {
        this.loading = false;
        if (res.status == StatusCode.success) {
          const vouchers = res.data as VoucherModel[];
          this.applyFullNames(vouchers);
          this.dataSource.data = vouchers;
          this.pageLength = res.total ?? 0;
        }
      },
      error: (err) => {
        this.loading = false;
        console.error('Error loading vouchers', err);
        this.matSnackbar.open('Failed to load vouchers.', 'Close', { duration: 4000 });
      }
    })
  }

  resetPaginator() {
    this.filter.pageIndex = 0;
    this.filter.pageSize = this.pageSize;
    if (this.paginator) {
      this.paginator.pageIndex = 0;
    }
  }

  paginatorEvent(event: PageEvent) {
    this.pageSize = event.pageSize;
    const pageIndex = event.pageIndex * event.pageSize;
    this.filter.pageIndex = pageIndex;
    this.filter.pageSize = event.pageSize;

    if (this.isFilter) {
      this.getPaymentVoucherByFilter(this.filter);
    } else {
      this.getPaymentVoucherList(this.filter);
    }
  }

  onClickNew() {
    const dialogRef = this.dialog.open(VoucherTypeDialogComponent, {
      width: '500px',
      data: {
        message: "Are you sure to create new Voucher",
        title: "Select Voucher Type"
      }
    });
    dialogRef.afterClosed().subscribe(result => {
      if (result != undefined) {
        if (result.id == 1) {
          let voucherType = result.voucherType?.ID;

          if (!voucherType) {
            this.matSnackbar.open("Voucher Type is Empty!", "Close", {
              duration: 3000,
            });
            return;
          }

          this.router.navigate(["/voucher-form/create"], {
            queryParams: {
              "type": btoa(voucherType),
            }
          });
        }
      }
    })
  }

  //on load pre data
  loadPredata() {
    this.predataService.getPreDefinedsByCriterial(Criterial.voucher_type).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        const voucherTypeList = res.body as PreData[];

        // Clone list to avoid mutating original
        this.voucherTypeList = [...voucherTypeList];

        // Add "All" option at the top
        const allOption: PreData = {
          ID: Criterial.allValue,
          value: Criterial.all
        } as PreData;

        this.voucherTypeList.unshift(allOption);

        this.filterForm.get('voucherType')?.setValue(Criterial.allValue);
      }
    })

    this.predataService
      .getPreDefinedsByCriterial(Criterial.voucher_status)
      .subscribe({
        next: (res) => {
          if (res.status !== StatusCode.success || !res.body?.length) return;

          const statusList = res.body as PreData[];
          const permission = this.permission;

          // Clone list to avoid mutating original
          this.voucherStatusList = [...statusList];

          // Add "All" option at the top
          const allOption: PreData = {
            ID: Criterial.allValue,
            value: Criterial.all
          } as PreData;

          this.voucherStatusList.unshift(allOption);

          // Set default filter value
          this.filterForm.get('voucherStatusID')?.setValue(Criterial.allValue);

          // Determine allowed status IDs based on permission
          const allowedStatusIDs: number[] = [];

          if (permission?.isDraft) {
            allowedStatusIDs.push(this.voucherStatusDraftID);
          }

          if (permission?.isComplete) {
            allowedStatusIDs.push(this.voucherStatusCompleteID);
          }

          // Filter status list for update dropdown
          this.voucherStatusListUpdate = statusList.filter(s =>
            allowedStatusIDs.includes(s.ID)
          );
        },
        error: (err) => {
          console.error('Failed to load voucher status:', err);
        }
      });
  }

  getListUserPaymentFilter() {
    this.userService.getListUserPaymentVoucher(this.filter).subscribe({
      next: (res) => {
        if (res.status !== StatusCode.success || !res.body?.length) return;

        const users: UserModel[] = res.body.map(us => this.formatUserNameFilter(us));

        if (this.permission.isViewAll || this.permission.isDepartment) {
          const allOption = Object.assign(new UserModel(), { ID: Criterial.allValue, firstName: Criterial.all });
          this.userListFilter = [allOption, ...users];
        } else {
          this.userListFilter = users.filter(us => us.ID === this.user.ID);
        }

        this.filteredUserPaymentFilter = this.filterForm.get("userPaymentFilter").valueChanges.pipe(
          startWith(''),
          map(value => typeof value === 'string' ? value : value ? value.name : ''),
          map(name => name ? this.onFilteredUser(name) : this.userListFilter.slice())
        );

        this.filterForm.get("userPaymentFilter").setValue(this.userListFilter[0]);
      },
      error: (err) => {
        console.error('Failed to load user filter list:', err);
        this.matSnackbar.open('Failed to load user list.', 'Close', { duration: 3000 });
      }
    });
  }

  private formatUserNameFilter(us: UserModel): UserModel {
    us.firstName = us.firstName.toLowerCase();
    us.firstName = us.firstName[0].toUpperCase() + us.firstName.slice(1);
    us.lastName = us.lastName.toUpperCase();
    return us;
  }

  onFilteredUser(val: string): UserModel[] {
    return this.userListFilter.filter(us => (us.firstName.toLowerCase() + us.lastName.toLowerCase()).includes(val.toLowerCase()));
  }

  displayUser(us: UserModel) {
    return us ? us.firstName + " " + us.lastName : undefined;
  }

  onClick_edit(id: number) {
    this.router.navigate(['voucher-form', id]);
  }

  getCarrierLabel(carrier: any): string {
    if (!carrier) return '';
    return (carrier.company && carrier.company !== 'N/A') ? carrier.company : (carrier.name ?? '');
  }

  getPaymentToDisplay(element: VoucherModel): string {
    if (element.paymentToList?.length) {
      return element.paymentToList.map(pt => this.getCarrierLabel(pt.carrier)).filter(n => n).join(', ').toUpperCase();
    }
    return (element.paymentTo?.company ?? '').toUpperCase();
  }

  getPaymentToTooltip(element: VoucherModel): string {
    if (element.paymentToList?.length) {
      return element.paymentToList.map(pt => this.getCarrierLabel(pt.carrier)).filter(n => n).join('\n');
    }
    return element.paymentTo?.company ?? '';
  }

  canDelete(voucher: VoucherModel): boolean {
    if (!this.permission?.isDelete) return false;
    if (this.permission.isViewAll) return true;
    return voucher.voucherStatusID === this.voucherStatusDraftID;
  }

  onClick_remove(voucher: VoucherModel) {
    swal({
      title: "Are you sure to delete?",
      html: "You won't be able to revert this!",
      type: 'warning',
      showCancelButton: true,
      confirmButtonClass: 'btn btn-info',
      cancelButtonClass: 'btn btn-default',
      confirmButtonText: 'Yes',
      buttonsStyling: false
    }).then((result) => {
      if (result.value) {
        this.loading = true;
        this.voucherService.deleteVoucherByID(voucher.ID).subscribe(res => {
          this.loading = false;
          if (res.status == StatusCode.success) {
            this.dataSource.data.splice(this.dataSource.data.indexOf(voucher), 1);
            this.dataSource.sort = this.sort;
            this.tblVoucher.renderRows();
            this.matSnackbar.open('Deleted successfully.', 'Close', {
              duration: 3000,
            });
          } else {
            console.log(res.body);
            this.matSnackbar.open(res.body[0].toString(), "Close");
          }
        })
      }
    }).catch(swal.noop);
  }

  onClick_Search(criterial: string) {
    this.filter.criterial = criterial?.trim();
    this.loading = true;
    this.isSearching = true;
    this.dataSource.data = [];
    this.pageLength = 0;
    this.resetPaginator();
    this.selection.clear();

    this.voucherService.getPaymentVoucherBySearch(this.filter).subscribe({
      next: (res) => {
        this.loading = false;
        this.isSearching = false;

        if (res.status == StatusCode.success) {
          const vouchers = res.data as VoucherModel[];
          this.applyFullNames(vouchers);
          this.dataSource.data = vouchers;
          this.pageLength = res.total ?? 0;
        }
      },
      error: (err) => {
        this.loading = false;
        this.isSearching = false;
        console.error('Error search voucher', err);
        this.matSnackbar.open('Failed to search voucher.', 'Close', { duration: 4000 });
      }
    })
  }

  initSelectionAnimation(): void {
    this.selection.changed
      .pipe(
        filter(() => this.selection.selected.length > 1),
        takeUntil(this.destroy$)
      )
      .subscribe(() => this.triggerSelectionPop());
  }

  private triggerSelectionPop(): void {
    this.selectionPop = false;
    setTimeout(() => {
      this.selectionPop = true;
      setTimeout(() => { this.selectionPop = false; }, 350);
    });
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  setDefaultDateRange() {
    const today = new Date();

    const fromDate = new Date();
    fromDate.setMonth(today.getMonth() - 1);

    this.filterForm.patchValue({
      fromDate: fromDate,
      toDate: today
    });
  }

  clearFilter(): void {
    this.isFiltering = false;
    this.isFilter = false;
    this.filter.statusID = undefined;
    this.filter.userID = undefined;
    this.filter.voucherTypeID = Criterial.allValue;
    this.filter.fromDate = undefined;
    this.filter.toDate = undefined;

    this.setDefaultDateRange();
    this.filterForm.patchValue({
      voucherStatusID: Criterial.allValue,
      voucherType: Criterial.allValue,
      userPaymentFilter: this.userListFilter?.[0],
    });

    this.resetPaginator();
    this.initFilter();
  }

  async onClick_print(id: number) {

    try {
      if (!id) return;
      const res = await this.voucherService.getPaymentVoucherByID(Number(id)).toPromise();

      if (res?.status === StatusCode.success && res.body?.length) {
        const voucher = res.body[0] as VoucherModel;
        this.printService.printPaymentVoucher(voucher);
      }

    } catch (error) {
      console.error('Error loading voucher:', error);
      this.matSnackbar.open('Failed to get voucher.', 'Close', { duration: 4000 });
    }
  }

  statusClassMap: Record<string, string> = {
    [Criterial.status_draft]: 'badge-draft',
    [Criterial.status_completed]: 'badge-done',
  };

  // get payment voucher by filter
  onClickFilter() {
    if (this.filter) {
      const filterForm = this.filterForm.value;
      let fromDate = filterForm.fromDate;
      let toDate = filterForm.toDate;
      this.filter.fromDate = this.datePip.formatdate(fromDate, "yyyy-MM-dd");
      this.filter.toDate = this.datePip.formatdate(toDate, "yyyy-MM-dd");
      this.filter.statusID = filterForm.voucherStatusID;
      this.filter.userID = filterForm.userPaymentFilter?.ID;
      this.filter.voucherTypeID = filterForm.voucherType;

      this.isFiltering = true;
      this.resetPaginator();
      this.getPaymentVoucherByFilter(this.filter);
    }
  }

  // get payment voucher by status
  getPaymentVoucherByStatus(voucherStatusID: number) {
    this.filter.statusID = voucherStatusID;

    this.resetPaginator();
    this.getPaymentVoucherByFilter(this.filter);
  }

  // get payment voucher by filter
  async getPaymentVoucherByFilter(filter: CriterialFilter): Promise<void> {
    try {
      this.isFilter = true;
      this.loading = true;
      this.dataSource.data = [];
      this.pageLength = 0;
      this.selection.clear();

      const res = await this.voucherService.getPaymentVoucherListByFilter(filter).toPromise();

      if (res?.status === StatusCode.success) {
        const vouchers = res.data as VoucherModel[];
        this.applyFullNames(vouchers);
        this.dataSource.data = vouchers;
        this.pageLength = res.total ?? 0;
      }

    } catch (error) {
      console.error('Error loading voucher:', error);
      this.matSnackbar.open('Failed to get voucher.', 'Close', { duration: 4000 });
    } finally {
      this.loading = false;
    }
  }

  onClick_updateStatus() {
    if (this.selection.selected.length === 0) {
      this.matSnackbar.open('No items selected.', 'Close', { duration: 3000 });
      return;
    }
    if (!this.selectedStatusID) {
      this.matSnackbar.open('Please select a status.', 'Close', { duration: 3000 });
      return;
    }

    let voucherStatus = this.voucherStatusListUpdate.find(bill => bill.ID == this.selectedStatusID);

    swal({
      title: `Are you sure to ${voucherStatus?.value} ?`,
      text: `You won't be able to revert this ${this.selection.selected.length} vouchers!`,
      type: 'warning',
      showCancelButton: true,
      confirmButtonClass: 'btn btn-info',
      cancelButtonClass: 'btn btn-default',
      confirmButtonText: 'Yes',
      buttonsStyling: false
    }).then(async (result) => {
      if (!result.value) return;

      this.loading = true;
      try {
        const updatePromises = this.selection.selected.map((voucher) => {
          return new Promise<void>((resolve) => {
            voucher.voucherStatusID = voucherStatus.ID;
            voucher.voucherStatus = voucherStatus;
            voucher.modified_at = new Date();
            voucher.modified_by = this.formatUserName(this.user);

            if (voucher.voucherStatusID == Criterial.voucher_status_completeID) {
              voucher.completed_at = new Date();
            }

            this.voucherService.updateVoucherStatus(voucher).subscribe(res => {
              if (res.status == StatusCode.success) {
                resolve();
              } else {
                this.matSnackbar.open(res.body[0].toString(), res.status, { duration: 4000 });
                resolve();
              }
            });
          });
        });

        await Promise.all(updatePromises);

        this.matSnackbar.open('Status updated successfully.', 'Close', { duration: 3000 });
        this.selection.clear();
        this.initFilter();

      } finally {
        this.loading = false;
      }
    }).catch(swal.noop);
  }

  private applyFullNames(vouchers: VoucherModel[]): void {
    vouchers.forEach(v => {
      if (v.user) v.user['fullName'] = this.formatUserName(v.user);
    });
  }

  private formatUserName(user: UserModel): string {
    if (!user || !user.firstName || !user.lastName) return '';

    const last = user.lastName.toUpperCase();
    const first = user.firstName[0].toUpperCase() + user.firstName.substring(1).toLowerCase();
    return `${first} ${last}`;
  }

}