import { Component, OnInit, ViewChild, AfterViewInit, HostListener, OnDestroy } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { BookingModel } from '../../../model/booking.model';
import { CriterialFilter } from '../../../model/filter/criterialFilter';
import { DateFormatPipe } from '../../../utilities/DateFormatPipe';
import { StatusCode } from '../../../utilities/StatusCode';
import { BookingService } from '../../../services/booking/booking.service';
import { Messages, NotificationService } from '../../../services/notification/notification.service';
import { Criterial } from '../../../services/predata/criterial';
import { PredataService } from '../../../services/predata/predata.service';
import { UserModel } from '../../../model/user.model';
import { ComponentUtilities } from '../../../utilities/componentUtilities';
import { BaseComponent } from '../../baseComponent';
import { AskForConfirmationDialogComponent } from '../../ask-for-confirmation-dialog/ask-for-confirmation-dialog.component';
import { PreData } from '../../../model/pre.data';
import { MatTableDataSource, MatTable } from '@angular/material/table';
import { MatSort } from '@angular/material/sort';
import { PageEvent } from '@angular/material/paginator';
import { MatSnackBar } from '@angular/material/snack-bar';
import { FormControl, FormGroup } from '@angular/forms';
import { UserService } from 'src/app/services/user/user.service';
import { Observable, Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged, map, startWith, takeUntil } from 'rxjs/operators';
import { FilterReportModel } from '../../accounting/expense_request/accounting.component';
import { ExpenseRequest } from 'src/app/services/expenseoperation/expense.service';
import { ContainerModel } from 'src/app/model/container.model';
import { PrintPageComponentService } from '../../print-page-component/print-page-component';

@Component({
  selector: 'app-booking-home',
  templateUrl: './booking-home.component.html',
  styleUrls: ['./booking-home.component.scss'],
  // changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BookingsComponent extends BaseComponent implements OnInit, AfterViewInit, OnDestroy {
  displayedColumns: string[] = ['CKSNFile', 'customer', 'consignee', 'shipper', 'broker1', 'broker2', 'BookingNo', 'MBL', 'Commodity', 'ETD_POL', 'ETAPOD', 'user', 'Remark', 'status', 'action'];

  public dataSourceBooking: MatTableDataSource<BookingModel> = new MatTableDataSource();
  @ViewChild('tblBooking', { static: false }) tblBooking: MatTable<any>;
  @ViewChild(MatSort, { static: false }) sort: MatSort;

  pageLength = 0;
  pageSize = 30;
  pageSizeOptions: number[] = [30, 50, 100];
  filter = new CriterialFilter();
  criterial = '';
  loading = false;
  isSearching = false;
  isFilter = false;
  dem_due_warning_day: number;
  det_due_warning_day: number;
  user: UserModel;
  isFocused = false;

  bookingStatuses: PreData[] = [];
  cksnfile: string;
  bookingID: number;
  bookingStatusID: number;
  userList: UserModel[];
  filteredUserOperation: Observable<UserModel[]>;
  isSearchingUser = false;
  filterReportMode = new FilterReportModel();
  search$ = new Subject<string>();

  readonly newBookingStatus = Criterial.booking_status_new;
  readonly pendingBookingStatus = Criterial.booking_status_pending;
  readonly rejectBookingStatus = Criterial.booking_status_reject;
  readonly doneBookingStatus = Criterial.booking_status_done;

  selectedStatuses = new Set<number>();

  private readonly destroy$ = new Subject<void>();

  constructor(
    private readonly datePip: DateFormatPipe,
    private readonly predataService: PredataService,
    public router: Router,
    private readonly bookingService: BookingService,
    private readonly matSnackbar: MatSnackBar,
    private readonly dialog: MatDialog,
    private readonly userService: UserService,
    private readonly expenseservice: ExpenseRequest,
    private readonly messageBus: NotificationService,
    private readonly printBookingPage: PrintPageComponentService
  ) {
    super(router);
  }

  filterForm = new FormGroup({
    fromDate: new FormControl(),
    toDate: new FormControl(),
    userOperation: new FormControl(),
  });

  ngOnInit(): void {
    if (this.session.getLoginSession()) {
      this.user = this.session.getLoginSession() as UserModel;
      this.permission = this.user.group.groupPermission.find(res => res.pageID === Criterial.bookingsPageID);
      if (this.permission?.isView) {
        this.loading = true;
        this.getBookingStatuses();
        this.loadPredata();
        this.initFilter();
        this.getListOperationBooking();
        this.initializeGlobalSearch();
      } else {
        ComponentUtilities.showNotification('Permission Denied', Criterial.warningNotify);
      }
    }
  }

  ngAfterViewInit(): void {
    const fromDate = new Date();
    fromDate.setDate(fromDate.getDate() - 30);
    this.filterForm.get('fromDate').setValue(fromDate);
    this.filterForm.get('toDate').setValue(new Date().toISOString());
    this.dataSourceBooking.sort = this.sort;
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.search$.complete();
  }

  initFilter(): void {
    const fromDate = new Date();
    fromDate.setDate(fromDate.getDate() - 30);
    this.filter.fromDate = this.datePip.formatdate(fromDate, 'yyyy-MM-dd');
    this.filter.toDate = this.datePip.formatdate(new Date(), 'yyyy-MM-dd');
    this.filter.bookingStatusID = Criterial.booking_status_new;
    this.filter.operationID = Number(this.session.getUID());
    this.filter.pageIndex = 0;
    this.filter.pageSize = this.pageSize;
    this.filter.isViewAll = this.permission.isViewAll;
    this.filter.isDepartment = this.permission.isDepartment;
    this.filter.departmentID = this.user.group.departmentID;
    this.filter.departmentList = this.user.group.groupDepartment?.length > 0
      ? [this.user.group.departmentID, ...this.user.group.groupDepartment.map(gd => gd.departmentID)]
      : [this.user.group.departmentID];

    this.setUpPagination(this.filter);
    this.getListBookings(this.filter);
  }

  setUpPagination(filter: CriterialFilter): void {
    this.bookingService.getCountBookings(filter)
      .pipe(takeUntil(this.destroy$))
      .subscribe(res => {
        if (res.status === StatusCode.success && res.body.length > 0) {
          this.pageLength = res.body[0];
        }
      });
  }

  paginatorEvent(event: PageEvent): void {
    this.filter.pageIndex = event.pageIndex * event.pageSize;
    this.filter.pageSize = event.pageSize;
    if (this.isFilter) {
      this.getListBookingsFilter();
    } else {
      this.getListBookings(this.filter);
    }
  }

  getListBookings(filter: CriterialFilter): void {
    this.dataSourceBooking.data = [];
    this.bookingService.getListBookings(filter)
      .pipe(takeUntil(this.destroy$))
      .subscribe(res => {
        this.loading = false;
        this.tblBooking.renderRows();
        if (res.status === StatusCode.success && res.body.length > 0) {
          this.transformBookingRows(res.body);
          this.dataSourceBooking.data = res.body;
        }
      });
  }

  onClick_new(): void {
    this.router.navigate(['./booking-form']);
  }

  onClick_edit(id: number): void {
    this.router.navigate(['./booking-form', id]);
  }

  onClickPrint(booking: BookingModel): void {
    this.bookingService.getBookingByID(booking.ID)
      .pipe(takeUntil(this.destroy$))
      .subscribe(res => {
        if (res.status === StatusCode.success && res.body.length > 0) {
          const containers = res.body[0].container.filter(c => c.isActive === 1);
          containers.forEach((el: ContainerModel) => {
            if (el.etaborderDate != null) el.etaborderDate = this.datePip.formatdate(el.etaborderDate, 'dd-MMM-yy');
            if (el.clearanceDate != null) el.clearanceDate = this.datePip.formatdate(el.clearanceDate, 'dd-MMM-yy');
            if (el.pickUpDate != null) el.pickUpDate = this.datePip.formatdate(el.pickUpDate, 'dd-MMM-yy');
            if (el.deliveryDate != null) el.deliveryDate = this.datePip.formatdate(el.deliveryDate, 'dd-MMM-yy');
          });
          this.printBookingPage.onPrintBooking(res.body[0]);
        }
      });
  }

  onClick_remove(element: BookingModel): void {
    const dialogRef = this.dialog.open(AskForConfirmationDialogComponent, {
      width: '270px',
      data: { message: 'Are you sure ?', title: 'Remove' }
    });
    dialogRef.afterClosed()
      .pipe(takeUntil(this.destroy$))
      .subscribe(result => {
        if (result !== 1) return;
        this.bookingService.removeBooking(element.ID)
          .pipe(takeUntil(this.destroy$))
          .subscribe(res => {
            this.matSnackbar.open(res.body[0].toString(), res.status, { duration: 2000 });
            if (res.status === StatusCode.success) {
              this.dataSourceBooking.data.splice(this.dataSourceBooking.data.indexOf(element), 1);
              this.dataSourceBooking.sort = this.sort;
              this.tblBooking.renderRows();
            }
          });
      });
  }

  onFilter(): void {
    if (!this.filter) return;
    this.filter.fromDate = this.datePip.formatdate(this.filter.fromDate, 'yyyy-MM-dd');
    this.filter.toDate = this.datePip.formatdate(this.filter.toDate, 'yyyy-MM-dd');
    this.getCountBookingFilter();
    this.getListBookingsFilter();
    this.isFilter = true;
  }

  getCountBookingFilter(): void {
    this.bookingService.getCountBookingDetail(this.filter)
      .pipe(takeUntil(this.destroy$))
      .subscribe(res => {
        if (res.status === StatusCode.success && res.body.length > 0) {
          this.pageLength = res.body[0];
        }
      });
  }

  getListBookingsFilter(): void {
    this.loading = true;
    this.bookingService.getBookingListDetail(this.filter)
      .pipe(takeUntil(this.destroy$))
      .subscribe(res => {
        this.loading = false;
        this.dataSourceBooking.data = [];
        this.tblBooking.renderRows();
        if (res.status === StatusCode.success && res.body.length > 0) {
          this.transformBookingRows(res.body);
          this.dataSourceBooking.data = res.body;
        }
      });
  }

  initializeGlobalSearch(): void {
    this.search$
      .pipe(debounceTime(400), distinctUntilChanged(), takeUntil(this.destroy$))
      .subscribe(value => this.onClick_Search(value));
  }

  applyFilter(event: Event): void {
    const filterValue = (event.target as HTMLInputElement).value.trim();
    this.dataSourceBooking.filter = filterValue.toLowerCase();
    if (filterValue === '') {
      this.initFilter();
      return;
    }
    this.search$.next(filterValue);
  }

  refreshData(value: string): void {
    this.dataSourceBooking.filter = value;
    this.initFilter();
  }

  initNotification(): void {
    const messages: Messages[] = [];
    const data = this.dataSourceBooking.data.filter(b => b.dem != null || b.det != null);
    const currentDate = new Date();

    data.forEach(res => {
      const detFreeLeft = this.datePip.dateDiff(currentDate, new Date(res.detDue));
      const demFreeLeft = this.datePip.dateDiff(currentDate, new Date(res.demDue));
      let msg = '';

      if (this.det_due_warning_day >= detFreeLeft || currentDate > new Date(res.detDue)) {
        msg = 'The Detention is nearly over due: ' + res.CKSNFile;
      }
      if (this.dem_due_warning_day >= demFreeLeft || currentDate > new Date(res.demDue)) {
        msg = 'The Demurrage is nearly over due: ' + res.CKSNFile;
      }

      if (msg) {
        const message = new Messages();
        message.title = msg;
        message.ID = res.ID;
        message.date = this.datePip.formatdate(res.modify_date, 'dd-MMM-yyyy hh:mm aa');
        messages.push(message);
      }
    });

    this.messageBus.sendMessage(messages);
  }

  loadPredata(): void {
    this.predataService.getPreDefinedsByCriterial(Criterial.dem_due_warning)
      .pipe(takeUntil(this.destroy$))
      .subscribe(res => {
        if (res.status === StatusCode.success && res.body.length > 0) {
          this.dem_due_warning_day = Number(res.body[0].value);
        }
      });

    this.predataService.getPreDefinedsByCriterial(Criterial.det_due_warning)
      .pipe(takeUntil(this.destroy$))
      .subscribe(res => {
        if (res.status === StatusCode.success && res.body.length > 0) {
          this.det_due_warning_day = Number(res.body[0].value);
        }
      });
  }

  onClick_Search(criterial: string): void {
    this.filter.CKSNFile = criterial ? criterial.toUpperCase().trim() : '';
    this.loading = true;
    this.isSearching = true;
    this.dataSourceBooking.data = [];
    this.pageLength = 0;

    this.bookingService.getBookingByCKSNNo(this.filter)
      .pipe(takeUntil(this.destroy$))
      .subscribe(res => {
        this.tblBooking.renderRows();
        this.pageLength = res.body.length;
        this.loading = false;
        this.isSearching = false;

        if (res.status === StatusCode.success && res.body.length > 0) {
          this.transformBookingRows(res.body);
          this.dataSourceBooking.data = res.body;
        }
      });
  }

  getBookingStatuses(): void {
    this.predataService.getPreDefinedsByCriterial(Criterial.booking_status)
      .pipe(takeUntil(this.destroy$))
      .subscribe(res => {
        if (res.status === StatusCode.success && res.body.length > 0) {
          this.bookingStatuses = res.body;
          const all = new PreData();
          all.ID = Criterial.allValue;
          all.value = Criterial.all;
          this.bookingStatuses.unshift(all);
        }
      });
  }

  onClickTransferFile(booking: BookingModel): void {
    this.bookingStatusID = booking.bookingStatusID;
    this.bookingService.getBookingUserByID(booking.ID)
      .pipe(takeUntil(this.destroy$))
      .subscribe(res => {
        if (res.status === StatusCode.success && res.body.length > 0) {
          this.bookingID = res.body[0].ID;
          this.cksnfile = res.body[0].CKSNFile;
          this.filterForm.get('userOperation').setValue(res.body[0].operation);
        }
      });
  }

  // get list users booking
  getListOperationBooking() {
    const hasGroupDepartments = this.user.group.groupDepartment?.length > 0;
    // enable department filter for own department (isDepartment) OR joined departments
    this.filter.isDepartment = this.permission.isDepartment || hasGroupDepartments;
    this.filter.departmentList = hasGroupDepartments
      ? [this.user.group.departmentID, ...this.user.group.groupDepartment.map(gd => gd.departmentID)]
      : [this.user.group.departmentID];

    this.userService.getListOperationBooking(this.filter).subscribe(res => {
      if (res.status !== StatusCode.success || res.body.length === 0) return;

      this.userList = res.body.map(us => this.formatUserName(us));

      this.filteredUserOperation = this.filterForm.get("userOperation").valueChanges.pipe(
        startWith(''),
        map(value => typeof value === 'string' ? value : value ? value.firstName : ''),
        map(name => name ? this.onfilteredUserOperation(name) : this.userList.slice())
      );
    });
  }

  // search user from database by typed name
  onSearchOperationUser() {
    const typed = this.filterForm.get('userOperation').value;
    const name = typeof typed === 'string' ? typed.trim() : '';
    this.isSearchingUser = true;
    this.userService.getUserByName(name).subscribe(res => {
      this.isSearchingUser = false;
      if (res.status !== StatusCode.success || res.body.length === 0) return;
      const users: UserModel[] = res.body.map(us => this.formatUserName(us));
      this.userList = users;
      this.filteredUserOperation = this.filterForm.get('userOperation').valueChanges.pipe(
        startWith(''),
        map(value => typeof value === 'string' ? value : value ? value.firstName : ''),
        map(name => name ? this.onfilteredUserOperation(name) : this.userList.slice())
      );
    }, () => { this.isSearchingUser = false; });
  }

  private formatUserName(us: UserModel): UserModel {
    us.firstName = us.firstName.toLowerCase();
    us.firstName = us.firstName[0].toUpperCase() + us.firstName.slice(1);
    us.lastName = us.lastName.toUpperCase();
    return us;
  }

  updateBookingOperation(): void {
    if (this.bookingStatusID === this.doneBookingStatus) {
      this.matSnackbar.open("Could't transfer booking in Done status", 'Invalid', { duration: 3000 });
      return;
    }
    const operationID = this.filterForm.value.userOperation.ID;
    const booking = { bookingID: this.bookingID, operationID };
    this.bookingService.updateBookingOperation(booking)
      .pipe(takeUntil(this.destroy$))
      .subscribe(res => {
        if (res.status === StatusCode.success) {
          this.updateckoperationInExpense(booking);
          this.matSnackbar.open(res.body[0], res.status, { duration: 3000 });
          this.initFilter();
          this.getListOperationBooking();
        }
      });
  }

  updateckoperationInExpense(booking: { bookingID: number; operationID: number }): void {
    this.expenseservice.updateckoperationByID(booking)
      .pipe(takeUntil(this.destroy$))
      .subscribe(res => {
        if (res.status !== StatusCode.success) {
          this.matSnackbar.open(res.body[0], res.status, { duration: 4000 });
        }
      });
  }

  onSelectionUserOperationChanged(event: any): void {
    if (event.option.value) {
      this.filterReportMode.userOperationID = event.option.value.ID;
    }
  }

  onfilteredUserOperation(val: string): UserModel[] {
    const search = val.toLowerCase();
    return this.userList.filter(us =>
      us.firstName.toLowerCase().includes(search) ||
      us.lastName.toLowerCase().includes(search)
    );
  }

  displayFNUserOperation(us: UserModel): string {
    return us ? us.lastName + ' ' + us.firstName : '';
  }

  @HostListener('document:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent): void {
    if (event.ctrlKey && (event.key === 'p' || event.key === 'P')) {
      event.preventDefault();
    }
  }

  copyPlan(ID: number): void {
    this.bookingService.getBookingByID(ID)
      .pipe(takeUntil(this.destroy$))
      .subscribe(res => {
        if (res.status === StatusCode.success && res.body.length > 0) {
          const plan = this.buildCopyPlan(res.body[0] as BookingModel);
          if (plan) {
            this.copyToClipboard(plan);
          } else {
            this.matSnackbar.open("Can't Copy, please check your shipping mode!", StatusCode.logic_error, { duration: 3000 });
          }
        }
      });
  }

  getBookingByStatus(statusID: number): void {
    this.filter.bookingStatusID = statusID;
    this.setUpPagination(this.filter);
    this.getListBookings(this.filter);
  }

  getStatusClass(statusId: number): string {
    const statusMap: Record<number, string> = {
      [this.newBookingStatus]: 'badge-confirmed',
      [this.pendingBookingStatus]: 'badge-pending',
      [this.rejectBookingStatus]: 'badge-rejected',
      [this.doneBookingStatus]: 'badge-done',
    };
    return statusMap[statusId] ?? 'defaultStatus';
  }

  toggleStatus(statusId: number): void {
    if (this.selectedStatuses.has(statusId)) {
      this.selectedStatuses.delete(statusId);
    } else {
      this.selectedStatuses.add(statusId);
    }
  }

  applyStatusFilter(): void {
    // Reserved for multi-status filter implementation
  }

  clearStatusFilter(): void {
    this.selectedStatuses.clear();
  }

  // ─── Private helpers ─────────────────────────────────────────────────────────

  private transformBookingRows(rows: BookingModel[]): void {
    rows.forEach(ele => {
      ele.clientName = ele.customer.name;
      ele['consigneeName'] = ele.consignee?.name ?? '';
      ele['shipperName'] = ele.shipperExporterSeller?.name ?? '';
      if (ele.operation) {
        ele['user'] = ele.operation.lastName.toUpperCase() + ' '
          + ele.operation.firstName.charAt(0).toUpperCase()
          + ele.operation.firstName.slice(1).toLowerCase();
      }
      if (ele.broker?.name) ele.broker.name = ele.broker.name.toUpperCase();
      if (ele.broker2?.name) ele.broker2.name = ele.broker2.name.toUpperCase();
    });
  }

  private buildCopyPlan(booking: BookingModel): string | null {
    if (!booking.mode) return null;

    const file = booking.CKSNFile;
    const user = booking.operation?.firstName ?? '';
    const customer = booking.customer?.name ?? '';
    const cnee = booking.consignee?.name ?? '';
    const shipper = booking.shipperExporterSeller?.name ?? '';
    const mbl = booking.mbl ?? '';
    const bookingNumber = booking.bookingNumber || mbl;
    const com = booking.commodity ?? '';
    const shippingMode = booking.mode.value ?? '';
    const pod = booking.pod?.port ?? '';
    const dropOff = booking.container[0]?.ladenDepo ?? '';
    const receive = booking.container[0]?.etaborderDate
      ? this.datePip.formatdate(booking.container[0].etaborderDate, 'dd-MMM-yyyy') : 'N/A';
    const clearance = booking.container[0]?.clearanceDate
      ? this.datePip.formatdate(booking.container[0].clearanceDate, 'dd-MMM-yyyy') : 'N/A';

    let con = '';
    let conAndSize = '';
    const sizes: string[] = booking.container.map(c => {
      con += c.containerNo + '\n';
      conAndSize += c.containerNo + ' ' + c.containerSize + '\n';
      return c.containerSize;
    });

    const uniqueSizes = [...new Set(sizes)];
    const conSize = uniqueSizes
      .map(s => sizes.filter(x => x === s).length + '*' + s)
      .join(', ');

    let plan: string;
    let plan2: string;

    if (booking.mode.type === 'Import' || booking.mode.code === 1) {
      plan = `${file}\nCUSTOMER: ${customer}\nCNEE: ${cnee}\nBL: ${mbl}\nCONT: ${conSize}\nCOM: ${com}\n${con}RECEIVE: ${receive} (${dropOff})\nCLEARANCE: ${clearance}`;
      plan2 = `\n${file}\nCNEE: ${cnee}\nBL: ${mbl}\nCONT: ${conSize}\nCOM: ${com}\nCS: ${user}`;
    } else if (shippingMode.trim() === 'Air Export' || shippingMode.trim() === 'Land/Air Export') {
      plan = `${file}\nCUSTOMER: ${customer}\nSHIPPER: ${shipper}\nCOMMODITY: ${com}\nCONT: ${conSize}\n${conAndSize}RECEIVE: ${receive}\nCLEARANCE: ${clearance}`;
      plan2 = `\n${shippingMode}\nMAWB NO: ${mbl}\nPOD: ${pod}`;
    } else {
      plan = `${file}\nCUSTOMER: ${customer}\nSHIPPER: ${shipper}\nCOMMODITY: ${com}\nCONT: ${conSize}\n${conAndSize}CLEARANCE: ${clearance}`;
      plan2 = `\n${shippingMode}\nBOOKING NO: ${bookingNumber}\nPOD: ${pod}`;
    }

    return plan + '\n' + plan2;
  }

  private copyToClipboard(text: string): void {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        this.matSnackbar.open('Copied to clipboard', StatusCode.success, { duration: 3000 });
      }).catch(() => this.fallbackCopy(text));
    } else {
      this.fallbackCopy(text);
    }
  }

  private fallbackCopy(text: string): void {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
    this.matSnackbar.open('Copied to clipboard', StatusCode.success, { duration: 3000 });
  }
}
