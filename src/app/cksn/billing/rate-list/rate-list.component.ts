import { Component, OnInit, ViewChild, AfterViewInit } from '@angular/core';
import { MatPaginator } from '@angular/material/paginator';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatSort } from '@angular/material/sort';
import { MatTable, MatTableDataSource } from '@angular/material/table';
import { Router } from '@angular/router';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { Permission } from 'src/app/model/permission.model';
import { BillingRateModel } from 'src/app/model/rate_list.model';
import { UserModel } from 'src/app/model/user.model';
import { ServiceBilling } from 'src/app/services/service_billing/service_billing.service';
import { Criterial } from 'src/app/services/predata/criterial';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';
import { SessionManagement } from 'src/app/utilities/session_management';
import swal from 'sweetalert2';
import { CSVHelper } from 'src/app/utilities/csv.helper';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

@Component({
  selector: 'app-rate-list',
  templateUrl: './rate-list.component.html',
  styleUrls: ['./rate-list.component.scss']
})
export class BillingRateListComponent implements OnInit, AfterViewInit {
  displayedColumns: string[] = ["Kh_name", 'En_name', 'Cost', "Description", "main_service", "Acc_code", "Acc_name", "serviceMode", "serviceType", "action"];
  rateList: BillingRateModel[] = [];
  public dataSourceRate: MatTableDataSource<BillingRateModel> = new MatTableDataSource();
  @ViewChild('tblBillingRate', { static: false }) tblBillingRate: MatTable<any>;
  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;

  pageLength = 0;
  pageSize = 30;
  pageSizeOptions: number[] = [30, 50, 100];

  criterial = '';
  filter: CriterialFilter;
  loading = false;
  isFocused: boolean = false;
  isSearching = false;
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

  constructor(
    private readonly datePip: DateFormatPipe,
    public router: Router,
    private readonly matSnackbar: MatSnackBar,
    private readonly rateService: ServiceBilling
  ) { }

  ngOnInit(): void {
    let user = this.session.getLoginSession() as UserModel;
    this.groupID = user.group.ID;
    this.permission = user.group.groupPermission.find(res => res.pageID == Criterial.rateSummaryID);

    if (this.permission && this.permission.isView == true) {
      this.initFilter();
      this.setUpPagination();
      this.initializeGlobalSearch();
      this.loading = true;

    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  initFilter() {
    this.filter = new CriterialFilter();
    this.filter.pageIndex = 0;
    this.filter.pageSize = this.pageSize;
    this.getListBillingRate(this.filter);
  }

  setUpPagination() {
    this.rateService.getCountRateService().subscribe(res => {
      if (res.status == StatusCode.success) {
        this.pageLength = res.body[0];
      }
    })
  }

  paginatorEvent(event) {
    let pageIndex = ((event.pageIndex) * event.pageSize);
    this.filter.pageIndex = pageIndex;
    this.filter.pageSize = event.pageSize;
    this.getListBillingRate(this.filter);
  }

  // get service list
  getListBillingRate(dataFilter: CriterialFilter) {
    this.dataSourceRate.data = [];
    this.rateService.getListBillingRate(dataFilter).subscribe(res => {
      this.loading = false;
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.dataSourceRate.data = res.body;
      }
    })
  }

  onClick_edit(id: number) {
    this.router.navigate(["./service-form", id])
  }

  ngAfterViewInit() {
    this.dataSourceRate.sort = this.sort;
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
    this.dataSourceRate.filter = filterValue.toLowerCase();

    if (filterValue === '') {
      this.initFilter();
      return;
    }

    // global search
    this.search$.next(filterValue);
  }

  refreshData(value: string) {
    this.dataSourceRate.filter = value;
    this.initFilter();
  }

  // get service by name
  onClick_Search(criterial: string) {
    this.filter.criterial = criterial.trim();
    this.dataSourceRate.data = [];
    this.isSearching = true;

    this.rateService.getBillingServiceByName(this.filter).subscribe(res => {
      this.isSearching = false;
      this.pageLength = res.body.length;
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.dataSourceRate.data = res.body;
      }
    })
  }

  // on click remove service item
  onClick_remove(element: BillingRateModel) {
    swal({
      title: "Are you sure to delete?",
      text: "You won't be able to revert this!",
      type: 'warning',
      showCancelButton: true,
      confirmButtonClass: 'btn btn-info',
      cancelButtonClass: 'btn btn-default ml-3',
      confirmButtonText: 'Yes',
      buttonsStyling: false
    }).then((result) => {
      if (result.value) {
        let user = this.session.getLoginSession() as UserModel
        let newDate = this.datePip.formatdate(new Date(), 'yyyy-MM-dd hh:mm aa');
        let modify_date = newDate;
        let modify_by = user.lastName.toUpperCase() + " " + user.firstName[0].toUpperCase() + user.firstName.substr(1).toLowerCase();
        let json = { "serviceID": element.ID, "modify_date": modify_date, "modify_by": modify_by }

        this.rateService.removeBillingServiceByID(json).subscribe(res => {
          if (res.status == StatusCode.success) {
            this.dataSourceRate.data.splice(this.dataSourceRate.data.indexOf(element), 1)
            this.dataSourceRate.sort = this.sort;
            this.tblBillingRate.renderRows();
            this.matSnackbar.open(res.body[0].toString(), res.status, {
              duration: 3000,
            });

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

  // ===============Import Expense List Excel=======================
  onFileChange(event: any) {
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
        element['MODIFY_DATE'] = modify_date;
        element['MODIFY_BY'] = modify_by;

        let res = await this.rateService.saveDataImportBilling(element);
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

}
