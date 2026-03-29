import { Component, OnInit, ViewChild, AfterViewInit } from '@angular/core';
import { FormControl, FormGroup } from '@angular/forms';
import { MatPaginator } from '@angular/material/paginator';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatSort } from '@angular/material/sort';
import { MatTable, MatTableDataSource } from '@angular/material/table';
import { NavigationExtras, Router } from '@angular/router';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { BillingDepositModel } from 'src/app/model/billing_deposit.model';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { Permission } from 'src/app/model/permission.model';
import { UserModel } from 'src/app/model/user.model';
import { BillingDepositService } from 'src/app/services/billing/billing_deposit.service';
import { Criterial } from 'src/app/services/predata/criterial';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';
import { CSVHelper } from 'src/app/utilities/csv.helper';
import { SessionManagement } from 'src/app/utilities/session_management';
import swal from 'sweetalert2';
import * as XLSX from 'xlsx';

@Component({
  selector: 'app-billing-deposit',
  templateUrl: './billing-deposit.component.html',
  styleUrls: ['./billing-deposit.component.scss']
})
export class BillingDepositComponent implements OnInit, AfterViewInit {
  displayedColumns: string[] = ["receiveDate", "refNo", "CKSNFile", "description", "customer", 'amount', "bankCoa", "buyDutyTax", "modifyDate", "createdDate", "user", "action"];
  billingDepositList: BillingDepositModel[] = [];
  public dataSourceDeposit: MatTableDataSource<BillingDepositModel> = new MatTableDataSource();
  @ViewChild('tblBillingDeposit', { static: false }) tblBillingDeposit: MatTable<any>;
  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;

  pageLength = 0;
  pageSize = 30;
  pageSizeOptions: number[] = [30, 50, 100];

  criterial = '';
  filter: CriterialFilter;
  loading = false;
  isSearching = false;
  isFocused: boolean = false;

  session: SessionManagement = new SessionManagement();
  permission: Permission;
  groupID: number;

  file: any;
  importStatus = false;
  impSuccess = 0;
  impFail = 0;
  helper = new CSVHelper();
  dataFailedRpt = [];
  dataSuccessfulRpt = [];
  search$ = new Subject<string>();

  filterForm = new FormGroup({
    fromDate: new FormControl(),
    toDate: new FormControl(),
    depositStatusID: new FormControl(),
  });

  constructor(
    private readonly datePip: DateFormatPipe,
    public router: Router,
    private readonly matSnackbar: MatSnackBar,
    private readonly billingDepositService: BillingDepositService
  ) { }

  ngOnInit(): void {
    let user = this.session.getLoginSession() as UserModel;
    this.groupID = user.group.ID;
    this.permission = user.group.groupPermission.find(res => res.pageID == Criterial.depositSummaryID);

    if (this.permission && this.permission.isView == true) {
      this.initFilter();
      this.initializeGlobalSearch();
    
    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  ngAfterViewInit() {
    this.dataSourceDeposit.sort = this.sort;
  }

  initFilter() {
    this.filter = new CriterialFilter();
    let fromDate = new Date();
    fromDate.setDate(fromDate.getDate() - 30) // start from the last 1 months
    this.filter.fromDate = this.datePip.formatdate(fromDate, "yyyy-MM-dd");

    let toDate = new Date();
    toDate.setDate(toDate.getDate());
    this.filter.toDate = this.datePip.formatdate(toDate, "yyyy-MM-dd");

    this.filterForm.get("fromDate").setValue(fromDate);
    this.filterForm.get("toDate").setValue(toDate.toISOString());
    this.filter.selectionDate = "create_date";

    this.filter.pageIndex = 0;
    this.filter.pageSize = this.pageSize;
    this.filter.isViewAll = this.permission.isViewAll;
    this.getBillingDepositList(this.filter);
    this.setUpPagination(this.filter);
  }

  // get count deposit
  setUpPagination(filter: CriterialFilter) {
    this.billingDepositService.getCountBillingDeposit(filter).subscribe(res => {
      if (res.status == StatusCode.success) {
        this.pageLength = res.body[0];
      }
    })
  }

  paginatorEvent(event) {
    let pageIndex = ((event.pageIndex) * event.pageSize);
    this.filter.pageIndex = pageIndex;
    this.filter.pageSize = event.pageSize;
    this.getBillingDepositList(this.filter);
  }

  // get billing deposit list
  getBillingDepositList(dataFilter: CriterialFilter) {
    this.loading = true;
    this.dataSourceDeposit.data = [];
    this.billingDepositService.getBillingDepositList(dataFilter).subscribe(res => {
      this.loading = false;

      if (res.status == StatusCode.success && res.body.length > 0) {
        this.dataSourceDeposit.data = res.body;
      }
    })
  }

  // Click edit deposit
  onClick_edit(element) {
    let isEdit = "1"
    let ID = element.ID
    let body = JSON.stringify({ "id": btoa(ID), "edit": btoa(isEdit) })
    let navigationExtra: NavigationExtras = {
      queryParams: {
        "update-deposit": body
      }
    }
    this.router.navigate(["./deposit-form"], navigationExtra)
  }

  onClick_remove(element) {
    let title = "Are you sure ?"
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
        let user = this.session.getLoginSession() as UserModel;
        let newDate = this.datePip.formatdate(new Date(), 'yyyy-MM-dd hh:mm aa');
        let lastmodifyBy = user.lastName.toUpperCase() + " " + user.firstName[0].toUpperCase() + user.firstName.substring(1).toLowerCase();

        let deposit = {
          "depositID": element.ID,
          "modifyDate": newDate,
          "lastmodifyBy": lastmodifyBy
        }

        this.billingDepositService.removeBillingDeposit(deposit).subscribe(res => {
          if (res.status == StatusCode.success) {
            this.dataSourceDeposit.data.splice(this.dataSourceDeposit.data.indexOf(element), 1);
            this.dataSourceDeposit.sort = this.sort;
            this.tblBillingDeposit.renderRows();
            this.pageLength = this.dataSourceDeposit.data?.length;

            this.matSnackbar.open(res.status, res.status, {
              duration: 3000,
            });

          }else {
            this.matSnackbar.open(res.body[0].toString(), res.status, {
              duration: 3000,
            });
          }
        })
      }
    }).catch(swal.noop);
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
    this.dataSourceDeposit.filter = filterValue.toLowerCase();

    if (filterValue === '') {
      this.initFilter();
      return;
    }

    // global search
    this.search$.next(filterValue);
  }

  refreshData(value: string) {
    this.dataSourceDeposit.data = [];
    this.dataSourceDeposit.filter = value;
    this.initFilter();
  }

  onClick_Search(criterial: string) {
    this.isSearching = true;
    this.dataSourceDeposit.data = [];
    this.filter.CKSNFile = criterial ? criterial.toUpperCase().trim() : '';

    this.billingDepositService.getBillingDepositByCKSNFile(this.filter).subscribe(res => {
      this.pageLength = res.body.length;
      this.isSearching = false;

      if (res.status == StatusCode.success && res.body.length > 0) {
        this.dataSourceDeposit.data = res.body;
      }
    })
  }

  // ===============Import Customer Deposit Excel=======================
  onFileChange(event) {
    this.file = event;
  }

  // On Click Import 
  async onImport() {
    let user = this.session.getLoginSession() as UserModel
    let dataCSV = await this.helper.CSVFileReader(this.file) as Array<any>;
    let modify_date = this.datePip.formatdate(new Date(), "dd-MMM-yyyy hh:mm aa")
    let modify_by = user.lastName.toUpperCase() + " " + user.firstName[0].toUpperCase() + user.firstName.substr(1).toLowerCase();

    if (dataCSV.length > 0) {
      this.importStatus = true
      let count = 0;
      this.impSuccess = 0;
      this.impFail = 0;
      this.dataFailedRpt = [];
      this.dataSuccessfulRpt = [];

      dataCSV.forEach(async element => {
        element['MODIFY_DATE'] = modify_date
        element['MODIFY_BY'] = modify_by

        let res = await this.billingDepositService.saveDataCustomerDepositImport(element)
        res.subscribe(result => {
          if (result.status == StatusCode.success) {
            this.impSuccess += 1;
            dataCSV.splice(element, 1)
            this.dataSuccessfulRpt.push(element)

          } else {
            element.ERROR = result.body[0]
            this.impFail += 1;
            this.dataFailedRpt.push(element)
          }
          count += 1;

          // end of import
          if ((count - this.impSuccess) == dataCSV.length) {
            this.importStatus = false;
            //load serve page
            this.initFilter();
          }
        })
      })
    }
  }

  // Export Fail Import
  exportEvent() {
    this.helper.export("Import failed report", this.dataFailedRpt);
  }

  // filter deposit
  onFilter() {
    let fromDate = this.filterForm.value.fromDate;
    let toDate = this.filterForm.value.toDate;
    this.filter.fromDate = this.datePip.formatdate(fromDate, "yyyy-MM-dd");
    this.filter.toDate = this.datePip.formatdate(toDate, "yyyy-MM-dd");
    this.getBillingDepositList(this.filter);
    this.setUpPagination(this.filter);
  }

  // export deposit as excel
  onExportDeposit() {
    this.billingDepositService.getBillingDepositReport(this.filter).subscribe(res => {
      if (res.status == StatusCode.success) {
        this.onClick_export(res.body);

      } else {
        this.matSnackbar.open(res.body[0].toString(), res.status, { duration: 4000 });
      }
    })
  }

  //On export customer deposit report as excel
  onClick_export(deposit) {
    const ws: XLSX.WorkSheet = XLSX.utils.json_to_sheet(deposit);
    /* generate workbook and add the worksheet */
    const wb: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
    /* Save to file */
    let fileName = "Customer Deposit " + this.datePip.formatdate(new Date(), "dd-MMM-yyyy");
    XLSX.writeFile(wb, fileName + '.xlsx');
  }
}
