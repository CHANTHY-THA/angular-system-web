import { Component, OnInit, ViewChild } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTable, MatTableDataSource } from '@angular/material/table';
import { Router } from '@angular/router';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { Pre_expenseModel } from 'src/app/model/expenst_list.model';
import { UserModel } from 'src/app/model/user.model';
import { Criterial } from 'src/app/services/predata/criterial';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { Service_Operation } from 'src/app/services/service_operation/operation.service';
import { MatSort } from '@angular/material/sort';
import swal from 'sweetalert2';
import { BaseComponent } from 'src/app/cksn/baseComponent';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

@Component({
  selector: 'app-accounting-service',
  templateUrl: './service-summary.component.html',
  styleUrls: ['./service-summary.component.scss']
})
export class PreExpenseDataComponent extends BaseComponent implements OnInit {
  displayedColumns: string[] = ["#", "SERVICEKHMER", 'SERVICEENGLISH', 'COST', "DESCRIPTION", "ACCCODE", "ACCNAME", "TYPE", "action"];
  preExpenseList: Pre_expenseModel[] = [];
  public dataSourcePreExpense: MatTableDataSource<Pre_expenseModel> = new MatTableDataSource();
  @ViewChild('tblPreExpense', { static: false }) tblPreExpense: MatTable<any>;
  @ViewChild(MatSort) sort: MatSort;

  pageLength = 0;
  pageSize = 30;
  pageSizeOptions: number[] = [30, 50, 100];
  isFocused: boolean = false;
  inviableLoading = false;
  loading = false;
  isSearching = false;
  criterial = '';
  filter: CriterialFilter;
  search$ = new Subject<string>();

  constructor(
    public router: Router,
    private matSnackbar: MatSnackBar,
    private operationService: Service_Operation,
  ) { super(router) }

  ngOnInit(): void {
    this.user = this.session.getLoginSession() as UserModel;
    this.permission = this.user.group.groupPermission.filter(res => res.pageID == Criterial.preExpenseID)[0];
    if (this.permission && this.permission.isView == true) {
      this.initFilter();
      this.initializeGlobalSearch();
    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  ngAfterViewInit() {
    this.dataSourcePreExpense.sort = this.sort;
  }

  initFilter() {
    this.filter = new CriterialFilter();
    this.filter.pageIndex = 0;
    this.filter.pageSize = this.pageSize;
    this.getListServiceOperations(this.filter.pageIndex, this.filter.pageSize);
    this.setUpPagination();
  }

  setUpPagination() {
    this.operationService.getCountServiceOperations().subscribe(res => {
      if (res.status == StatusCode.success) {
        this.pageLength = res.body[0];
      }
    })
  }

  paginatorEvent(event) {
    let pageIndex = ((event.pageIndex) * event.pageSize);
    this.getListServiceOperations(pageIndex, event.pageSize);
  }

  getListServiceOperations(pageIndex, pageSize) {
    this.loading = true;
    this.dataSourcePreExpense.data = [];
    this.operationService.getListserviceOperations(pageIndex, pageSize).subscribe(res => {
      this.loading = false;
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.dataSourcePreExpense.data = res.body;
      }
    })
  }

  onClick_New() {
    this.router.navigate(["/form-expense-data"]);
  }

  onClick_edit(id: number) {
    this.router.navigate(["./form-expense-data", id])
  }

  onClick_Delete(element: Pre_expenseModel) {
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
        this.operationService.removeServiceOperation(element.ID).subscribe(res => {
          if (res.status == StatusCode.success) {
            this.dataSourcePreExpense.data.splice(this.dataSourcePreExpense.data.indexOf(element), 1);
            this.dataSourcePreExpense.sort = this.sort;
            this.tblPreExpense.renderRows();
            this.matSnackbar.open(res.body[0].toString(), res.status, {
              duration: 2000,
            });
          }
          else {
            this.matSnackbar.open(res.body[0].toString(), res.status, {
              duration: 2000,
            });
          }
        })
      }
    })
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
    this.dataSourcePreExpense.filter = filterValue.toLowerCase();

    if (filterValue === '') {
      this.initFilter();
      return;
    }

    // global search
    this.search$.next(filterValue);
  }

  refreshData(value: string) {
    this.dataSourcePreExpense.data = [];
    this.dataSourcePreExpense.filter = value;
    this.initFilter();
  }

  onClick_Search(serviceName: string) {
    let json = { "serviceName": serviceName.trim() }
    this.inviableLoading = true;
    this.dataSourcePreExpense.data = [];
    this.operationService.getServiceOperationByName(json).subscribe(res => {
      this.pageLength = res.body.length;
      this.inviableLoading = false;
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.dataSourcePreExpense.data = res.body;
      }
    })
  }

}
