import { Component, OnInit, ViewChild } from '@angular/core';
import { PageEvent } from '@angular/material/paginator';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTable, MatTableDataSource } from '@angular/material/table';
import { Router } from '@angular/router';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { Permission } from 'src/app/model/permission.model';
import { SessionManagement } from 'src/app/utilities/session_management';
import { BaseComponent } from '../../../baseComponent';
import { CustomerExpenseModel } from 'src/app/model/customer_expense.model';
import { CustomerExpenseService } from 'src/app/services/customer/customer_expense.service';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { UserModel } from 'src/app/model/user.model';
import { Criterial } from 'src/app/services/predata/criterial';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';
import swal from 'sweetalert2';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { Subject } from 'rxjs';

@Component({
  selector: 'app-customer-permission',
  templateUrl: './customer-permission.component.html',
  styleUrls: ['./customer-permission.component.scss']
})
export class CustomerPermissionComponent extends BaseComponent implements OnInit {
  displayedColumns: string[] = ["Name", 'Created_Date', "ModifyDate", "action"];
  public dataSourceCustomerExpense: MatTableDataSource<CustomerExpenseModel> = new MatTableDataSource();
  @ViewChild('tblCustomerExpense', { static: false }) tblCustomerExpense: MatTable<any>;

  pageLength = 0;
  pageSize = 30;
  pageSizeOptions: number[] = [30, 50, 100];
  pageEvent: PageEvent;
  filter: CriterialFilter;
  criterial = '';
  inviableLoading = true;
  isFocused: boolean = false;
  search$ = new Subject<string>();

  constructor(
    private matSnackbar: MatSnackBar,
    public router: Router,
    private customerExpenseService: CustomerExpenseService
  ) {
    super(router)
  }

  ngOnInit(): void {
    let user = this.session.getLoginSession() as UserModel;
    this.permission = user.group.groupPermission.filter(res => res.pageID == Criterial.customerExpensePage)[0];
    if (this.permission && this.permission.isView) {
      this.initFilter();
      this.initializeGlobalSearch();
      this.inviableLoading = false;
    }
    else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  initFilter() {
    this.filter = new CriterialFilter();
    this.filter.pageIndex = 0;
    this.filter.pageSize = this.pageSize;

    this.getCustomerExpenseList(this.filter);
    this.setUpPagination();
  }

  setUpPagination() {
    this.customerExpenseService.getCountCustomerExpense().subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.pageLength = res.body[0];
      }
    })
  }

  paginatorEvent(event) {
    let pageIndex = ((event.pageIndex) * event.pageSize);
    this.filter.pageIndex = pageIndex;
    this.filter.pageSize = event.pageSize;
    this.getCustomerExpenseList(this.filter);
  }

  getCustomerExpenseList(filter: CriterialFilter) {
    this.customerExpenseService.getCustomerExpenseList(filter).subscribe(res => {
      this.inviableLoading = true;
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.dataSourceCustomerExpense.data = res.body;
      }
    })
  }

  onClick_Search(criterial: string) {
    this.criterial = criterial.trim();
    this.customerExpenseService.getCustomerExpenseByName(this.criterial).subscribe(res => {
      this.dataSourceCustomerExpense.data = [];
      this.pageLength = res.body?.length;
      if (res.status == StatusCode.success) {
        this.dataSourceCustomerExpense.data = res.body;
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
    this.dataSourceCustomerExpense.filter = filterValue.toLowerCase();

    if (filterValue === '') {
      this.initFilter();
      return;
    }

    // global search
    this.search$.next(filterValue);
  }

  refreshData(value: string) {
    this.dataSourceCustomerExpense.filter = value;
    this.initFilter();
  }

  onClick_Create() {
    this.router.navigate(['/customer-expense-form']);
  }

  onClick_Edit(id: number) {
    this.router.navigate(['/customer-expense-form', id]);
  }

  onClick_remove(element: CustomerExpenseModel) {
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
        this.customerExpenseService.removeCustomerExpenseByID(element.ID).subscribe(res => {
          if (res.status == StatusCode.success) {
            let indexArray = this.dataSourceCustomerExpense.data.indexOf(element);
            this.dataSourceCustomerExpense.data[indexArray].isActive = 0;
            this.dataSourceCustomerExpense.data = this.dataSourceCustomerExpense.data.filter(el => el.isActive == 1);
            this.matSnackbar.open(res.status, "Success", {
              duration: 4000,
            });
          } else {
            this.matSnackbar.open(res.status.toString(), "Success", {
              duration: 4000,
            });
          }
        });
      }
    })
  }
}
