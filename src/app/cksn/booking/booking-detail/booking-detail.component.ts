import { AfterViewInit, Component, OnInit, ViewChild } from '@angular/core';
import { FormControl, FormGroup } from '@angular/forms';
import { PageEvent } from '@angular/material/paginator';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatSort } from '@angular/material/sort';
import { MatTable, MatTableDataSource } from '@angular/material/table';
import { ActivatedRoute, Router } from '@angular/router';
import { BookingModel } from 'src/app/model/booking.model';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { PreData } from 'src/app/model/pre.data';
import { UserModel } from 'src/app/model/user.model';
import { BookingService } from 'src/app/services/booking/booking.service';
import { Criterial } from 'src/app/services/predata/criterial';
import { PredataService } from 'src/app/services/predata/predata.service';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { BaseComponent } from '../../baseComponent';
import * as XLSX from 'xlsx';
import { SelectionModel } from '@angular/cdk/collections';
import { AskForConfirmationDialogComponent } from '../../ask-for-confirmation-dialog/ask-for-confirmation-dialog.component';
import { MatDialog } from '@angular/material/dialog';
import { FilterReportModel, SelectionFilter } from '../../reporting/booking-report/booking-report.component';
import { UserService } from 'src/app/services/user/user.service';
import { Observable } from 'rxjs';
import { map, startWith } from 'rxjs/operators';
import swal from 'sweetalert2';

@Component({
  selector: 'app-booking-detail',
  templateUrl: './booking-detail.component.html',
  styleUrls: ['./booking-detail.component.scss']
})

export class BookingDetailComponent extends BaseComponent implements OnInit, AfterViewInit {
  displayedColumns: string[] = ["checkbox", "CKSNFile", 'Client', "Consignee", "Shipper", "Broker", 'MBL', "Commodity", "ETD_POL", "ETAPOD", "Operation", "Remark", "Status", "action"];
  bookingList: BookingModel[] = [];
  public dataSourceBooking: MatTableDataSource<BookingModel> = new MatTableDataSource();
  @ViewChild('tblBooking', { static: false }) tblBooking: MatTable<any>;
  @ViewChild(MatSort, { static: false }) sort: MatSort;

  bookingStatuses: PreData[] = [];
  userList: UserModel[] = [];
  filteredUserOperation: Observable<UserModel[]>;
  filterReportMode = new FilterReportModel();
  bookingStatusID = 36;
  dem_due_warning_day: number;
  det_due_warning_day: number;

  pageLength = 0;
  pageSize = 30;
  pageSizeOptions: number[] = [30, 50, 100];
  pageEvent: PageEvent;
  filter: CriterialFilter;

  status = '';
  criterial = '';
  isFocused = false;
  isExport = false;
  fromDate: Date;
  toDate: Date;
  booking: BookingModel;
  // invisibleLoading = true;
  selection = new SelectionModel<BookingModel>(true, []);
  isBookingDetail: any = false;
  // inviableLoading = true;
  loading = false;
  fileNameReport: String = "";
  user: UserModel;

  newBookingStatus = Criterial.booking_status_new;
  pendingBookingStatus = Criterial.booking_status_pending;
  rejectBookingStatus = Criterial.booking_status_reject;
  doneBookingStatus = Criterial.booking_status_done;

  dateFilter: SelectionFilter[] = [
    { label: "Create date", value: "create_date" },
    { label: "Pickup Date", value: "pick_date" },
    { label: "ETA Border", value: "eta_border" },
    { label: "Clearance Date", value: "clearance" }
  ]

  constructor(
    public router: Router,
    private readonly bookingService: BookingService,
    private readonly datePip: DateFormatPipe,
    private readonly predataService: PredataService,
    private readonly matSnackbar: MatSnackBar,
    private readonly route: ActivatedRoute,
    private readonly dialog: MatDialog,
    private readonly userService: UserService,
  ) {
    super(router)
  }

  filterForm = new FormGroup({
    fromDate: new FormControl(),
    toDate: new FormControl(),
    userOperation: new FormControl(),
    bookingStatusID: new FormControl(),
    selectionDate: new FormControl()
  });

  ngOnInit(): void {
    this.user = this.session.getLoginSession() as UserModel;
    this.permission = this.user.group.groupPermission.find(res => res.pageID == Criterial.dashboardID);
    if (this.permission && this.permission.isView) {
      this.onLoadData();
      this.getBookingStatuses();
      this.loadPredata();
      this.initFilter();
      this.getAllUserList();
    }
    else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  ngAfterViewInit(): void {
    this.filterForm.get("fromDate").setValue(this.datePip.formatdate(this.fromDate, "yyyy-MM-dd"))
    this.filterForm.get("toDate").setValue(this.datePip.formatdate(this.toDate, "yyyy-MM-dd"))
    this.dataSourceBooking.sort = this.sort;
  }

  // on load data
  onLoadData() {
    this.route.paramMap.subscribe(params => {
      this.isBookingDetail = params.get('isView')!;
      this.bookingStatusID = Number.parseInt(params.get('statusID')!);
      this.fromDate = this.datePip.formatdate(params.get('fromDate')!, "yyyy-MM-dd");
      this.toDate = this.datePip.formatdate(params.get('toDate')!, "yyyy-MM-dd");
    })
  }

  // init filter data
  initFilter() {
    this.filter = new CriterialFilter();
    this.filter.fromDate = this.fromDate;
    this.filter.toDate = this.toDate;
    this.filter.bookingStatusID = this.bookingStatusID;
    this.filterReportMode.bookingStatusID = this.bookingStatusID;
    this.filter.selectionDate = this.dateFilter[0].value;
    this.filterForm.get("bookingStatusID").setValue(this.bookingStatusID);
    this.filterForm.get("selectionDate").setValue(this.dateFilter[0].value);
    this.filter.operationID = this.permission.isViewAll ? Criterial.allValue : Number.parseInt(this.session.getUID());
    this.filter.pageIndex = 0;
    this.filter.pageSize = this.pageSize;
    this.filter.isDepartment = this.permission.isDepartment;
    this.filter.isViewAll = this.permission.isViewAll;
    this.filter.departmentID = this.user.group.departmentID;
    this.filter.departmentList = this.user.group.groupDepartment.length > 0 ? this.user.group.groupDepartment?.map(gd => gd.departmentID) : [this.user.group.departmentID];

    // check condition to get booking detail
    if (this.isBookingDetail == 'true') {
      this.getBookingListDetail(this.filter);
      this.setUpBookingPage();

    } else {
      this.getNotBillingListDetail(this.filter);
      this.setUpNotBillingPage();
    }
  }

  // set up booking detail
  setUpBookingPage() {
    this.bookingService.getCountBookingDetail(this.filter).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.pageLength = res.body[0]
      }
    })
  }

  // set up not billing detail booking
  setUpNotBillingPage() {
    this.bookingService.getCountNotBillingDetail(this.filter).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.pageLength = res.body[0];
      }
    })
  }

  // set up pagination
  paginatorEvent(event) {
    let pageIndex = ((event.pageIndex) * event.pageSize);
    this.filter.pageIndex = pageIndex;
    this.filter.pageSize = event.pageSize;
    this.filter.userID = Number.parseInt(this.session.getUID());
    this.filter.isViewAll = this.permission.isViewAll;
    this.selection.clear();

    // set up pagination
    if (this.isBookingDetail) {
      this.getBookingListDetail(this.filter);

    } else {
      this.getNotBillingListDetail(this.filter);
    }
  }

  // get booking detail list
  getBookingListDetail(filter: CriterialFilter) {
    this.loading = true;
    this.bookingService.getBookingListDetail(filter).subscribe(res => {
      this.dataSourceBooking.data = [];
      this.loading = false;
      if (res.status == StatusCode.success && res.body.length > 0) {
        let books: BookingModel[] = res.body;
        books.forEach(ele => {
          ele.clientName = ele.customer.name
          ele["consigneeName"] = ele.consignee == null ? "" : ele.consignee.name;
          ele["shipperName"] = ele.shipperExporterSeller == null ? "" : ele.shipperExporterSeller.name;
        })

        this.dataSourceBooking.data = res.body;
      }
    })

    // return this.dataSourceBooking.data;
  }

  // get not billing detail booking
  getNotBillingListDetail(filter: CriterialFilter) {
    this.loading = true;
    this.bookingService.getNotBillingListDetail(filter).subscribe(res => {
      // console.log(res.body);
      this.dataSourceBooking.data = [];
      this.loading = false;
      if (res.status == StatusCode.success && res.body.length > 0) {
        let books: BookingModel[] = res.body;
        books.forEach(ele => {
          ele.clientName = ele.customer.name;
          ele["consigneeName"] = ele.consignee == null ? "" : ele.consignee.name;
          ele["shipperName"] = ele.shipperExporterSeller == null ? "" : ele.shipperExporterSeller.name;
        })
        this.dataSourceBooking.data = res.body;
      }
    })
  }

  // get Booking Status
  getBookingStatuses() {
    this.predataService.getPreDefinedsByCriterial(Criterial.booking_status).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.bookingStatuses = res.body;
        let pre = new PreData();
        pre.ID = Criterial.allValue;
        pre.value = Criterial.all;
        this.bookingStatuses.unshift(pre);
      }
    })
  }

  // get all user have Booking
  getAllUserList() {
    this.userService.getListOperationBooking(this.filter).subscribe(res => {
      // this.userService.getAllListUser().subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.userList = res.body;
        let user = this.session.getLoginSession() as UserModel;

        if (this.permission.isViewAll || this.permission.isDepartment) {
          let pre = new UserModel();
          pre.ID = Criterial.allValue;
          pre.firstName = Criterial.all;
          this.userList.unshift(pre);
        } else {
          this.userList = this.userList.filter(us => (us.ID == user.ID));
        }

        this.filteredUserOperation = this.filterForm.get("userOperation").valueChanges.pipe(
          startWith(''),
          map(value => typeof value === 'string' ? value : value ? value.name : ''),
          map(name => name ? this.onfilteredUserOperation(name) : this.userList.slice())
        )
        this.filterForm.get("userOperation").setValue(this.userList[0])
        // convert name to standard display name
        this.userList.forEach(us => {
          us.firstName = us.firstName.toLowerCase();
          us.firstName = us.firstName[0].toUpperCase() + us.firstName.slice(1);
          us.lastName = us.lastName.toUpperCase();
        })
      }
    })
  }

  onfilteredUserOperation(val: string): UserModel[] {
    return this.userList.filter(us => (us.firstName + "" + us.lastName).toLowerCase().includes(val.toLowerCase()))
  }

  displayFNUserOperation(us: UserModel) {
    if (us == undefined || us.firstName == Criterial.all) {
      return Criterial.all
    }
    else {
      return us ? us.lastName + ' ' + us.firstName : undefined
    }

  }

  onSelectionUserOperationChanged(event) {
    if (event.option.value) {
      let us = event.option.value
      this.filterReportMode.userOperationID = us.ID
    }
  }

  loadPredata() {
    this.predataService.getPreDefinedsByCriterial(Criterial.dem_due_warning).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.dem_due_warning_day = Number.parseInt(res.body[0].value)
      }
    })

    this.predataService.getPreDefinedsByCriterial(Criterial.det_due_warning).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.det_due_warning_day = Number.parseInt(res.body[0].value)
      }
    })
  }

  onTable_filter(value) {
    this.dataSourceBooking.filter = value
    this.dataSourceBooking.sort = this.sort
    this.tblBooking.renderRows();
  }

  // =============Refresh data=============
  refreshData(event) {
    this.dataSourceBooking.data = []
    let pageEvent = { 'previousPageIndex': 0, 'pageIndex': 0, 'length': this.pageLength, 'pageSize': 50 }
    this.paginatorEvent(pageEvent)
    this.onTable_filter(event);
  }

  // get booking by filter
  onFilter() {
    this.filter.fromDate = this.datePip.formatdate(this.filterForm.value.fromDate, "yyyy-MM-dd");
    this.filter.toDate = this.datePip.formatdate(this.filterForm.value.toDate, "yyyy-MM-dd");
    this.filter.bookingStatusID = this.filterForm.value.bookingStatusID;
    this.filter.userID = this.filterForm.value.userOperation.ID;

    if (this.isBookingDetail) {
      this.loading = true;
      this.bookingService.getBookingStatusFilter(this.filter).subscribe(res => {
        this.dataSourceBooking.data = [];
        this.pageLength = res.body.length;
        this.loading = false;
        if (res.status == StatusCode.success && res.body.length > 0) {
          let books: BookingModel[] = res.body;
          books.forEach(ele => {
            ele.clientName = ele.customer.name;
            ele["consigneeName"] = ele.consignee == null ? "" : ele.consignee.name;
            ele["shipperName"] = ele.shipperExporterSeller == null ? "" : ele.shipperExporterSeller.name;
          })
          this.dataSourceBooking.data = res.body;
        }
      })

    } else {
      this.getNotBillingListDetail(this.filter);
      this.setUpNotBillingPage();
    }
  }

  /*export by select checkbox*/
  exportBooking() {
    this.filterReportMode.fromDate = this.datePip.formatdate(this.filterForm.value.fromDate, "yyyy-MM-dd");
    this.filterReportMode.toDate = this.datePip.formatdate(this.filterForm.value.toDate, "yyyy-MM-dd");
    this.filterReportMode.lastUpdate = this.datePip.formatdate(new Date(), "yyyy-MM-dd");
    this.filterReportMode.bookingStatusID = this.filterForm.value.bookingStatusID;
    this.filterReportMode.bizPartnerID = 0;
    this.filterReportMode.borderID = 0;
    this.filterReportMode.customerID = 0;
    this.filterReportMode.CKSNFile = null;
    this.filterReportMode.selectionDate = "create_date";
    this.filterReportMode.departmentID = this.user.group.departmentID;
    this.filterReportMode.isDepartment = this.permission.isDepartment ? 1 : 0;
    this.filterReportMode.userOperationID = this.filterForm.value.userOperation.ID;
    // check condition to export as excel
    if (this.isBookingDetail) {
      this.fileNameReport = "Booking Detail Report";
      this.bookingService.getNewbookingReport(this.filterReportMode).subscribe(res => {
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.onBooking_export(res.body);
        }
      })
    } else {
      this.fileNameReport = "Booking Not Billing Report";
      this.bookingService.getNotBillingReport(this.filter).subscribe(res => {
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.onBooking_export(res.body);
        }
      })
    }
  }

  // update booking status
  onEdit_Status() {
    let title = "Are you sure?";
    let text = "You won't be able to revert this " + this.selection.selected.length + " booking!";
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
        this.selection.selected.forEach(booking => {
          this.bookingService.updateBookingStatus(booking.ID, this.bookingStatusID).subscribe(res => {
            if (res.status == StatusCode.success) {
              this.matSnackbar.open(res.status, res.status, {
                duration: 3000,
              });
            }
          });
        });

        this.selection.clear();
        this.ngOnInit();
      }
    })

  }

  onClick_edit(id: number) {
    this.router.navigate(["./booking-form", id]);
  }

  onClick_remove(element) {
    let askForConfirmationDialogComponent = AskForConfirmationDialogComponent
    const dialogRef = this.dialog.open(askForConfirmationDialogComponent, {
      width: '270px',
      data: { message: "Are you sure ?", title: "Remove" }
    });
    dialogRef.afterClosed().subscribe(result => {
      if (result == 1) {
        this.bookingService.removeBooking(element.ID).subscribe(res => {
          if (res.status == StatusCode.success) {

            this.matSnackbar.open(res.body[0].toString(), res.status, {
              duration: 2000,
            });
            this.dataSourceBooking.data.splice(this.dataSourceBooking.data.indexOf(element), 1)
            this.dataSourceBooking.sort = this.sort
            this.tblBooking.renderRows()
          }
          else {
            this.matSnackbar.open(res.body[0].toString(), res.status, {
              duration: 2000,
            });
          }

        })
      }
    });
  }

  onClick_Search() {
    this.filter.CKSNFile = this.criterial == null ? '' : this.criterial.toUpperCase().trim();
    this.bookingService.getBookingByCKSNNo(this.filter).subscribe(res => {
      this.dataSourceBooking.data = [];
      this.tblBooking.renderRows();
      this.selection.clear();
      if (res.status == StatusCode.success && res.body.length > 0) {
        let books: BookingModel[] = res.body;
        books.forEach(ele => {
          ele.clientName = ele.customer.name;
          ele["consigneeName"] = ele.consignee == null ? "" : ele.consignee.name;
          ele["shipperName"] = ele.shipperExporterSeller == null ? "" : ele.shipperExporterSeller.name;
        })
        this.dataSourceBooking.data = res.body;
      }
    });
  }

  // ====================Export booking data=====================
  onBooking_export(element) {
    let data = element
    const ws: XLSX.WorkSheet = XLSX.utils.json_to_sheet(data);
    /* generate workbook and add the worksheet */
    const wb: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
    /* save to file */
    let fileName = this.fileNameReport + " " + this.datePip.transform(new Date())
    XLSX.writeFile(wb, fileName + '.xlsx');
  }

  // Selects all rows if they are not all selected; otherwise clear selection
  masterToggle() {
    this.isAllSelected() ?
      this.selection.clear() :
      this.dataSourceBooking.data.forEach(row => {
        if (this.isSelectable(row)) {
          this.selection.select(row)
        }
      });
  }

  isAllSelected() {
    const numSelected = this.selection.selected.length;
    const numRows = this.dataSourceBooking.filteredData.filter(row => this.isSelectable(row)).length;
    return numSelected === numRows;
  }

  // check billing status is disabled
  isSelectable(booking: BookingModel): boolean {
    let status = true;
    // let container_user = booking.operation;
    // let truckHandle = booking.container.filter(con => con.truckHandle == true);
    // if (this.user.ID == container_user.ID && truckHandle.length > 0) {
    //   status = false;
    // }

    return status;
  }

  getStatusClass(statusId: number): string {
    const statusMap: Record<number, string> = {
      [this.newBookingStatus]: 'newBookingStatus',
      [this.pendingBookingStatus]: 'pendingBookingStatus',
      [this.rejectBookingStatus]: 'rejectBookingStatus',
      [this.doneBookingStatus]: 'doneBookingStatus',
    };
    return statusMap[statusId] ?? 'defaultStatus';
  }

}
