import { SelectionModel } from '@angular/cdk/collections';
import { Component, OnInit, ViewChild, AfterViewInit } from '@angular/core';
import { FormControl, FormGroup } from '@angular/forms';
import { MatPaginator } from '@angular/material/paginator';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatSort } from '@angular/material/sort';
import { MatTable, MatTableDataSource } from '@angular/material/table';
import { Router } from '@angular/router';
import { Observable, Subject } from 'rxjs';
import { DutyTaxModel } from 'src/app/model/duty_tax.model';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { Permission } from 'src/app/model/permission.model';
import { PreData } from 'src/app/model/pre.data';
import { UserModel } from 'src/app/model/user.model';
import { DutyTaxService } from 'src/app/services/duty_tax/duty_tax.service';
import { Criterial } from 'src/app/services/predata/criterial';
import { PredataService } from 'src/app/services/predata/predata.service';
import { UserService } from 'src/app/services/user/user.service';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import { SessionManagement } from 'src/app/utilities/session_management';
import { StatusCode } from 'src/app/utilities/StatusCode';
import swal from 'sweetalert2';
import { debounceTime, distinctUntilChanged, map, startWith } from 'rxjs/operators';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';

@Component({
  selector: 'app-duty-tax-summary',
  templateUrl: './duty-tax-summary.component.html',
  styleUrls: ['./duty-tax-summary.component.scss']
})
export class DutyTaxSummaryComponent implements OnInit, AfterViewInit {
  displayedColumns: string[] = ['checkbox', 'CKSNFile', 'customer', 'consignee', 'user', 'rate', 'amountKH', 'amount', 'submit_date', 'remark', 'approve_by', 'approve_date', 'modify_date', 'status', 'action'];
  public dataSourceDutyTax: MatTableDataSource<DutyTaxModel> = new MatTableDataSource();
  @ViewChild('tblDutyTax', { static: false }) tblDutyTax: MatTable<any>
  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;
  selection = new SelectionModel<DutyTaxModel>(true, []);
  dutyTaxStatusList: PreData[] = [];
  dutyTaxStatusListUpdate: PreData[] = [];
  pageLength = 0;
  pageSize = 30;
  pageSizeOptions: number[] = [30, 50, 100];
  userID: number;
  session: SessionManagement = new SessionManagement();
  permission: Permission;
  user: UserModel;
  filter: CriterialFilter
  criterial = "";
  selectedStatusID: number;
  isFilter: boolean = false;
  filteredUserFilter: Observable<UserModel[]>
  userListFilter: UserModel[];
  isFocused: boolean = false;
  loading = false;
  isSearching = false;
  search$ = new Subject<string>();

  dutyTaxStatusDraftID: number = Criterial.dutyTax_status_draft;
  dutyTaxStatusRejectID: number = Criterial.dutyTax_status_reject;
  dutyTaxStatusSubmitID: number = Criterial.dutyTax_status_submit;
  dutyTaxStatusApproveID: number = Criterial.dutyTax_status_approve;

  filterForm = new FormGroup({
    fromDate: new FormControl(),
    toDate: new FormControl(),
    statusID: new FormControl(),
    user: new FormControl()
  });

  constructor(
    private readonly router: Router,
    private readonly dutyTaxService: DutyTaxService,
    private readonly datePip: DateFormatPipe,
    private readonly matSnackbar: MatSnackBar,
    private readonly predataService: PredataService,
    private readonly userService: UserService
  ) { }

  ngOnInit(): void {
    this.user = this.session.getLoginSession() as UserModel;
    this.userID = this.user.ID;
    this.permission = this.user.group.groupPermission.find(res => res.pageID == Criterial.dutyTaxSummary);
    if (this.permission && this.permission.isView) {
      this.initFilter();
      this.loadPreData();
      this.getListUserDutyTax();
      this.initializeGlobalSearch();

    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  initFilter() {
    this.filter = new CriterialFilter();
    let fromDate = new Date();
    fromDate.setDate(fromDate.getDate() - 30) // start from the last 1 months
    this.filter.fromDate = this.datePip.formatdate(fromDate, "yyyy-MM-dd");

    let toDate = new Date()
    toDate.setDate(toDate.getDate())
    this.filter.toDate = this.datePip.formatdate(toDate, "yyyy-MM-dd");

    this.filterForm.get("fromDate").setValue(fromDate)
    this.filterForm.get("toDate").setValue(toDate.toISOString())

    if (this.permission.isDraft || this.permission.isSubmit) {
      this.filter.statusID = this.dutyTaxStatusDraftID;  // user permission view
      this.selectedStatusID = this.dutyTaxStatusSubmitID;

    } else if (this.permission.isApprove) { // Management or Accounting
      this.filter.statusID = this.dutyTaxStatusSubmitID;
      this.selectedStatusID = this.dutyTaxStatusApproveID;
    }

    this.filter.userID = Number.parseInt(this.session.getUID());
    this.filter.groupID = this.user.group.ID;
    this.filter.pageIndex = 0;
    this.filter.pageSize = this.pageSize;
    this.filter.departmentID = this.user.group.departmentID;
    this.filter.isDepartment = this.permission.isDepartment;
    this.filter.isViewAll = this.permission.isViewAll;
    this.getDutyTaxRequestList(this.filter);
    this.setUpPage(this.filter);
  }

  ngAfterViewInit(): void {
    this.dataSourceDutyTax.sort = this.sort;
  }

  // get duty tax list
  getDutyTaxRequestList(filter: CriterialFilter) {
    this.loading = true;
    this.dataSourceDutyTax.data = [];
    this.dutyTaxService.getDutyTaxRequestList(filter).subscribe(res => {
      this.loading = false;
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.formatterData(res.body);
      }
    })
  }

  formatterData(data: DutyTaxModel[]) {
    data.forEach(el => {
      let dutyTax = el as DutyTaxModel;
      if (dutyTax.user) {
        dutyTax.user.lastName = dutyTax.user.lastName.toUpperCase();
        dutyTax.user.firstName = dutyTax.user.firstName[0].toUpperCase() + dutyTax.user.firstName.substring(1).toLowerCase();
      }

      if (dutyTax.approveBy) {
        dutyTax.approveBy.lastName = dutyTax.approveBy.lastName.toUpperCase();
        dutyTax.approveBy.firstName = dutyTax.approveBy.firstName[0].toUpperCase() + dutyTax.approveBy.firstName.substring(1).toLowerCase();
      }
    })

    this.dataSourceDutyTax.data = data;
  }

  // set up pagination
  setUpPage(filter: CriterialFilter) {
    if (this.isFilter) {
      this.dutyTaxService.getCountDutyTaxRequestByFilter(filter).subscribe(res => {
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.pageLength = res.body[0];
        }
      })
    } else {
      this.dutyTaxService.getCountDutyTaxRequest(filter).subscribe(res => {
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.pageLength = res.body[0];
        }
      })
    }
  }

  paginatorEvent(event: any) {
    let pageIndex = ((event.pageIndex) * event.pageSize);
    this.filter.pageIndex = pageIndex;
    this.filter.pageSize = event.pageSize;

    if (this.isFilter) {
      this.getDutyTaxRequestByFilter(this.filter);

    } else {
      this.getDutyTaxRequestList(this.filter);
    }
  }

  initializeGlobalSearch() {
    this.search$
      .pipe(
        debounceTime(400),
        distinctUntilChanged()
      )
      .subscribe(value => {
        this.onClickSearch(value);
      });
  }

  applyFilter(event: any) {
    this.selection.clear();
    const filterValue = (event.target as HTMLInputElement).value.trim();
    this.dataSourceDutyTax.filter = filterValue.toLowerCase();

    if (filterValue === '') {
      this.initFilter();
      return;
    }

    // global search
    this.search$.next(filterValue);
  }

  refreshData(value: string) {
    this.dataSourceDutyTax.filter = value;
    this.initFilter();
    this.selection.clear();
  }

  // search duty tax by file
  onClickSearch(criterial: string) {
    this.filter.CKSNFile = criterial?.toUpperCase().trim();
    this.dataSourceDutyTax.data = [];
    this.isSearching = true;

    this.dutyTaxService.getDutyTaxRequestByFile(this.filter).subscribe(res => {
      this.isSearching = false;
      this.pageLength = res.body.length;
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.formatterData(res.body);
      }
    })
  }

  //select checkbox
  isAllSelected() {
    const numSelected = this.selection.selected.length;
    const numRows = this.dataSourceDutyTax.filteredData.filter(row => this.isSelectable(row)).length;
    return numSelected === numRows;
  }

  /** Selects all rows if they are not all selected; otherwise clear selection. */
  masterToggle() {
    this.isAllSelected() ? this.selection.clear() : this.dataSourceDutyTax.filteredData.forEach(row => {
      if (this.isSelectable(row)) { // Check if the row is selectable
        this.selection.select(row);
      }
    });
  }

  // check permission status is disabled
  isSelectable(element: DutyTaxModel): boolean {
    let status = true;
    if ((this.permission.isSubmit && element.dutyTaxStatusID != this.dutyTaxStatusDraftID) ||
      (this.permission.isSubmit && element.dutyTaxStatusID == this.dutyTaxStatusDraftID &&
        element.userID != this.user.ID) ||
      (this.permission.isViewAll && this.permission.isApprove &&
        element.dutyTaxStatusID != this.dutyTaxStatusSubmitID) ||
      (this.permission.isViewAll && this.permission.isComplete &&
        element.dutyTaxStatusID != this.dutyTaxStatusApproveID)) {
      status = false;
    }

    return status;
  }

  // create new duty tax
  onClickNew() {
    this.router.navigate(['/duty-tax-form/new']);
  }

  // click edit
  onClickEdit(id: number) {
    this.router.navigate(['/duty-tax-form', id]);
  }

  // remove duty tax request by id
  onClickRemove(element: DutyTaxModel) {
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
        this.dutyTaxService.removeDutyTaxByID(element.ID).subscribe(res => {
          if (res.status == StatusCode.success) {
            this.dataSourceDutyTax.data.splice(this.dataSourceDutyTax.data.indexOf(element), 1);
            this.dataSourceDutyTax.sort = this.sort;
            this.tblDutyTax.renderRows();
            this.matSnackbar.open(res.status, "success", { duration: 3000 });
          }
          else {
            this.matSnackbar.open(res.body[0].toString(), res.status, {
              duration: 3000,
            });
          }
        })
      }
    })
  }

  // get pre data
  loadPreData() {
    this.predataService.getPreDefinedsByCriterial(Criterial.dutyTax_status).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.dutyTaxStatusList = res.body;
        let pre = new PreData();
        pre.ID = Criterial.allValue;
        pre.value = Criterial.all;
        this.dutyTaxStatusList.unshift(pre);
        this.filterForm.get("statusID").setValue(Criterial.allValue);

        res.body.forEach(status => {
          if (this.permission.isDraft && this.dutyTaxStatusDraftID == status.ID) {
            this.dutyTaxStatusListUpdate.push(status);
          } else if ((this.permission.isSubmit) && this.dutyTaxStatusSubmitID == status.ID) {
            this.dutyTaxStatusListUpdate.push(status);
          } else if (this.permission.isApprove && this.dutyTaxStatusApproveID == status.ID) {
            this.dutyTaxStatusListUpdate.push(status);
          }
        })
      }
    })
  }

  // get duty tax by status
  getDutyTaxRequestByStatus(id: number) {
    this.filter.statusID = id;
    this.getDutyTaxRequestByFilter(this.filter);
  }

  onFilter() {
    this.filter.fromDate = this.datePip.formatdate(this.filterForm.value.fromDate, "yyyy-MM-dd");
    this.filter.toDate = this.datePip.formatdate(this.filterForm.value.toDate, "yyyy-MM-dd");
    this.filter.statusID = this.filterForm.value.statusID;
    this.filter.userID = this.filterForm.value.user.ID;
    this.getDutyTaxRequestByFilter(this.filter);
  }

  // get duty tax by filter
  getDutyTaxRequestByFilter(filter: CriterialFilter) {
    this.isFilter = true;
    this.setUpPage(filter);
    this.dutyTaxService.getDutyTaxRequestByFilter(filter).subscribe(res => {
      this.dataSourceDutyTax.data = [];
      this.pageLength = res.body.length;
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.formatterData(res.body);
      }
    });
  }

  // get list user filter
  getListUserDutyTax() {
    this.userService.getListUserDutyTax(this.filter).subscribe(res => {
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

        this.filteredUserFilter = this.filterForm.get("user").valueChanges.pipe(
          startWith(''),
          map(value => typeof value === 'string' ? value : value ? value.name : ''),
          map(name => name ? this.onFilteredUserFilter(name) : this.userListFilter.slice())
        )
        this.filterForm.get("user").setValue(this.userListFilter[0]);

        // convert name to standard display name
        this.userListFilter.forEach(us => {
          us.firstName = us.firstName.toLowerCase();
          us.firstName = us.firstName[0].toUpperCase() + us.firstName.slice(1);
          us.lastName = us.lastName.toUpperCase();
        })
      }
    });
  }

  onFilteredUserFilter(val: string): UserModel[] { return this.userListFilter.filter(us => (us.firstName.toLowerCase() + "" + us.lastName.toLowerCase()).includes(val.toLowerCase())) }
  displayUser(us: UserModel) { return us ? us.lastName + " " + us.firstName : undefined; }

  // update duty tax by status
  async onClick_updateStatus() {
    let dutyTaxStatusElement = this.dutyTaxStatusList.find(el => el.ID == this.selectedStatusID);
    let dutyTaxStatus = await this.onLoadingStatus(dutyTaxStatusElement);
    let title = "Are you sure to " + dutyTaxStatus + " ?";
    let text = "You won't be able to revert this " + this.selection.selected.length + " duty tax!";
    swal({
      title: title,
      text: text,
      type: 'warning',
      showCancelButton: true,
      confirmButtonClass: 'btn btn-info',
      cancelButtonClass: 'btn btn-default',
      confirmButtonText: 'Yes',
      buttonsStyling: false
    }).then((result) => {
      if (result.value) {
        let newDate = this.datePip.formatdate(new Date(), 'yyyy-MM-dd hh:mm aa');
        let count = 0;
        this.selection.selected.forEach(async (element, index) => {
          element.dutyTaxStatusID = this.selectedStatusID;
          element.dutyTaxStatus = dutyTaxStatusElement;
          element.modify_by = this.user.lastName + " " + this.user.firstName;
          element.modify_date = newDate;

          if (this.selectedStatusID == Criterial.dutyTax_status_approve) {
            element.approveID = this.user.ID;
            element.approve_date = newDate;
          }

          this.dutyTaxService.updateDutyTaxRequest(element).subscribe(res => {
            count += 1;
            if (res.status == StatusCode.success) {
              this.matSnackbar.open(res.status, "Success", {
                duration: 3000,
              });
            } else {
              this.matSnackbar.open(res.body[0].toString(), "Invalid", {
                duration: 3000,
              });
            }

            // refresh data
            if (count == this.selection.selected.length) {
              this.initFilter();
              this.selection.clear();
            }
          })
        })
      }
    })
  }

  // load status for display
  onLoadingStatus(status: PreData): Promise<any> {
    let dutyTaxStatus = status.value.toLocaleLowerCase();
    if (dutyTaxStatus == Criterial.status_draft.toLocaleLowerCase()) {
      dutyTaxStatus = Criterial.status_draft;

    } else if (dutyTaxStatus == Criterial.status_reject.toLocaleLowerCase()) {
      dutyTaxStatus = Criterial.status_reject;

    } else if (dutyTaxStatus == Criterial.status_submitted.toLocaleLowerCase()) {
      dutyTaxStatus = Criterial.status_submit;

    } else if (dutyTaxStatus == Criterial.status_approved.toLocaleLowerCase()) {
      dutyTaxStatus = Criterial.status_approve;
    }

    return Promise.resolve(dutyTaxStatus);
  }

  statusClassMap: Record<number, string> = {
    [this.dutyTaxStatusDraftID]: 'onDraftStatus',
    [this.dutyTaxStatusRejectID]: 'onRejectStatus',
    [this.dutyTaxStatusSubmitID]: 'onSubmitStatus',
    [this.dutyTaxStatusApproveID]: 'onApproveStatus'
  };

}
