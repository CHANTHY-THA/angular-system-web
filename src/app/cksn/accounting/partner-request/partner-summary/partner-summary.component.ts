import { Router } from '@angular/router';
import { Component, HostListener, OnInit, OnDestroy, ViewChild, AfterViewInit } from "@angular/core";
import { MatTable, MatTableDataSource } from "@angular/material/table";
import { MatSnackBar } from '@angular/material/snack-bar';
import { CriterialFilter } from "src/app/model/filter/criterialFilter";
import { UserModel } from "src/app/model/user.model";
import { Criterial } from "src/app/services/predata/criterial";
import { ComponentUtilities } from "src/app/utilities/componentUtilities";
import { SessionManagement } from "src/app/utilities/session_management";
import { StatusCode } from "src/app/utilities/StatusCode";
import { PreData } from "src/app/model/pre.data";
import { DateFormatPipe } from "src/app/utilities/DateFormatPipe";
import { MatSort } from "@angular/material/sort";
import { UserService } from "src/app/services/user/user.service";
import { FormControl, FormGroup } from "@angular/forms";
import { PartnerPortalModel } from 'src/app/model/partnerPortal.model';
import { PartnerPortalService } from 'src/app/services/partnerPortal/partnerPortal.service';
import { JWTHelper } from 'src/app/utilities/jwt';
import { environment_portal } from "src/environments/environment-portal.uat";
import { PartnerPrintPageService } from 'src/app/cksn/print-page-component/partner-print-page';
import { Observable, Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged, map, startWith, takeUntil } from "rxjs/operators";
import { SelectionModel } from '@angular/cdk/collections';
import swal from 'sweetalert2';
import { MatDialog } from '@angular/material/dialog';
import { ImportPartnerModalComponent } from '../import-modal/import-modal.component';
import { BaseComponent } from 'src/app/cksn/baseComponent';

@Component({
  selector: 'app-partner-summary',
  templateUrl: './partner-summary.component.html',
  styleUrls: ['./partner-summary.component.scss']
})
export class PartnerSummaryComponent extends BaseComponent implements OnInit, AfterViewInit, OnDestroy {
  displayedColumns: string[] = ["checkbox", "CKSNFile", "userName", "CONSIGNEE", "SHIPPER", "amount", "remark", "operationName", "approveUser", "submit_date", "clearance_date", "modify_date", "status", "action"];
  public dataSourcePartner: MatTableDataSource<PartnerPortalModel> = new MatTableDataSource();
  @ViewChild("tblPartnerPortal", { static: false }) tblPartnerPortal: MatTable<any>;
  @ViewChild(MatSort, { static: false }) sort: MatSort;
  selection = new SelectionModel<PartnerPortalModel>(true, []);

  pageLength = 0;
  pageSize = 10;
  pageSizeOptions: number[] = [10, 30, 50];

  portalStatuses: PreData[] = [];
  portalStatusesList: PreData[] = [];
  selectStatusID: number;

  criterial = "";
  filter = new CriterialFilter();
  loading = false;
  isFilter = false;
  isFocused = false;
  isSearching = false;
  menuOpen = false;

  filteredPartner: Observable<UserModel[]>;
  partnerList: UserModel[] = [];

  private readonly destroy$ = new Subject<void>();
  private readonly search$ = new Subject<string>();

  partnerStatusDraftID: number = Criterial.portal_status_draft;
  partnerStatusSubmitID: number = Criterial.portal_status_submitted;
  partnerStatusApproveID: number = Criterial.portal_status_approved;
  partnerStatusCompleteID: number = Criterial.portal_status_completed;
  partnerStatusRejectID: number = Criterial.portal_status_reject;

  statusClassMap: Record<number, string> = {
    [this.partnerStatusDraftID]: 'onDraftStatus',
    [this.partnerStatusRejectID]: 'onRejectStatus',
    [this.partnerStatusSubmitID]: 'onSubmitStatus',
    [this.partnerStatusApproveID]: 'onApproveStatus',
    [this.partnerStatusCompleteID]: 'onCompleteStatus',
  };

  filterForm = new FormGroup({
    fromDate: new FormControl(),
    toDate: new FormControl(),
    user: new FormControl(),
    portalStatusID: new FormControl(),
  });

  constructor(
    public router: Router,
    private readonly datePip: DateFormatPipe,
    private readonly userService: UserService,
    private readonly partnerPortalService: PartnerPortalService,
    private readonly jwtService: JWTHelper,
    private readonly sessionService: SessionManagement,
    private readonly partnerPrintPageService: PartnerPrintPageService,
    private readonly matSnackbar: MatSnackBar,
    private readonly dialog: MatDialog,
  ) { super(router); }

  async loginPortal(): Promise<boolean> {
    const portal_token = this.sessionService.getAcTokenPortal();
    const isTokenExpired = portal_token ? this.jwtService.isTokenExpired(portal_token) : true;

    if (isTokenExpired) {
      const user = new UserModel();
      user.userName = environment_portal.portal_user;
      user.password = environment_portal.portal_password;
      return new Promise(resolve => {
        this.userService.loginPortal(user).subscribe(
          res => {
            if (res.status === StatusCode.success) {
              this.sessionService.setAcTokenPortal(res.body[0].access_token);
            }
            resolve(true);
          },
          () => resolve(false)
        );
      });
    }
    return true;
  }

  async ngOnInit(): Promise<void> {
    this.user = this.session.getLoginSession() as UserModel;
    this.permission = this.user.group.groupPermission.find(res => res.pageID == Criterial.partnerRequestID);

    if (this.permission?.isView) {
      const status = await this.loginPortal();
      if (status) {
        this.initFilter();
        this.getPartnerPortalStatus();
        this.getPartnerUserList();
        this.initializeGlobalSearch();
      }
    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  ngAfterViewInit(): void {
    this.dataSourcePartner.sort = this.sort;
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ─── Selection ───────────────────────────────────────────────────────────────

  isAllSelected(): boolean {
    const numSelected = this.selection.selected.length;
    const numRows = this.dataSourcePartner.filteredData.filter(row => this.isSelectable(row)).length;
    return numSelected === numRows;
  }

  masterToggle(): void {
    if (this.isAllSelected()) {
      this.selection.clear();
    } else {
      this.dataSourcePartner.filteredData.forEach(row => {
        if (this.isSelectable(row)) this.selection.select(row);
      });
    }
  }

  isSelectable(element: PartnerPortalModel): boolean {
    const statusId = element.portalStatus?.ID;
    const p = this.permission;
    return !(
      (p.isApprove && statusId !== this.partnerStatusSubmitID) ||
      (p.isComplete && statusId !== this.partnerStatusApproveID)
    );
  }

  // ─── Filter init ─────────────────────────────────────────────────────────────

  initFilter(): void {
    const fromDate = new Date();
    fromDate.setDate(fromDate.getDate() - 30);
    this.filter.fromDate = this.datePip.formatdate(fromDate, "yyyy-MM-dd");

    const toDate = new Date();
    toDate.setDate(toDate.getDate() + 1);
    this.filter.toDate = this.datePip.formatdate(toDate, "yyyy-MM-dd");

    this.filterForm.get("fromDate").setValue(fromDate);
    this.filterForm.get("toDate").setValue(toDate.toISOString());

    if (this.permission.isDraft || this.permission.isSubmit) {
      this.filter.portalStatusID = this.partnerStatusDraftID;

    } else if (this.permission.isApprove) {
      this.filter.portalStatusID = this.partnerStatusSubmitID;

    } else if (this.permission.isComplete) {
      this.filter.portalStatusID = this.partnerStatusApproveID;

    } else if (this.permission.isViewAll) {
      this.filter.portalStatusID = Criterial.allValue;
    }

    this.filter.userID = this.permission.isViewAll ? Criterial.allValue : Number.parseInt(this.sessionService.getUID());
    this.filter.pageIndex = 0;
    this.filter.pageSize = this.pageSize;
    this.filter.isViewAll = this.permission.isViewAll;

    this.getPartnerPortalListInBooking(this.filter);
  }

  // ─── Pagination ──────────────────────────────────────────────────────────────

  paginatorEvent(event: any): void {
    this.filter.pageIndex = event.pageIndex * event.pageSize;
    this.filter.pageSize = event.pageSize;
    this.selection.clear();

    if (this.isFilter) {
      this.getPartnerPortalByFilter();
    } else {
      this.getPartnerPortalListInBooking(this.filter);
    }
  }

  // ─── Data loading ────────────────────────────────────────────────────────────

  getPartnerPortalListInBooking(filter: CriterialFilter): void {
    this.dataSourcePartner.data = [];
    this.loading = true;
    this.selection.clear();
    this.pageLength = 0;

    this.partnerPortalService.getPartnerPortalListInBooking(filter)
      .pipe(takeUntil(this.destroy$))
      .subscribe(res => {
        this.loading = false;

        if (res.status === StatusCode.success && res.body.length > 0) {
          this.formatPortalPartner(res.body);
          this.pageLength = res.body.length;
        }
      });
  }

  onClick_Search(criterial: string): void {
    this.filter.CKSNFile = criterial ? criterial.toUpperCase().trim() : "";
    this.isSearching = true;
    this.dataSourcePartner.data = [];
    this.pageLength = 0;
    this.selection.clear();

    this.partnerPortalService.getPortalRequestByFile(this.filter)
      .pipe(takeUntil(this.destroy$))
      .subscribe(res => {
        this.isSearching = false;
        this.pageLength = res.body.length;
        if (res.status === StatusCode.success && res.body.length > 0) {
          this.formatPortalPartner(res.body);
        }
      });
  }

  // ─── Format data ─────────────────────────────────────────────────────────────

  formatPortalPartner(partnerPortal: PartnerPortalModel[]): void {
    partnerPortal.forEach(el => {
      if (el.user) {
        el["userName"] = this.formatUserName(el.user);
      }
      if (el.booking && el.booking.operation) {
        el["operationName"] = this.formatUserName(el.booking.operation);
      }
      if (el.approveBy && el.approveID) {
        el["approveUser"] = this.formatUserName(el.approveBy);
      }
    });

    this.dataSourcePartner.data = partnerPortal;
  }

  private formatUserName(user: UserModel): string {
    if (!user || !user.firstName || !user.lastName) return '';

    const last = user.lastName.toUpperCase();
    const first = user.firstName[0].toUpperCase() + user.firstName.substring(1).toLowerCase();
    return `${first} ${last}`;
  }

  // ─── Statuses ────────────────────────────────────────────────────────────────

  getPartnerPortalStatus(): void {
    this.partnerPortalService.getPartnerPortalStatus(Criterial.portal_status)
      .pipe(takeUntil(this.destroy$))
      .subscribe(res => {
        if (res.status !== StatusCode.success || res.body.length === 0) return;

        const statuses: PreData[] = res.body;
        const allEntry = new PreData();
        allEntry.ID = Criterial.allValue;
        allEntry.value = Criterial.all;

        this.portalStatuses = [allEntry, ...statuses];
        this.filterForm.get("portalStatusID").setValue(this.portalStatuses[0].ID);

        // Build permission-filtered list for status-update-bar
        statuses.forEach(status => {
          const { isDraft, isSubmit, isApprove, isComplete } = this.permission;
          const id = status.ID;

          if (isDraft && id === this.partnerStatusDraftID) { this.selectStatusID = id; this.portalStatusesList.push(status); }
          else if (isSubmit && id === this.partnerStatusSubmitID) { this.selectStatusID = id; this.portalStatusesList.push(status); }
          else if (isApprove && id === this.partnerStatusApproveID) { this.selectStatusID = id; this.portalStatusesList.push(status); }
          else if (isComplete && id === this.partnerStatusCompleteID) { this.selectStatusID = id; this.portalStatusesList.push(status); }
        });
      });
  }

  getPartnerByStatus(portalStatusID: number): void {
    this.filterForm.get("portalStatusID").setValue(portalStatusID);
    this.getPartnerPortalByFilter();
  }

  // ─── Filter ──────────────────────────────────────────────────────────────────

  getPartnerPortalByFilter(): void {
    this.filter.fromDate = this.datePip.formatdate(this.filterForm.value.fromDate, "yyyy-MM-dd");
    this.filter.toDate = this.datePip.formatdate(this.filterForm.value.toDate, "yyyy-MM-dd");
    this.filter.userID = this.filterForm.value.user?.ID;
    this.filter.portalStatusID = this.filterForm.value.portalStatusID;
    this.isFilter = true;
    this.loading = true;
    this.selection.clear();
    this.dataSourcePartner.data = [];
    this.pageLength = 0;

    this.partnerPortalService.getPartnerPortalListInBooking(this.filter)
      .pipe(takeUntil(this.destroy$))
      .subscribe(res => {
        this.loading = false;

        if (res.status === StatusCode.success && res.body.length > 0) {
          this.formatPortalPartner(res.body);
          this.pageLength = res.body.length;
        }
      });
  }

  refreshData(value: any): void {
    this.dataSourcePartner.data = [];
    this.dataSourcePartner.filter = value;
    this.selection.clear();
    this.search$.next(''); // reset distinctUntilChanged so the same search term can fire again
    this.initFilter();
  }

  // ─── Search ──────────────────────────────────────────────────────────────────

  initializeGlobalSearch(): void {
    this.search$
      .pipe(debounceTime(400), distinctUntilChanged(), takeUntil(this.destroy$))
      .subscribe(value => {
        if (value) this.onClick_Search(value);
      });
  }

  applyFilter(event: any): void {
    const filterValue = (event.target as HTMLInputElement).value.trim();
    this.dataSourcePartner.filter = filterValue.toLowerCase();

    if (filterValue === '') {
      this.search$.next(''); // reset distinctUntilChanged so the same term can fire again
      this.initFilter();
      return;
    }

    this.search$.next(filterValue);
  }

  // ─── Update status ───────────────────────────────────────────────────────────

  onClick_updateStatus(): void {
    const portalStatus = this.portalStatusesList.find(s => s.ID === this.selectStatusID);

    swal({
      title: `Are you sure to ${portalStatus?.value}?`,
      text: "You won't be able to revert this!",
      type: 'warning',
      showCancelButton: true,
      confirmButtonClass: 'btn btn-info',
      cancelButtonClass: 'btn btn-default ml-3',
      confirmButtonText: 'Yes',
      buttonsStyling: false
    }).then(result => {
      if (!result.value) return;

      const newDate = new Date();

      const updatePromises = this.selection.selected.map(partner => {
        partner.portalStatusID = this.selectStatusID;
        partner.portalStatus = portalStatus;
        partner.modify_date = newDate;
        partner.modify_by = this.formatUserName(this.user);

        if (partner.portalStatusID === this.partnerStatusSubmitID) {
          partner.submit_date = newDate;
        }
        if (partner.portalStatusID === this.partnerStatusApproveID) {
          partner.approveID = this.user.ID;
          partner.approveBy = this.user;
          partner.approve_date = newDate;
        }
        if (partner.portalStatusID === this.partnerStatusCompleteID) {
          partner.complete_date = newDate;
        }

        return new Promise<void>(resolve => {
          this.partnerPortalService.updatePartnerPortalStatus(partner).subscribe(res => {
            if (res.status === StatusCode.success) {
              this.dataSourcePartner.data = this.dataSourcePartner.data.filter(p => p.ID !== partner.ID);
              this.tblPartnerPortal.renderRows();
            } else {
              this.matSnackbar.open(res.body[0]?.toString() ?? 'Update failed', 'Close', { duration: 3000 });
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

  // ─── Navigation / Print ──────────────────────────────────────────────────────

  onClick_ViewDetail(id: number): void {
    this.router.navigate(["/partner-form", id]);
  }

  onClick_print(partnerPortal: PartnerPortalModel): void {
    this.partnerPrintPageService.onPrintPartnerRequest(partnerPortal);
  }

  // ─── User list ───────────────────────────────────────────────────────────────

  getPartnerUserList(): void {
    const filter = { userID: this.filter.userID, isViewAll: this.filter.isViewAll };

    this.partnerPortalService.getPartnerUserList(filter)
      .pipe(takeUntil(this.destroy$))
      .subscribe(res => {
        if (res.status !== StatusCode.success || res.body.length === 0) return;

        this.partnerList = res.body;
        if (this.permission.isViewAll) {
          const pre = new UserModel();
          pre.ID = Criterial.allValue;
          pre.firstName = Criterial.all;
          pre.lastName = "";
          this.partnerList.unshift(pre);
        } else {
          this.partnerList.push(this.user);
        }

        this.filteredPartner = this.filterForm.get("user").valueChanges.pipe(
          startWith(""),
          map(value => typeof value === "string" ? value : value ? value.name : ""),
          map(name => name ? this.onFilteredPartner(name) : this.partnerList.slice())
        );

        this.filterForm.get("user").setValue(this.partnerList[0]);
      });
  }

  onFilteredPartner(val: string): UserModel[] {
    return this.partnerList.filter(us =>
      (us.firstName + "" + us.lastName).toLowerCase().includes(val.toLowerCase())
    );
  }

  displayPartnerUser(us: UserModel): string {
    if (!us || us.firstName === Criterial.all) return Criterial.all;
    return us ? `${us.firstName} ${us.lastName}` : '';
  }

  // ─── Keyboard ────────────────────────────────────────────────────────────────

  @HostListener("document:keydown", ["$event"])
  handleKeyboardEvent(event: KeyboardEvent): void {
    if (event.ctrlKey && (event.key === "p" || event.key === "P")) {
      event.preventDefault();
    }
  }

  // import approve expense
  openModal(): void {
    this.dialog.open(ImportPartnerModalComponent, {
      width: '600px',
      data: {
        title: "Import Approve Partner Expense",
        message: "Are you sure to save this?"
      }
    });
  }

}
