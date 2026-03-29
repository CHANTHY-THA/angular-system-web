import { Component, OnDestroy, OnInit, ViewChild, AfterViewInit } from '@angular/core';
import { CustomerModel } from '../../../model/customer.model';
import { MatTableDataSource } from '@angular/material/table';
import { MatTable } from '@angular/material/table';
import { PageEvent } from '@angular/material/paginator';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { CustomerService } from '../../../services/customer/customer.service';
import { StatusCode } from '../../../utilities/StatusCode';
import { UserModel } from '../../../model/user.model';
import { Criterial } from '../../../services/predata/criterial';
import { ComponentUtilities } from '../../../utilities/componentUtilities';
import * as XLSX from 'xlsx';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import swal from 'sweetalert2';
import { BaseComponent } from '../../baseComponent';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged, takeUntil } from 'rxjs/operators';
import { MatSort } from '@angular/material/sort';

@Component({
  selector: 'app-customer-home',
  templateUrl: './customer-home.component.html',
  styleUrls: ['./customer-home.component.scss']
})
export class CustomerHomeComponent extends BaseComponent implements OnInit, OnDestroy, AfterViewInit {
  displayedColumns: string[] = ["name", "nameKH", "address1", "createDate", "modifyDate", "modifyBy", "action"];
  bookingList: CustomerModel[] = [];
  public dataSourceCustomer: MatTableDataSource<CustomerModel> = new MatTableDataSource();
  @ViewChild('tblCustomer', { static: false }) tblBooking: MatTable<any>;
  @ViewChild(MatSort, { static: false }) sort: MatSort;

  pageLength = 0;
  pageSize = 30;
  pageSizeOptions: number[] = [30, 50, 100];
  pageEvent: PageEvent;
  criterial = '';
  loading = false;
  isSearching = false;
  isFocused: boolean = false;
  searchTimer: any;
  filter = new CriterialFilter();
  search$ = new Subject<string>();
  private readonly destroy$ = new Subject<void>();

  constructor(
    public router: Router,
    private readonly customerService: CustomerService,
    private readonly matSnackbar: MatSnackBar,
    private readonly datePip: DateFormatPipe
  ) {
    super(router)
  }

  ngOnInit() {
    let user = this.session.getLoginSession() as UserModel;
    this.permission = user.group.groupPermission.find(res => res.pageID == Criterial.customersPageID);
    if (this.permission && this.permission.isView) {
      this.initFilter();
      this.initializeGlobalSearch();

    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  ngAfterViewInit() {
    this.dataSourceCustomer.sort = this.sort;
  }

  initFilter() {
    this.filter.pageIndex = 0;
    this.filter.pageSize = this.pageSize;

    this.setUpPagination();
    this.getListCustomers(this.filter);
  }

  setUpPagination() {
    this.customerService.getCountCustomers().subscribe(res => {
      if (res.status == StatusCode.success) {
        this.pageLength = res.body[0];
      }
    })
  }

  paginatorEvent(event) {
    let pageIndex = ((event.pageIndex) * event.pageSize);
    this.filter.pageIndex = pageIndex;
    this.filter.pageSize = event.pageSize;
    this.getListCustomers(this.filter);
  }

  getListCustomers(filter: CriterialFilter) {
    this.dataSourceCustomer.data = [];
    this.loading = true;

    this.customerService.getListCustomers(filter.pageIndex, filter.pageSize).subscribe(res => {
      this.loading = false;

      if (res.status == StatusCode.success && res.body.length > 0) {
        res.body.forEach(cus => {
          let customer = cus as CustomerModel;
          customer.name = customer.name.toUpperCase();
        })

        this.dataSourceCustomer.data = res.body;
      }
    })
  }

  onClick_New() {
    this.router.navigate(["/customer-form"]);
  }

  onClick_edit(id: number) {
    this.router.navigate(["/customer-form", id]);
  }

  initializeGlobalSearch() {
    this.search$
      .pipe(
        debounceTime(400),
        distinctUntilChanged(),
        takeUntil(this.destroy$)
      )
      .subscribe(value => {
        this.getCustomerByName(value);
      });
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  applyFilter(event: any) {
    const filterValue = (event.target as HTMLInputElement).value.trim().toLowerCase();
    this.dataSourceCustomer.filter = filterValue;

    if (filterValue === '') {
      this.initFilter();
      return;
    }

    // global search
    this.search$.next(event.target.value);
  }

  refreshData(value: string) {
    this.dataSourceCustomer.filter = value;
    this.initFilter();
  }

  getCustomerByName(value: string) {
    this.isSearching = true;
    this.customerService.getCustomerByName(value.trim()).subscribe(res => {
      this.isSearching = false;
      this.dataSourceCustomer.data = [];
      this.pageLength = res.body.length;
      if (res.status == StatusCode.success && res.body.length > 0) {
        res.body.forEach(cus => {
          let customer = cus as CustomerModel;
          customer.name = customer.name.toUpperCase();
        })

        this.dataSourceCustomer.data = res.body;
      }
    })
  }

  //delete customer
  onClick_remove(element) {
    let title = "Are you sure to delete?"
    swal({
      title: title,
      text: "You won't be able to revert this!",
      type: 'warning',
      showCancelButton: true,
      confirmButtonClass: 'btn btn-info',
      cancelButtonClass: 'btn btn-default',
      confirmButtonText: 'Yes, Delete!',
      buttonsStyling: false
    }).then((result) => {
      if (result.value) {
        this.customerService.removeCustomer(element.ID).subscribe(res => {
          if (res.status == StatusCode.success) {
            this.matSnackbar.open(res.body[0].toString(), res.status, {
              duration: 3000,
            });
            this.dataSourceCustomer.data.splice(this.dataSourceCustomer.data.indexOf(element), 1)
            this.tblBooking.renderRows();
            this.pageLength = this.dataSourceCustomer.data?.length;

          } else {
            this.matSnackbar.open(res.body[0].toString(), res.status, {
              duration: 2000,
            });
          }
        })
      }
    }).catch(swal.noop);
  }

  // get list customer export
  getListCustomer() {
    let data: any
    let fileNameReport = "Customer Export";
    this.customerService.getListCustomerExport().subscribe(res => {
      console.log(res.body);
      if (res.body.length > 0) {
        data = res.body
        const ws: XLSX.WorkSheet = XLSX.utils.json_to_sheet(data);
        /* generate workbook and add the worksheet */
        const wb: XLSX.WorkBook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
        /* save to file */
        let fileName = fileNameReport + this.datePip.transform(new Date())
        XLSX.writeFile(wb, fileName + '.xlsx');
      }
    })
  }

}
