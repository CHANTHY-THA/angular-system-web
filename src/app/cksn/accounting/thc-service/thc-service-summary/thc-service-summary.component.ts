import { Component, OnInit, ViewChild } from '@angular/core';
import { MatPaginator } from '@angular/material/paginator';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatSort } from '@angular/material/sort';
import { MatTable, MatTableDataSource } from '@angular/material/table';
import { Router } from '@angular/router';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { Permission } from 'src/app/model/permission.model';
import { UserModel } from 'src/app/model/user.model';
import { Criterial } from 'src/app/services/predata/criterial';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';
import { SessionManagement } from 'src/app/utilities/session_management';
import { ThcSaleServiceModel } from 'src/app/model/thcSaleService.model';
import { ThcSaleService } from 'src/app/services/thcrequest_expense/thcSaleService.service';
import swal from 'sweetalert2';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

@Component({
  selector: 'app-thc-service-summary',
  templateUrl: './thc-service-summary.component.html',
  styleUrls: ['./thc-service-summary.component.scss']
})
export class ThcServiceSummaryComponent implements OnInit {
  displayedColumns: string[] = ['ServiceName', 'Cost', "Description", "Acc_code", "Acc_name", "action"];
  rateList: ThcSaleServiceModel[] = [];
  public dataSourceThcService: MatTableDataSource<ThcSaleServiceModel> = new MatTableDataSource();
  @ViewChild('tblThcService', { static: false }) tblThcService: MatTable<any>;
  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;

  pageLength = 0;
  pageSize = 30;
  pageSizeOptions: number[] = [30, 50, 100];
  criterial = '';
  filter: CriterialFilter;
  inviableLoading = true;
  isFocused: boolean = false;
  session: SessionManagement = new SessionManagement();
  permission: Permission;
  groupID: number;
  search$ = new Subject<string>();

  constructor(
    public router: Router,
    private matSnackbar: MatSnackBar,
    private thcSaleService: ThcSaleService
  ) { }

  ngOnInit(): void {
    let user = this.session.getLoginSession() as UserModel;
    this.groupID = user.group.ID;
    this.permission = user.group.groupPermission.filter(res => res.pageID == Criterial.thcServicePageID)[0];
    if (this.permission?.isView) {
      this.initFilter();
      this.initializeGlobalSearch();

    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  initFilter() {
    this.filter = new CriterialFilter();
    this.filter.pageIndex = 0;
    this.filter.pageSize = this.pageSize;
    
    this.getThcServiceList();
    this.setUpPagination();
  }

  setUpPagination() {
    this.thcSaleService.getCountThcService().subscribe(res => {
      if (res.status == StatusCode.success) {
        this.pageLength = res.body[0];
      }
    })
  }

  paginatorEvent(event) {
    let pageIndex = ((event.pageIndex) * event.pageSize);
    this.filter.pageIndex = pageIndex;
    this.filter.pageSize = event.pageSize;
    this.getThcServiceList();
  }

  getThcServiceList() {
    this.inviableLoading = false;
    this.thcSaleService.getThcServiceList(this.filter).subscribe(res => {
      this.dataSourceThcService.data = [];
      this.inviableLoading = true;
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.dataSourceThcService.data = res.body;
      }
    })
  }

  onClick_Create() {
    this.router.navigate(["./thc-service-form"]);
  }

  onClick_edit(id: number) {
    this.router.navigate(["./thc-service-form", id]);
  }

  ngAfterViewInit() {
    this.dataSourceThcService.sort = this.sort;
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
    const filterValue = (event.target as HTMLInputElement).value.trim();
    this.dataSourceThcService.filter = filterValue.toLowerCase();

    if (filterValue === '') {
      this.initFilter();
      return;
    }

    // global search
    this.search$.next(filterValue);
  }

  refreshData(value: string) {
    this.dataSourceThcService.filter = value;
    this.initFilter();
  }

  onClick_Search(service: string) {
    this.filter.criterial = service.trim();
    this.thcSaleService.getThcServiceByFilter(this.filter).subscribe(res => {
      this.pageLength = res.body.length;
      this.dataSourceThcService.data = [];
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.dataSourceThcService.data = res.body;
      }
    })
  }

  onClick_remove(element: ThcSaleServiceModel) {
    swal({
      title: "Are you sure to delete ?",
      text: "You won't be able to revert this!",
      type: 'warning',
      showCancelButton: true,
      confirmButtonClass: 'btn btn-info',
      cancelButtonClass: 'btn btn-default ml-3',
      confirmButtonText: 'Yes',
      buttonsStyling: false
    }).then((result) => {
      if (result.value) {
        this.thcSaleService.removeThcServiceByID(element.ID).subscribe(res => {
          if (res.status == StatusCode.success) {
            this.dataSourceThcService.data.splice(this.dataSourceThcService.data.indexOf(element), 1);
            this.dataSourceThcService.sort = this.sort;
            this.tblThcService.renderRows();
            this.matSnackbar.open(res.status, res.status, {
              duration: 3000,
            });
          }
          else {
            this.matSnackbar.open(res.body[0].toString(), res.status);
          }
        })
      }
    })
  }
}
