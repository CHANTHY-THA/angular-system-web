import { SelectionModel } from '@angular/cdk/collections';
import { Component, OnInit, ViewChild, AfterViewInit } from '@angular/core';
import { FormControl, FormGroup } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatSort } from '@angular/material/sort';
import { MatTable, MatTableDataSource } from '@angular/material/table';
import { Router } from '@angular/router';
import { Observable, Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged, map, startWith } from 'rxjs/operators';
import { BaseComponent } from 'src/app/cksn/baseComponent';
import { ContainerCostModel } from 'src/app/model/container_cost.model';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { PreData } from 'src/app/model/pre.data';
import { UserModel } from 'src/app/model/user.model';
import { CostService } from 'src/app/services/container/container_cost.service';
import { Criterial } from 'src/app/services/predata/criterial';
import { PredataService } from 'src/app/services/predata/predata.service';
import { UserService } from 'src/app/services/user/user.service';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import { StatusCode } from 'src/app/utilities/StatusCode';
import swal from 'sweetalert2';

@Component({
  selector: 'app-fleet-cost-summary',
  templateUrl: './fleet-cost-summary.component.html',
  styleUrls: ['./fleet-cost-summary.component.scss']
})
export class FleetCostSummaryComponent extends BaseComponent implements OnInit, AfterViewInit {
  displayedColumns: string[] = ['checkbox', 'CKSNFile', 'ContainerNo', 'PlateNo', 'Amount', 'userName', 'paidBy', 'paidDate', 'modifyDate', 'remark', 'status', 'action'];
  dataSourceContainerCost: MatTableDataSource<ContainerCostModel> = new MatTableDataSource();
  @ViewChild(MatSort, { static: true }) sort: MatSort;
  @ViewChild('tblCost', { static: false }) tblCost: MatTable<any>

  pageLength = 0;
  pageSize = 30;
  pageSizeOptions = [30, 50, 100];
  loading = false;
  criterial: string = '';
  isFocused: boolean = false;
  menuOpen: boolean = false;
  isFilter: boolean = false;
  isSearching = false;
  filter = new CriterialFilter();
  selection = new SelectionModel<ContainerCostModel>(true, []);
  search$ = new Subject<string>();
  costStatusList: PreData[] = [];
  costStatusListFiltered: PreData[] = [];
  selectStatusID: number;
  fleetCostStatus: string = '';
  filteredUserFilter: Observable<UserModel[]>
  userListFilter: UserModel[];

  costPendingStatus = Criterial.costPendingStatus;
  costPaidStatus = Criterial.costPaidStatus;

  filterForm = new FormGroup({
    fromDate: new FormControl(),
    toDate: new FormControl(),
    statusID: new FormControl(),
    userFilter: new FormControl()
  });

  constructor(
    public router: Router,
    private readonly datePip: DateFormatPipe,
    private readonly costService: CostService,
    private readonly predataService: PredataService,
    private readonly matSnackbar: MatSnackBar,
    private readonly userService: UserService,
  ) {
    super(router);
  }

  async ngOnInit(): Promise<void> {
    this.user = this.session.getLoginSession() as UserModel;
    this.permission = this.user.group.groupPermission.find((res) => res.pageID == Criterial.fleetCostPageID);

    if (this.permission && this.permission?.isView) {
      await this.onLoadPreData();
      this.initFilter();
      this.getListUserFilter();
      this.initializeGlobalSearch();

    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  //select checkbox
  isAllSelected() {
    const numSelected = this.selection.selected.length;
    const numRows = this.dataSourceContainerCost.filteredData.filter(row => this.isSelectable(row)).length;
    return numSelected === numRows;
  }

  toggleAllRows() {
    this.isAllSelected() ? this.selection.clear() : this.dataSourceContainerCost.filteredData.forEach(row => {
      if (this.isSelectable(row)) {
        this.selection.select(row);
      }
    });
  }

  // check status is disabled
  isSelectable(element: ContainerCostModel): boolean {
    let status = true;

    if ((!this.permission.isViewAll && element.status?.value != this.costPendingStatus) ||
      (!this.permission.isViewAll && element.userID != this.user.ID && element.status?.value != this.costPendingStatus) ||
      !this.permission.isViewAll && element.userID != this.user.ID) {
      status = false;
    }

    return status;
  }

  ngAfterViewInit() {
    this.dataSourceContainerCost.sort = this.sort;
  }

  initFilter() {
    let fromDate = new Date();
    fromDate.setDate(fromDate.getDate() - 30);
    this.filter.fromDate = this.datePip.formatdate(fromDate, "yyyy-MM-dd");
    let toDate = new Date();
    toDate.setDate(toDate.getDate());
    this.filter.toDate = this.datePip.formatdate(toDate, "yyyy-MM-dd");
    this.filter.isViewAll = this.permission.isViewAll;
    this.filter.userID = this.user.ID;
    this.filter.groupID = this.user.groupID;
    this.filter.pageIndex = 0;
    this.filter.pageSize = this.pageSize;
    this.filterForm.get("fromDate").setValue(fromDate);
    this.filterForm.get("toDate").setValue(toDate.toISOString());

    this.getListContainerCost(this.filter);
    this.setUpPagination(this.filter);
  }

  setUpPagination(filter: CriterialFilter) {
    this.costService.getCountContainerCost(filter).subscribe((res) => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.pageLength = res.body[0];
      }
    });
  }

  setUpPageFilter(filter: CriterialFilter) {
    this.costService.getCountContainerCostFilter(filter).subscribe((res) => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.pageLength = res.body[0];
      }
    });
  }

  getListContainerCost(filter: CriterialFilter) {
    this.selection.clear();
    this.loading = true;

    this.costService.getListContainerCost(filter).subscribe((res) => {
      this.dataSourceContainerCost.data = [];
      this.loading = false;
      if (res.status == StatusCode.success && res.body.length > 0) {
        let costRequest = res.body as ContainerCostModel[];
        costRequest.forEach(element => {
          if (element.user) {
            element["userName"] = element.user.lastName + ' ' + element.user.firstName;
          }

          if (element.paidBy) {
            element["paidByUser"] = element.paidBy.lastName + ' ' + element.paidBy.firstName;
          }
        });
        this.dataSourceContainerCost.data = res.body;
      }
    });
  }

  paginatorEvent(event: any) {
    let pageIndex = event.pageIndex * event.pageSize;
    this.filter.pageIndex = pageIndex;
    this.filter.pageSize = event.pageSize;

    if (this.isFilter) {
      this.getContainerCostByFilter(this.filter);

    } else {
      this.getListContainerCost(this.filter);
    }
  }

  initializeGlobalSearch() {
    this.search$
      .pipe(
        debounceTime(400),
        distinctUntilChanged()
      )
      .subscribe(value => {
        this.onClick_Search(value);
      });
  }

  applyFilter(event: any) {
    this.selection.clear();
    const filterValue = (event.target as HTMLInputElement).value.trim();
    this.dataSourceContainerCost.filter = filterValue.toLowerCase();

    if (filterValue === '') {
      this.initFilter();
      return;
    }

    // global search
    this.search$.next(filterValue);
  }

  refreshData() {
    this.criterial = '';
    this.selection.clear();
    this.dataSourceContainerCost.filter = this.criterial;
    this.initFilter();
  }

  onClick_Search(criterial: string) {
    this.filter.criterial = criterial.trim();
    this.pageLength = 0;
    this.dataSourceContainerCost.data = [];
    this.selection.clear();
    this.isSearching = true;
    this.loading = true;

    this.costService.getContainerCostBySearch(this.filter).subscribe(res => {
      this.isSearching = false;
      this.loading = false;

      if (res.status == StatusCode.success && res.body.length > 0) {
        let costRequest = res.body as ContainerCostModel[];
        costRequest.forEach(element => {
          if (element.user) {
            element["userName"] = element.user.lastName + ' ' + element.user.firstName;
          }

          if (element.paidBy) {
            element["paidByUser"] = element.paidBy.lastName + ' ' + element.paidBy.firstName;
          }
        });

        this.dataSourceContainerCost.data = res.body;
      }
    });
  }

  onLoadPreData() {
    return new Promise(async resolve => {
      this.predataService.getPreDefinedsByCriterial(Criterial.cost_status).subscribe((res) => {
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.costStatusListFiltered = res.body;
          let pre = new PreData()
          pre.ID = Criterial.allValue
          pre.value = Criterial.all
          this.costStatusListFiltered.unshift(pre);
          this.filterForm.get("statusID").setValue(Criterial.allValue);
        }
      });

      this.predataService.getPreDefinedsByCriterial(Criterial.cost_status).subscribe(res => {
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.costStatusList = res.body;
          let costStatus = this.costStatusList.find(status => status.value.toLowerCase().includes(Criterial.costPendingStatus.toLowerCase()));
          this.filter.statusID = costStatus.ID;

          let fleetCostStatus = this.costStatusList.find(status => status.value.toLowerCase().includes(Criterial.costPaidStatus.toLowerCase()));
          this.selectStatusID = fleetCostStatus.ID;
        }
        resolve(true);
      })
    })
  }

  onClick_edit(id: number) {
    this.router.navigate(['/fleet-cost-form', id]);
  }

  onClick_updateStatus() {
    let fleetCostStatus = this.costStatusList.find(el => el.ID == this.selectStatusID);
    let title = "Are you sure to " + fleetCostStatus.value + "?";
    let text = "You won't be able to revert this " + this.selection.selected.length + " fleet cost!";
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
        let modifyBy = this.user.lastName.toUpperCase() + " " + this.user.firstName[0].toUpperCase() + this.user.firstName.substring(1).toLowerCase();

        const updatePromises = this.selection.selected.map((fleetCost) => {
          fleetCost.statusID = this.selectStatusID;
          fleetCost.status = fleetCostStatus;
          fleetCost.modifyBy = modifyBy;
          fleetCost.modifyDate = newDate;

          if (fleetCost.status?.value.toLowerCase() == Criterial.costPaidStatus.toLowerCase()) {
            fleetCost.paidByID = this.user.ID;
            fleetCost.paidDate = newDate;
          }

          // console.log(fleetCost);

          return new Promise<void>((resolve) => {
            try {
              this.costService.onUpdateContainerCostStatus(fleetCost).subscribe(res => {
                if (res.status == StatusCode.success) {
                  resolve();

                } else {
                  console.log(res.body);
                  this.matSnackbar.open(res.body[0].toString(), "Close");
                }
              });

            } catch (error) {
              console.error("Error updating fleet cost:", error);
              resolve();
            }
          });
        });

        Promise.all(updatePromises).then(async () => {
          this.matSnackbar.open("Success", "Close", {
            duration: 4000,
          });

          this.selection.clear();
          this.initFilter();
        })
      }
    }).catch(swal.noop)
  }

  onClick_remove(element: ContainerCostModel) {
    swal({
      title: "Are you sure to delete?",
      text: "You won't be able to revert this!",
      type: 'warning',
      showCancelButton: true,
      confirmButtonClass: 'btn btn-info',
      cancelButtonClass: 'btn btn-default',
      confirmButtonText: 'Yes',
      buttonsStyling: false
    }).then((result) => {
      if (result.value) {
        this.costService.removeContainerCostByID(element.ID).subscribe(res => {
          if (res.status == StatusCode.success) {
            this.dataSourceContainerCost.data.splice(this.dataSourceContainerCost.data.indexOf(element), 1);
            this.dataSourceContainerCost.sort = this.sort;
            this.tblCost.renderRows();
            this.matSnackbar.open(res.status, res.status, {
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

  getContainerCostByStatus(statusID: number) {
    let fromDate = this.filterForm.value.fromDate;
    let toDate = this.filterForm.value.toDate;
    this.filter.fromDate = this.datePip.formatdate(fromDate, "yyyy-MM-dd");
    this.filter.toDate = this.datePip.formatdate(toDate, "yyyy-MM-dd");
    this.filter.statusID = statusID;
    this.filter.userID = this.filterForm.value.userFilter?.ID;

    this.getContainerCostByFilter(this.filter);
    this.setUpPageFilter(this.filter);
  }

  getListUserFilter() {
    this.userService.getListUserContainerCost(this.filter).subscribe(res => {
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

        this.filteredUserFilter = this.filterForm.get("userFilter").valueChanges.pipe(
          startWith(''),
          map(value => typeof value === 'string' ? value : value ? value.name : ''),
          map(name => name ? this.onFilteredUserFilter(name) : this.userListFilter.slice())
        )

        this.filterForm.get("userFilter").setValue(this.userListFilter[0]);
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

  displayFNUser(us: UserModel) { return us ? us.lastName + " " + us.firstName : undefined; }

  onFilter() {
    if (this.filter) {
      let fromDate = this.filterForm.value.fromDate;
      let toDate = this.filterForm.value.toDate;
      this.filter.fromDate = this.datePip.formatdate(fromDate, "yyyy-MM-dd");
      this.filter.toDate = this.datePip.formatdate(toDate, "yyyy-MM-dd");
      this.filter.statusID = this.filterForm.value.statusID;
      this.filter.userID = this.filterForm.value.userFilter.ID;

      this.getContainerCostByFilter(this.filter);
      this.setUpPageFilter(this.filter);
    }
  }

  getContainerCostByFilter(filter: CriterialFilter) {
    this.isFilter = true;
    this.selection.clear();
    this.dataSourceContainerCost.data = [];
    this.costService.getContainerCostByFilter(filter).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        let costRequest = res.body as ContainerCostModel[];
        costRequest.forEach(element => {
          if (element.user) {
            element["userName"] = element.user.lastName + ' ' + element.user.firstName;
          }

          if (element.paidBy) {
            element["paidByUser"] = element.paidBy.lastName + ' ' + element.paidBy.firstName;
          }
        });

        this.dataSourceContainerCost.data = res.body;
      }
    });
  }

}
