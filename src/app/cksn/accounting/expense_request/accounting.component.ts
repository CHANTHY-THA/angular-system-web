import { Component, HostListener, OnInit, OnDestroy, ViewChild, AfterViewInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTable, MatTableDataSource } from '@angular/material/table';
import { Router } from '@angular/router';
import { ServiceOperationModel } from 'src/app/model/service_operation.model';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { Permission } from 'src/app/model/permission.model';
import { UserModel } from 'src/app/model/user.model';
import { Criterial } from 'src/app/services/predata/criterial';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';
import { SessionManagement } from 'src/app/utilities/session_management';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { AskForConfirmationDialogComponent } from '../../ask-for-confirmation-dialog/ask-for-confirmation-dialog.component';
import { PredataService } from 'src/app/services/predata/predata.service';
import { PreData } from 'src/app/model/pre.data';
import { ExpenseRequest } from 'src/app/services/expenseoperation/expense.service';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import { ExpenseOperationModulRequest } from 'src/app/model/expenst_operation.model';
import { MatSort } from '@angular/material/sort';
import { OfficeModel } from 'src/app/model/office.model';
import { OfficeService } from 'src/app/services/offices/office.service';
import { UserService } from 'src/app/services/user/user.service';
import { FormControl, FormGroup } from '@angular/forms';
import { MatOptionSelectionChange } from '@angular/material/core';
import { Observable, Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged, map, startWith, takeUntil } from 'rxjs/operators';
import { NotificationService, Messages } from 'src/app/services/notification/notification.service';
import { PrintPageComponentService } from '../../print-page-component/print-page-component';
import swal from 'sweetalert2';
import { ImportExpenseModalComponent } from './import-expense-modal/import-expense-modal.component';
import { SelectionModel } from '@angular/cdk/collections';

export class FilterReportModel {
  fromDate: Date
  toDate: Date
  userOperationID: number
  expenseStatusID: number
  officeID: number
  selectionDate: String
  CKSNFile: String
}

export interface DateFilter {
  val: String
  label: String
}

@Component({
  selector: 'app-accounting',
  templateUrl: './accounting.component.html',
  styleUrls: ['./accounting.component.scss']
})
export class AccountingComponent implements OnInit, AfterViewInit, OnDestroy {
  displayedColumns: string[] = ["checkbox", "CKSNFile", 'OFFICE', "user", "CONSIGNEE", "SHIPPER", "amount", "feedback", "submitDate", "modify_date", "clearanceDate", "bk_user", "approve_by", "status", "action"];
  preExpenseList: ServiceOperationModel[] = [];
  public dataSourceExpense: MatTableDataSource<ExpenseOperationModulRequest> = new MatTableDataSource();
  @ViewChild('tblExpense', { static: false }) tblExpense: MatTable<any>;
  @ViewChild(MatSort, { static: false }) sort: MatSort;
  selection = new SelectionModel<ExpenseOperationModulRequest>(true, []);

  pageLength = 0;
  pageSize = 30;
  pageSizeOptions: number[] = [30, 50, 100];

  expenseStatuses: PreData[] = [];
  expenseStatusesFilterList: PreData[] = [];
  expenseStatusesList: PreData[] = [];
  officeList: OfficeModel[] = [];
  userList: UserModel[] = [];
  expenseReport = [];
  expenseStatusID: number;
  selectStatusID: number;
  filteredUserOperation: Observable<UserModel[]>;
  expenseRequest = new ExpenseOperationModulRequest();
  totalExpense = 0;
  confirmedBy = '';
  confirmedDate = '';
  userName = '';
  expenseStatus = "";
  exportSuccess = 0;
  progress: number = 0;
  startTime: number = 0;
  elapsedTime: string = "";

  private readonly destroy$ = new Subject<void>();
  private readonly search$ = new Subject<string>();

  dateFilter: DateFilter[] = [
    { label: "Create Date", val: "create_date" },
    { label: "Submit Date", val: "submit_date" },
    { label: "Complete Date", val: "complete_date" }
  ]

  criterial = '';
  filter: CriterialFilter
  session: SessionManagement = new SessionManagement();
  user: UserModel;
  permission: Permission
  groupID: number
  officeID: number
  userID: number
  isFilter = false;
  exportStatus = false;
  loading = false;
  isSearching = false;
  isFocused: boolean = false;

  draftStatus = Criterial.expense_status_draft;
  rejectStatus = Criterial.expense_status_reject;
  submitStatus = Criterial.expense_status_submitted;
  verifyStatus = Criterial.expense_status_verified;
  approveStatus = Criterial.expense_status_approved;
  completeStatus = Criterial.expense_status_completed;

  statusClassMap: Record<number, string> = {
    [this.draftStatus]: 'badge-draft',
    [this.rejectStatus]: 'badge-rejected',
    [this.submitStatus]: 'badge-confirmed',
    [this.verifyStatus]: 'badge-checking',
    [this.approveStatus]: 'badge-approved',
    [this.completeStatus]: 'badge-done',
  };

  filterForm = new FormGroup({
    fromDate: new FormControl(),
    toDate: new FormControl(),
    userOperation: new FormControl(),
    expenseStatus: new FormControl([]),
    officeID: new FormControl(),
    CKSNFile: new FormControl(),
    selectionDate: new FormControl("create_date"),
  });

  constructor(
    private readonly datePip: DateFormatPipe,
    public readonly router: Router,
    private readonly dialog: MatDialog,
    private readonly predataService: PredataService,
    private readonly officeService: OfficeService,
    private readonly userService: UserService,
    private readonly matSnackbar: MatSnackBar,
    private readonly expenseservice: ExpenseRequest,
    private readonly messageBus: NotificationService,
    private readonly printExpenseService: PrintPageComponentService
  ) { }

  ngOnInit(): void {
    this.user = this.session.getLoginSession() as UserModel;
    this.userID = this.user.ID;
    this.groupID = this.user.group.ID;
    this.permission = this.user.group.groupPermission.find(res => res.pageID == Criterial.expenseRequestID);

    if (this.permission && this.permission.isView) {
      this.initFilter();
      this.loadExpenseStatuses();
      this.getOfficeList();
      this.getAllUserList();
      this.initializeGlobalSearch();
    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  ngAfterViewInit() {
    this.dataSourceExpense.sort = this.sort;

    const filterModal = document.getElementById('modalFilter');
    filterModal?.addEventListener('hide.bs.modal', () => {
      (document.activeElement as HTMLElement)?.blur();
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ─── Private helpers ────────────────────────────────────────────────────────

  private formatUserName(user: { lastName: string; firstName: string }): string {
    if (!user) return '';
    const last = user.lastName.toUpperCase();
    const first = user.firstName[0].toUpperCase() + user.firstName.substring(1).toLowerCase();
    return `${last} ${first}`;
  }

  private mapExpenseUserNames(expense: ExpenseOperationModulRequest): void {
    if (expense.operation) expense["user"] = this.formatUserName(expense.operation);
    if (expense.ckoperation) expense["bk_user"] = this.formatUserName(expense.ckoperation);
    if (expense.approveby) expense["approve_by"] = this.formatUserName(expense.approveby);
  }

  // ─── Statuses (single API call) ─────────────────────────────────────────────

  loadExpenseStatuses(): void {
    this.predataService.getPreDefinedsByCriterial(Criterial.expense_status)
      .pipe(takeUntil(this.destroy$))
      .subscribe(res => {
        if (res.status !== StatusCode.success || res.body.length === 0) return;

        const statuses: PreData[] = res.body;

        // ── expenseStatuses (filter dropdown + "All" entry) ──
        // const allEntry = new PreData();
        // allEntry.ID = Criterial.allValue;
        // allEntry.value = Criterial.all;

        // this.expenseStatuses = [allEntry, ...statuses];
        // this.expenseStatusID = Criterial.allValue;

        // ── expenseStatusesFilterList (report dropdown, no "All" entry — uses Select All toggle) ──
        this.expenseStatusesFilterList = [...statuses];
        this.filterForm.get("expenseStatus").setValue(statuses.map(s => s.ID));

        // ── expenseStatusesList (status-update-bar, permission-filtered) ──
        statuses.forEach(status => {
          const { isDraft, isSubmit, isVerify, isApprove, isComplete } = this.permission;
          const id = status.ID;

          if (isDraft && id === Criterial.expense_status_draft) { this.selectStatusID = id; this.expenseStatusesList.push(status); }
          else if (isSubmit && id === Criterial.expense_status_submitted) { this.selectStatusID = id; this.expenseStatusesList.push(status); }
          else if (isVerify && id === Criterial.expense_status_verified) { this.selectStatusID = id; this.expenseStatusesList.push(status); }
          else if (isApprove && id === Criterial.expense_status_approved) { this.selectStatusID = id; this.expenseStatusesList.push(status); }
          else if (isComplete && id === Criterial.expense_status_completed) { this.selectStatusID = id; this.expenseStatusesList.push(status); }
        });
      });
  }

  // ─── Selection ───────────────────────────────────────────────────────────────

  isAllSelected(): boolean {
    const numSelected = this.selection.selected.length;
    const numRows = this.dataSourceExpense.filteredData.filter(row => this.isSelectable(row)).length;
    return numSelected === numRows;
  }

  masterToggle(): void {
    if (this.isAllSelected()) {
      this.selection.clear();
    } else {
      this.dataSourceExpense.filteredData.forEach(row => {
        if (this.isSelectable(row)) this.selection.select(row);
      });
    }
  }

  isSelectable(element: ExpenseOperationModulRequest): boolean {
    const statusId = element.expenseStatus?.ID;
    const p = this.permission;
    return !(
      (p.isApprove && statusId !== this.submitStatus) ||
      (p.isComplete && statusId !== this.approveStatus)
    );
  }

  // ─── Filter init ─────────────────────────────────────────────────────────────

  initFilter(): void {
    this.filter = new CriterialFilter();

    const fromDate = new Date();
    fromDate.setDate(fromDate.getDate() - 30);
    this.filter.fromDate = this.datePip.formatdate(fromDate, "yyyy-MM-dd");

    const toDate = new Date();
    toDate.setDate(toDate.getDate() + 1);
    this.filter.toDate = this.datePip.formatdate(toDate, "yyyy-MM-dd");

    this.filterForm.get("fromDate").setValue(fromDate);
    this.filterForm.get("toDate").setValue(toDate.toISOString());

    if (this.permission.isDraft || this.permission.isSubmit) {
      this.filter.expenseStatusID = Criterial.expense_status_draft;
    } else if (this.permission.isVerify || this.permission.isApprove) {
      this.filter.expenseStatusID = Criterial.expense_status_submitted;
    } else if (this.permission.isComplete) {
      this.filter.expenseStatusID = Criterial.expense_status_approved;
    } else if (this.permission.isViewAll) {
      this.filter.expenseStatusID = Criterial.allValue;
    }

    this.filter.userID = this.permission.isViewAll ? Criterial.allValue : parseInt(this.session.getUID());
    this.filter.pageIndex = 0;
    this.filter.pageSize = this.pageSize;
    this.filter.isViewAll = this.permission.isViewAll;
    this.filter.isDepartment = this.permission.isDepartment;
    this.filter.departmentID = this.user.group.departmentID;
    this.filter.selectionDate = "create_date";

    this.getListExpenseOperations(this.filter);
  }

  // ─── Pagination ──────────────────────────────────────────────────────────────


  paginatorEvent(event: any): void {
    const pageIndex = event.pageIndex * event.pageSize;
    this.filter.pageIndex = pageIndex;
    this.filter.pageSize = event.pageSize;
    this.selection.clear();

    if (this.isFilter) {
      this.getListExpenseByFilter(this.filter);
    } else {
      this.getListExpenseOperations(this.filter);
    }
  }

  // ─── Data loading ────────────────────────────────────────────────────────────

  getListExpenseOperations(dataFilter: CriterialFilter): void {
    this.dataSourceExpense.data = [];
    this.loading = true;

    this.expenseservice.getListExpenseOperations(dataFilter)
      .pipe(takeUntil(this.destroy$))
      .subscribe(res => {
        this.loading = false;
        this.tblExpense.renderRows();

        if (res.status !== StatusCode.success || res.body.length === 0) return;

        const { data, total } = res.body[0];
        this.pageLength = total;

        const fromDate = new Date();
        fromDate.setDate(fromDate.getDate() - 30);
        const lastMonth = this.datePip.formatdate(fromDate, "yyyy-MM-dd");
        const user = this.session.getLoginSession() as UserModel;
        const expiredDate: ExpenseOperationModulRequest[] = [];

        data.forEach(el => {
          const expense = el as ExpenseOperationModulRequest;
          this.isFilter = false;


          this.mapExpenseUserNames(expense);

          const modify_date = this.datePip.formatdate(expense.modify_date, "yyyy-MM-dd");
          if (lastMonth > modify_date &&
            el.expenseStatusID === Criterial.expense_status_draft &&
            expense.operationID === user.ID) {
            expiredDate.push(expense);
          }
        });

        this.dataSourceExpense.data = data;
        if (expiredDate.length > 0) this.deleteDraftExpired(expiredDate);
      });
  }

  // ─── Notification ────────────────────────────────────────────────────────────

  onAlertNotification(): void {
    const newDate = this.datePip.formatdate(new Date(), "yyyy-MM-dd");
    this.filter.newDate = newDate;

    this.expenseservice.getExpenseNotification(this.filter)
      .pipe(takeUntil(this.destroy$))
      .subscribe(res => {
        if (res.status !== StatusCode.success || res.body.length === 0) return;

        const messages: Messages[] = [];
        res.body.forEach(ex => {
          const modifyDate = this.datePip.formatdate(ex.modify_date, "yyyy-MM-dd");
          if (modifyDate < newDate) return;

          let msg = "";
          const { expenseStatusID, lastmodify_by: operation, isEdit, CKSNFile } = ex;

          if (isEdit) {
            if (expenseStatusID === Criterial.expense_status_draft) msg = `${operation} has update the expense: ${CKSNFile}`;
            else if (expenseStatusID === Criterial.expense_status_submitted) msg = `${operation} has submitte the expense: ${CKSNFile}`;
            else if (expenseStatusID === Criterial.expense_status_verified) msg = `${operation} have verify the expense: ${CKSNFile}`;
            else if (expenseStatusID === Criterial.expense_status_approved) msg = `${operation} have approve the expense: ${CKSNFile}`;
            else if (expenseStatusID === Criterial.expense_status_completed) msg = `${operation} have complete the expense: ${CKSNFile}`;
          } else {
            msg = `${operation} has created the expense: ${CKSNFile}`;
          }

          if (!msg) return;
          const message = new Messages();
          message.title = msg;
          message.date = this.datePip.formatdate(ex.modify_date, "dd-MMM-yyyy hh:mm aa");
          messages.push(message);
        });

        this.messageBus.sendMessage(messages);
      });
  }

  // ─── Navigation ──────────────────────────────────────────────────────────────

  onClick_edit(id: number): void {
    this.router.navigate(["./expense-form", id]);
  }

  // ─── Search ──────────────────────────────────────────────────────────────────

  initializeGlobalSearch(): void {
    this.search$
      .pipe(debounceTime(400), distinctUntilChanged(), takeUntil(this.destroy$))
      .subscribe(value => this.onClick_Search(value));
  }

  applyFilter(event: any): void {
    this.selection.clear();
    const filterValue = (event.target as HTMLInputElement).value.trim();
    this.dataSourceExpense.filter = filterValue.toLowerCase();

    if (filterValue === '') {
      this.initFilter();
      return;
    }

    this.search$.next(filterValue);
  }

  refreshData(value: string): void {
    this.dataSourceExpense.filter = value;
    this.expenseReport = [];
    this.initFilter();
    this.selection.clear();
  }

  // ─── Expired drafts ──────────────────────────────────────────────────────────

  deleteDraftExpired(element: ExpenseOperationModulRequest[]): void {
    const dialogRef = this.dialog.open(AskForConfirmationDialogComponent, {
      width: '400px',
      data: {
        title: "Remove",
        message: `Do you want to remove ${element.length} expired draft file(s)?`,
        items: element.map(e => e.CKSNFile)
      }
    });

    dialogRef.afterClosed()
      .pipe(takeUntil(this.destroy$))
      .subscribe(result => {
        if (result !== 1) return;
        element.forEach(el => {
          this.expenseservice.removeExpense(el.ID)
            .pipe(takeUntil(this.destroy$))
            .subscribe(res => {
              this.matSnackbar.open(res.body[0].toString(), res.status, { duration: 2000 });
              if (res.status === StatusCode.success) {
                this.dataSourceExpense.data.splice(this.dataSourceExpense.data.indexOf(el), 1);
                this.tblExpense.renderRows();
                this.pageLength = this.dataSourceExpense.data?.length;
              }
            });
        });
      });
  }

  // ─── User autocomplete ───────────────────────────────────────────────────────

  displayFNUserOperation(us: UserModel): string {
    if (!us || us.firstName === Criterial.all) return Criterial.all;
    return us ? `${us.lastName} ${us.firstName}` : '';
  }

  onfilteredUserOperation(val: string): UserModel[] {
    return this.userList.filter(us =>
      (us.firstName + "" + us.lastName).toLowerCase().includes(val.toLowerCase())
    );
  }

  // ─── Remove ──────────────────────────────────────────────────────────────────

  onClick_remove(element: ExpenseOperationModulRequest): void {
    const filter = new CriterialFilter();
    filter.CKSNFile = element.CKSNFile.toUpperCase().trim();
    filter.isViewAll = true;

    let existList: ExpenseOperationModulRequest[] = [];
    this.expenseservice.getExpenseRequestByCKSNNo(filter)
      .pipe(takeUntil(this.destroy$))
      .subscribe(res => {
        if (res.status === StatusCode.success && res.body.length > 0) {
          existList = res.body[0].data.filter(e => e.CKSNFile === element.CKSNFile);
        }
      });

    const dialogRef = this.dialog.open(AskForConfirmationDialogComponent, {
      width: '270px',
      data: { message: `Are you sure to remove this ${element.CKSNFile} File?`, title: "Remove" }
    });

    dialogRef.afterClosed()
      .pipe(takeUntil(this.destroy$))
      .subscribe(result => {
        if (result !== 1) return;
        this.expenseservice.removeExpense(element.ID)
          .pipe(takeUntil(this.destroy$))
          .subscribe(res => {
            if (res.status === StatusCode.success) {
              this.onClickUpdateNumOfExist(existList);
              this.dataSourceExpense.data.splice(this.dataSourceExpense.data.indexOf(element), 1);
              this.tblExpense.renderRows();
              this.matSnackbar.open("Deleted", "success", { duration: 2000 });
            } else {
              this.matSnackbar.open(res.body[0].toString(), res.status, { duration: 2000 });
            }
          });
      });
  }

  onClickUpdateNumOfExist(expenseList: ExpenseOperationModulRequest[]): void {
    const numOfExist = expenseList.length - 1;
    expenseList.forEach(expense => {
      const ex = { 'ID': expense.ID, 'numOfExist': numOfExist };
      this.expenseservice.updateNumOfexist(ex)
        .pipe(takeUntil(this.destroy$))
        .subscribe();
    });
  }

  // ─── Search by CKSN file ─────────────────────────────────────────────────────

  onClick_Search(criterial: string): void {
    this.filter.CKSNFile = criterial?.toUpperCase().trim();
    this.selection.clear();
    this.isSearching = true;
    this.dataSourceExpense.data = [];
    this.pageLength = 0;

    this.expenseservice.getExpenseRequestByCKSNNo(this.filter)
      .pipe(takeUntil(this.destroy$))
      .subscribe(res => {
        this.isSearching = false;

        if (res.status !== StatusCode.success || res.body.length === 0) return;

        const { data, total } = res.body[0];
        this.pageLength = total;

        this.expenseStatusID = data[0]?.expenseStatusID;
        data.forEach(el => this.mapExpenseUserNames(el as ExpenseOperationModulRequest));
        this.dataSourceExpense.data = data;
      });
  }

  // ─── Status list loading (already merged above) ──────────────────────────────

  getOfficeList(): void {
    this.officeService.getAllOffices()
      .pipe(takeUntil(this.destroy$))
      .subscribe(res => {
        if (res.status !== StatusCode.success || res.body.length === 0) return;

        this.officeList = res.body;
        const pre = new OfficeModel();
        pre.ID = Criterial.allValue;
        pre.Name = Criterial.all;
        this.officeList.unshift(pre);

        this.filterForm.get("officeID").setValue(this.officeList[0].ID);
        this.officeID = this.officeList[0].ID;
      });
  }

  getAllUserList(): void {
    const filter = { "operationID": this.filter.userID, "isViewAll": this.filter.isViewAll };

    this.userService.getListOperationExpense(filter)
      .pipe(takeUntil(this.destroy$))
      .subscribe(res => {
        if (res.status !== StatusCode.success || res.body.length === 0) return;

        this.userList = res.body;

        if (this.permission.isViewAll) {
          const pre = new UserModel();
          pre.ID = Criterial.allValue;
          pre.firstName = Criterial.all;
          pre.lastName = "";
          this.userList.unshift(pre);
        }

        this.filteredUserOperation = this.filterForm.get("userOperation").valueChanges.pipe(
          startWith(''),
          map(value => typeof value === 'string' ? value : value ? value.name : ''),
          map(name => name ? this.onfilteredUserOperation(name) : this.userList.slice())
        );

        this.filterForm.get("userOperation").setValue(this.userList[0]);
        this.userID = this.userList[0].ID;

        this.userList.forEach(us => {
          us.firstName = us.firstName[0].toUpperCase() + us.firstName.slice(1).toLowerCase();
          us.lastName = us.lastName.toUpperCase();
        });
      });
  }

  // ─── Filter by status (tab click) ────────────────────────────────────────────

  getExpenseByStatus(expenseStatusID: number): void {
    this.expenseStatusID = expenseStatusID;
    this.filter.selectedStatuses = [expenseStatusID];
    this.filter.expenseStatusID = 0;
    this.filter.pageIndex = 0;
    this.getListExpenseByFilter(this.filter);
  }

  // ─── Select All statuses toggle ──────────────────────────────────────────────

  get allStatusesSelected(): boolean {
    const selected: number[] = this.filterForm.get('expenseStatus').value ?? [];
    return selected.length === this.expenseStatusesFilterList.length && this.expenseStatusesFilterList.length > 0;
  }

  get someStatusesSelected(): boolean {
    const selected: number[] = this.filterForm.get('expenseStatus').value ?? [];
    return selected.length > 0 && !this.allStatusesSelected;
  }

  onSelectAllStatuses(event: MatOptionSelectionChange): void {
    if (!event.isUserInput) return;
    const ctrl = this.filterForm.get('expenseStatus');
    if (event.source.selected) {
      ctrl.setValue(this.expenseStatusesFilterList.map(s => s.ID));
    } else {
      ctrl.setValue([]);
    }
  }

  // ─── Filter form submit ───────────────────────────────────────────────────────

  onFilter(): void {
    if (!this.filter) return;

    this.exportSuccess = 0;
    this.progress = 0;
    this.elapsedTime = "";
    this.selection.clear();

    const { fromDate, toDate, expenseStatus, selectionDate, userOperation } = this.filterForm.value;
    this.filter.fromDate = this.datePip.formatdate(fromDate, "yyyy-MM-dd");
    this.filter.toDate = this.datePip.formatdate(toDate, "yyyy-MM-dd");
    this.filter.selectedStatuses = expenseStatus ?? [];
    this.filter.expenseStatusID = 0;
    this.filter.selectionDate = selectionDate;
    this.filter.userID = userOperation.ID;
    this.filter.pageIndex = 0;

    this.getListExpenseByFilter(this.filter);
  }

  getListExpenseByFilter(filter: CriterialFilter): void {
    this.dataSourceExpense.data = [];
    this.pageLength = 0;
    this.selection.clear();

    this.expenseservice.getListExpenseByFilter(filter)
      .pipe(takeUntil(this.destroy$))
      .subscribe(res => {
        if (res.status !== StatusCode.success || res.body.length === 0) return;

        const { data, total } = res.body[0];
        this.pageLength = total;
        this.isFilter = true;

        data.forEach(el => this.mapExpenseUserNames(el as ExpenseOperationModulRequest));

        this.dataSourceExpense.data = data;
      });
  }

  // ─── Batch status update ──────────────────────────────────────────────────────

  onClick_updateStatus(): void {
    const expenseStatus = this.expenseStatusesList.find(ex => ex.ID === this.selectStatusID);
    this.onLoadingStatus(expenseStatus);

    swal({
      title: `Are you sure to ${this.expenseStatus}?`,
      text: "You won't be able to revert this!",
      type: 'warning',
      showCancelButton: true,
      confirmButtonClass: 'btn btn-info',
      cancelButtonClass: 'btn btn-default ml-3',
      confirmButtonText: 'Yes',
      buttonsStyling: false
    }).then(result => {
      if (!result.value) return;

      const user = this.session.getLoginSession() as UserModel;
      const newDate = this.datePip.formatdate(new Date(), 'yyyy-MM-dd hh:mm aa');

      const updatePromises = this.selection.selected.map((expenseRequest, index) => {
        expenseRequest.expenseStatusID = this.selectStatusID;
        expenseRequest.expenseStatus = expenseStatus;

        if (expenseRequest.expenseStatusID === Criterial.expense_status_submitted) {
          expenseRequest.submitDate = newDate;
        }
        if (expenseRequest.expenseStatusID === Criterial.expense_status_approved) {
          expenseRequest.approveID = user.ID;
          expenseRequest.approveby = user;
          expenseRequest.approve_date = newDate;
        }
        if (expenseRequest.expenseStatusID === Criterial.expense_status_completed) {
          expenseRequest.complete_date = newDate;
        }

        expenseRequest.modify_date = newDate;
        expenseRequest.lastmodify_by = this.formatUserName(user);

        return new Promise<void>(resolve => {
          this.expenseservice.saveExpenseOperation(expenseRequest).subscribe(async res => {
            if (res.status === StatusCode.success) {
              if (expenseRequest.expenseStatusID === Criterial.expense_status_completed) {
                expenseRequest.isDownload = true;
                await this.printExpenseService.onPrintExpense(expenseRequest, index);
              }
              this.dataSourceExpense.data = this.dataSourceExpense.data.filter(ex => ex.ID !== expenseRequest.ID);
              this.dataSourceExpense.sort = this.sort;
              this.tblExpense.renderRows();
            } else {
              this.matSnackbar.open(res.body[0].toString(), "Close");
            }
            resolve();
          });
        });
      });

      Promise.all(updatePromises).then(() => {
        this.matSnackbar.open("Success", "Success", { duration: 3000 });
        this.selection.clear();
        this.initFilter();
      });
    });
  }

  onLoadingStatus(status: PreData): void {
    const exStatus = status.value.toLocaleLowerCase();

    if (exStatus === Criterial.status_draft.toLocaleLowerCase()) this.expenseStatus = Criterial.status_draft;
    else if (exStatus === Criterial.status_reject.toLocaleLowerCase()) this.expenseStatus = Criterial.status_reject;
    else if (exStatus === Criterial.status_submitted.toLocaleLowerCase()) this.expenseStatus = Criterial.status_submit;
    else if (exStatus === Criterial.status_approved.toLocaleLowerCase()) this.expenseStatus = Criterial.status_approve;
    else if (exStatus === Criterial.status_completed.toLocaleLowerCase()) this.expenseStatus = Criterial.status_complete;
  }

  // ─── Print / Export ───────────────────────────────────────────────────────────

  @HostListener('document:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent): void {
    if (event.ctrlKey && (event.key === 'p' || event.key === 'P')) {
      event.preventDefault();
    }
  }

  onClick_print(element: ExpenseOperationModulRequest): void {
    const index = this.dataSourceExpense.data.indexOf(element);
    this.expenseservice.getExpenseByID(element.ID)
      .pipe(takeUntil(this.destroy$))
      .subscribe(res => {
        if (res.status === StatusCode.success && res.body.length > 0) {
          this.expenseRequest = res.body[0] as ExpenseOperationModulRequest;
          this.printExpenseService.onPrintExpense(this.expenseRequest, index);
        }
      });
  }

  async onClickExportPDF(): Promise<void> {
    this.exportStatus = true;
    let count = 0;
    this.exportSuccess = 0;
    this.progress = 0;
    this.startTime = Date.now();
    this.printExpenseService.onResetCompletedDownload();

    this.dataSourceExpense.data.forEach(async (expenseRequest, index) => {
      expenseRequest.isDownload = true;
      this.exportSuccess = await this.printExpenseService.onPrintExpense(expenseRequest, index);
      this.progress = Math.round((this.exportSuccess / this.dataSourceExpense.data.length) * 100);
      this.elapsedTime = ((Date.now() - this.startTime) / 60000).toFixed(2);
      count += 1;

      if (count === this.dataSourceExpense.data.length) {
        this.exportStatus = false;
      }
    });
  }

  // ─── Import modal ─────────────────────────────────────────────────────────────

  openModal(): void {
    this.dialog.open(ImportExpenseModalComponent, {
      width: '600px',
      data: {}
    });
  }
}
