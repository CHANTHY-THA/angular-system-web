import { Component, HostListener, OnInit, ViewChild, AfterViewInit } from '@angular/core';
import { MatSort } from '@angular/material/sort';
import { MatTable, MatTableDataSource } from '@angular/material/table';
import { Router } from '@angular/router';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { Permission } from 'src/app/model/permission.model';
import { UserModel } from 'src/app/model/user.model';
import { Criterial } from 'src/app/services/predata/criterial';
import { ThcRequestExpenseService } from 'src/app/services/thcrequest_expense/thcrequest.service';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { SessionManagement } from 'src/app/utilities/session_management';
import { AskForConfirmationDialogComponent } from '../../ask-for-confirmation-dialog/ask-for-confirmation-dialog.component';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { PredataService } from 'src/app/services/predata/predata.service';
import { PreData } from 'src/app/model/pre.data';
import { FormControl, FormGroup } from '@angular/forms';
import { ThcRequestModuleRequest } from 'src/app/model/thcRequest.model';
import { NotificationService, Messages } from 'src/app/services/notification/notification.service';
import { PrintPageComponentService } from '../../print-page-component/print-page-component';
import swal from 'sweetalert2';
import { SelectionModel } from '@angular/cdk/collections';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

@Component({
  selector: 'app-thc-request',
  templateUrl: './thc-request.component.html',
  styleUrls: ['./thc-request.component.scss']
})
export class ThcRequestComponent implements OnInit, AfterViewInit {
  displayedColumns: string[] = ["checkbox", "CKSNFile", "CUSTOMER", "CONSIGNEE", "SHIPPER", "AMOUNT", "REMARK", "OPERATION", "APPROVEBY", "REQUESTDATE", "MODIFYDATE", "status", "action"];
  public dataSourceThcRequest: MatTableDataSource<ThcRequestModuleRequest> = new MatTableDataSource();
  @ViewChild('tblThcRequestExpense', { static: false }) tblThcRequestExpense: MatTable<any>;
  @ViewChild(MatSort, { static: false }) sort: MatSort;

  pageLength = 0;
  pageSize = 30;
  pageSizeOptions: number[] = [30, 50, 100];

  criterial = '';
  filter: CriterialFilter;
  permission: Permission;
  session: SessionManagement = new SessionManagement();
  user: UserModel;
  newDate = new Date();
  thcrequestStatusList: PreData[] = [];
  thcStatusList: PreData[] = [];
  thcStatusesReport: PreData[] = [];
  selectStatus: any;
  thcExpenseStatus = "";
  loading = false;
  isSearching = false;
  isFocused: boolean = false;
  selection = new SelectionModel<ThcRequestModuleRequest>(true, []);
  search$ = new Subject<string>();

  draftStatus = Criterial.expense_status_draft;
  rejectStatus = Criterial.expense_status_reject;
  submitStatus = Criterial.expense_status_submitted;
  verifyStatus = Criterial.expense_status_verified;
  approveStatus = Criterial.expense_status_approved;
  completeStatus = Criterial.expense_status_completed;

  filterForm = new FormGroup({
    fromDate: new FormControl(),
    toDate: new FormControl(),
    thcrequestStatus: new FormControl(),
  });

  constructor(
    private readonly thcexpenseService: ThcRequestExpenseService,
    public router: Router,
    private readonly datePip: DateFormatPipe,
    private readonly dialog: MatDialog,
    private readonly matSnackbar: MatSnackBar,
    private readonly predataService: PredataService,
    private readonly messageBus: NotificationService,
    private readonly printThcRequestService: PrintPageComponentService
  ) { }

  ngOnInit(): void {
    this.user = this.session.getLoginSession() as UserModel;
    this.permission = this.user.group.groupPermission.find(res => res.pageID == Criterial.thcRequestID);
    if (this.permission && this.permission.isView == true) {
      this.initFilter();
      this.getThcrequestStatuses();
      this.initializeGlobalSearch();
      // this.getThcRequestNotification();

    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  ngAfterViewInit() {
    this.dataSourceThcRequest.sort = this.sort;
  }

  //select checkbox
  isAllSelected() {
    const numSelected = this.selection.selected.length;
    const numRows = this.dataSourceThcRequest.filteredData.filter(row => this.isSelectable(row)).length;
    return numSelected === numRows;
  }

  /** Selects all rows if they are not all selected; otherwise clear selection. */
  masterToggle() {
    this.isAllSelected() ? this.selection.clear() : this.dataSourceThcRequest.filteredData.forEach(row => {
      if (this.isSelectable(row)) { // Check if the row is selectable
        this.selection.select(row);
      }
    });
  }

  // check billing status is disabled
  isSelectable(element: ThcRequestModuleRequest): boolean {
    let status = true;
    if ((this.permission.isSubmit && element.thcStatusID != this.draftStatus) ||
      (this.permission.isSubmit && element.thcStatusID == this.draftStatus &&
        element.operationID != this.user.ID) ||
      (this.permission.isViewAll && this.permission.isApprove && !this.permission.isComplete &&
        element.thcStatusID != this.submitStatus) ||
      (this.permission.isViewAll && this.permission.isComplete && !this.permission.isApprove &&
        element.thcStatusID != this.approveStatus) ||
      (this.permission.isViewAll && this.permission.isComplete && this.permission.isApprove &&
        element.thcStatusID != this.approveStatus && element.thcStatusID != this.submitStatus
      )) {
      status = false;
    }

    return status;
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

    // get status and display permission view
    if (this.permission.isDraft || this.permission.isSubmit) {
      this.filter.thcrequestStatusID = Criterial.expense_status_draft  // Operation control

    } else if (this.permission.isApprove) { // Senior control
      this.filter.thcrequestStatusID = Criterial.expense_status_submitted

    } else if (this.permission.isComplete) { // Accounting control 
      this.filter.thcrequestStatusID = Criterial.expense_status_approved

    } else if (this.permission.isViewAll) { // Admin management
      this.filter.thcrequestStatusID = Criterial.allValue
    }

    this.filter.userID = Number.parseInt(this.session.getUID());
    this.filter.pageIndex = 0;
    this.filter.pageSize = this.pageSize;
    this.filter.isViewAll = this.permission.isViewAll;
    this.setUpPagination();
    this.getThcRequestExpenseList(this.filter);
  }

  setUpPagination() {
    this.thcexpenseService.getCountThcRequest(this.filter).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.pageLength = res.body[0];
      }
    })
  }

  paginatorEvent(event: { pageIndex: any; pageSize: number; }) {
    let pageIndex = ((event.pageIndex) * event.pageSize);
    this.filter.pageIndex = pageIndex;
    this.filter.pageSize = event.pageSize;
    this.selection.clear();
  }

  // get THC Request List
  getThcRequestExpenseList(dataFilter: CriterialFilter) {
    this.dataSourceThcRequest.data = [];
    this.loading = true;

    this.thcexpenseService.getThcRequestExpenseList(dataFilter).subscribe(res => {
      this.loading = false;
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.dataSourceThcRequest.data = res.body;
        res.body.forEach(el => {
          let thc = el as ThcRequestModuleRequest;
          // convert name to standard name
          if (thc.user) {
            thc["operation"] = thc.user.lastName.toUpperCase() + " " + thc.user.firstName[0].toUpperCase() + thc.user.firstName.substring(1).toLowerCase();
          }

          if (thc.approveby) {
            thc["approve_by"] = thc.approveby.lastName.toUpperCase() + " " + thc.approveby.firstName[0].toUpperCase() + thc.approveby.firstName.substring(1).toLowerCase();
          }
        })
      }
    })
  }

  //Get Thc notification
  getThcRequestNotification() {
    let messageList = []
    let newDate = this.datePip.formatdate(new Date(), "yyyy-MM-dd")
    this.filter.newDate = newDate
    this.thcexpenseService.getThcRequestNotification(this.filter).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        messageList = res.body
        let messages: Messages[] = [];
        messageList.forEach(thc => {
          let modifyDate = this.datePip.formatdate(thc.modifyDate, "yyyy-MM-dd")
          let message = new Messages();
          let msg = ""
          let thcStatusID = thc.thcStatusID
          let operation = thc.lastmodify_by

          if (modifyDate >= newDate) {

            if (thc.isEdit) {
              if (thcStatusID == Criterial.expense_status_draft) {
                msg = operation + " has update the THC: " + thc.CKSNFile;
              } else if (thcStatusID == Criterial.expense_status_submitted) {
                msg = operation + " has submitte the THC: " + thc.CKSNFile
              } else if (thcStatusID == Criterial.expense_status_approved) {
                msg = operation + " have approve the THC: " + thc.CKSNFile
              } else if (thcStatusID == Criterial.expense_status_completed) {
                msg = operation + " have complete the THC: " + thc.CKSNFile
              }

            } else {
              msg = operation + " has created the THC: " + thc.CKSNFile;
            }
          }

          message.ID = thc.ID
          message.title = msg;
          message.date = this.datePip.formatdate(thc.modifyDate, "dd-MMM-yyyy hh:mm aa")
          message.title != "" ? messages.push(message) : undefined;

        });

        this.messageBus.sendMessage(messages);
      }
    })

  }

  // Get Thc by filter selection
  getThcrequestByStatus(thcStatusID: number) {
    this.filter.thcrequestStatusID = thcStatusID;
    this.loading = true;
    this.dataSourceThcRequest.data = [];

    this.thcexpenseService.getThcRequestByFilter(this.filter).subscribe(res => {
      this.pageLength = res.body.length;
      this.loading = false;
      if (res.status == StatusCode.success && res.body.length > 0) {
        res.body.forEach(el => {
          let thc = el as ThcRequestModuleRequest;
          // convert name to standard name
          if (thc.user) {
            thc["operation"] = thc.user.lastName.toUpperCase() + " " + thc.user.firstName[0].toUpperCase() + thc.user.firstName.substring(1).toLowerCase();
          }

          if (thc.approveby) {
            thc["approve_by"] = thc.approveby.lastName.toUpperCase() + " " + thc.approveby.firstName[0].toUpperCase() + thc.approveby.firstName.substring(1).toLowerCase();
          }
        })
        this.dataSourceThcRequest.data = res.body;
      }
    })
  }

  getThcrequestStatuses() {
    this.predataService.getPreDefinedsByCriterial(Criterial.expense_status).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {

        res.body.forEach(status => {
          if (status.ID == Criterial.expense_status_verified) {
            let indexArray = res.body.indexOf(status)
            res.body.splice(indexArray, 1)
          }

          if (this.permission.isDraft && status.ID == Criterial.expense_status_draft) {
            this.selectStatus = status
            this.thcStatusList.push(status)
          } else if (this.permission.isSubmit && status.ID == Criterial.expense_status_submitted) {
            this.selectStatus = status
            this.thcStatusList.push(status)
          } else if (this.permission.isApprove && status.ID == Criterial.expense_status_approved) {
            this.selectStatus = status
            this.thcStatusList.push(status)
          } else if (this.permission.isComplete && status.ID == Criterial.expense_status_completed) {
            this.selectStatus = status
            this.thcStatusList.push(status)
          }

        })

        this.thcrequestStatusList = res.body
        this.thcStatusesReport = res.body
        let pre = new PreData()
        pre.ID = Criterial.allValue
        pre.value = Criterial.all
        this.thcrequestStatusList.unshift(pre)
        this.filterForm.get("thcrequestStatus").setValue(this.thcStatusesReport[0].ID)
      }

    })
  }

  onClick_Create() {
    this.router.navigate(["./thc-form"]);
  }

  onClick_edit(id: number) {
    this.router.navigate(["./thc-form", id])
  }

  onClick_remove(element) {
    let filter = new CriterialFilter()
    filter.CKSNFile = element.CKSNFile.toUpperCase().trim();
    filter.isViewAll = true
    let existList = [];
    this.thcexpenseService.getThcRequestByCKSNFile(filter).subscribe(res => {
      existList = res.body.filter(e => e.CKSNFile == element.CKSNFile)
    })

    let askForConfirmationDialogComponent = AskForConfirmationDialogComponent
    const dialogRef = this.dialog.open(askForConfirmationDialogComponent, {
      width: '270px',
      data: { message: "Are you sure to remove this " + element.CKSNFile + " File?", title: "Remove" }
    });
    dialogRef.afterClosed().subscribe(result => {
      if (result == 1) {
        this.thcexpenseService.removeThceRequest(element.ID).subscribe(res => {
          if (res.status == StatusCode.success) {
            this.onClickUpdateNumOfExist(existList)
            this.matSnackbar.open("Deleted", "success", {
              duration: 2000,
            });

            this.initFilter();
          } else {
            this.matSnackbar.open(res.body[0].toString(), res.status, {
              duration: 2000,
            });
          }
        })
      }
    })
  }

  // get THC Request by File
  onClick_Search(criterial: string) {
    this.filter.CKSNFile = criterial?.toUpperCase().trim();
    this.dataSourceThcRequest.data = [];
    this.selection.clear();
    this.isSearching = true;

    this.thcexpenseService.getThcRequestByCKSNFile(this.filter).subscribe(res => {
      this.isSearching = false;
      this.pageLength = res.body.length;
      if (res.status == StatusCode.success && res.body.length > 0) {
        res.body.forEach(el => {
          let thc = el as ThcRequestModuleRequest;
          // convert name to standard name
          if (thc.user) {
            thc["operation"] = thc.user.lastName.toUpperCase() + " " + thc.user.firstName[0].toUpperCase() + thc.user.firstName.substring(1).toLowerCase();
          }

          if (thc.approveby) {
            thc["approve_by"] = thc.approveby.lastName.toUpperCase() + " " + thc.approveby.firstName[0].toUpperCase() + thc.approveby.firstName.substring(1).toLowerCase();
          }
        })

        this.dataSourceThcRequest.data = res.body;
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
    this.selection.clear();
    const filterValue = (event.target as HTMLInputElement).value.trim();
    this.dataSourceThcRequest.filter = filterValue.toLowerCase();

    if (filterValue === '') {
      this.initFilter();
      return;
    }

    // global search
    this.search$.next(filterValue);
  }

  refreshData(value: string) {
    this.dataSourceThcRequest.filter = value;
    this.initFilter();
    this.selection.clear();
  }

  //==================Print page================
  @HostListener('document:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent): void {
    // Check if Ctrl + P is pressed
    if (event.ctrlKey && (event.key === 'p' || event.key === 'P')) {
      event.preventDefault(); // Prevent the default browser behavior for Ctrl + P (printing)
    }
  }

  // ===============Print THC Request Page==========
  onClick_print(ID: number) {
    this.thcexpenseService.getThcRequestExpenseByID(ID).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        let thcRequest = res.body[0] as ThcRequestModuleRequest;
        thcRequest.thcRequestcontainer = [];
        thcRequest.thcRequestcarrier.forEach(con => {
          if (con.serviceItemID == undefined) {
            thcRequest.thcRequestcontainer.push(con);
            let indexArray = res.body[0].thcRequestcarrier.indexOf(con);
            thcRequest.thcRequestcarrier[indexArray].isActive = 0;
          }
        })

        thcRequest.thcRequestcarrier = thcRequest.thcRequestcarrier.filter(res => res.isActive == 1);
        this.printThcRequestService.onPrintThcRequest(thcRequest);
      }
    })
  }

  // filter thc request
  onFilter() {
    if (this.filter) {
      let fromDate = this.filterForm.value.fromDate;
      let toDate = this.filterForm.value.toDate;
      this.filter.fromDate = this.datePip.formatdate(fromDate, "yyyy-MM-dd");
      this.filter.toDate = this.datePip.formatdate(toDate, "yyyy-MM-dd");
      this.filter.thcrequestStatusID = this.filterForm.value.thcrequestStatus;
      this.dataSourceThcRequest.data = [];
      this.selection.clear();

      this.thcexpenseService.getThcRequestByFilter(this.filter).subscribe(res => {
        this.pageLength = res.body.length;
        if (res.status == StatusCode.success && res.body.length > 0) {
          res.body.forEach(el => {
            let thc = el as ThcRequestModuleRequest;
            // convert name to standard name
            if (thc.user) {
              thc["operation"] = thc.user.lastName.toUpperCase() + " " + thc.user.firstName[0].toUpperCase() + thc.user.firstName.substring(1).toLowerCase();
            }

            if (thc.approveby) {
              thc["approve_by"] = thc.approveby.lastName.toUpperCase() + " " + thc.approveby.firstName[0].toUpperCase() + thc.approveby.firstName.substring(1).toLowerCase();
            }
          })
          this.dataSourceThcRequest.data = res.body;
        }
      })
    }
  }

  // Update Thc Request Exist CKSNFile
  onClickUpdateNumOfExist(ThcList) {
    ThcList.forEach(thc => {
      let numOfExist = ThcList.length - 1
      let ex = { 'ID': thc.ID, 'numOfExist': numOfExist }
      this.thcexpenseService.updateNumOfexistThc(ex).subscribe(res => {
        console.log(res.body);
      })
    });
  }

  onClick_updateThcStatus() {
    this.onLoadingStatus();
    let title = "Are you sure to " + this.thcExpenseStatus + " " + this.selection.selected.length + "?";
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
        const updateStatusPromises = this.selection.selected.map(thcRequest => {
          thcRequest.thcStatusID = this.selectStatus.ID;

          if (thcRequest.thcStatusID == Criterial.expense_status_approved) {
            thcRequest.approveID = this.user.ID;
            thcRequest.approveDate = this.newDate;
          }

          if (thcRequest.thcStatusID == Criterial.expense_status_completed) {
            thcRequest.completeDate = this.newDate;
          }

          thcRequest.modifyDate = this.newDate;
          thcRequest.lastmodify_by = this.user.lastName.toUpperCase() + " " + this.user.firstName[0].toUpperCase() + this.user.firstName.substring(1).toLowerCase();

          // console.log(thcRequest);

          return new Promise<void>((resolve) => {
            try {
              this.thcexpenseService.updateThcRequestStatus(thcRequest).subscribe({
                next: (res) => {
                  if (res.status == StatusCode.success) {
                    return resolve();
                  } else {
                    console.log(res.body);
                    this.matSnackbar.open(res.body[0].toString(), "Close");
                    return resolve();
                  }
                }
              })

            } catch (error) {
              console.log(error);
              this.matSnackbar.open(error, "Close");
              resolve();
            }
          });
        })

        Promise.all(updateStatusPromises).then(async () => {
          this.selection.clear();
          this.initFilter();
        });
      }
    })
  }

  // compar status for display
  onLoadingStatus() {
    let thcStatus = this.selectStatus.value.toLocaleLowerCase()
    if (thcStatus == Criterial.status_draft.toLocaleLowerCase()) {
      this.thcExpenseStatus = Criterial.status_draft
    } else if (thcStatus == Criterial.status_reject.toLocaleLowerCase()) {
      this.thcExpenseStatus = Criterial.status_reject
    } else if (thcStatus == Criterial.status_submitted.toLocaleLowerCase()) {
      this.thcExpenseStatus = Criterial.status_submit
    } else if (thcStatus == Criterial.status_approved.toLocaleLowerCase()) {
      this.thcExpenseStatus = Criterial.status_approve
    } else if (thcStatus == Criterial.status_completed.toLocaleLowerCase()) {
      this.thcExpenseStatus = Criterial.status_complete
    }
  }

  statusClassMap: Record<number, string> = {
    [this.draftStatus]: 'onDraftStatus',
    [this.rejectStatus]: 'onRejectStatus',
    [this.submitStatus]: 'onSubmitStatus',
    [this.approveStatus]: 'onApproveStatus',
    [this.completeStatus]: 'onCompleteStatus'
  };

}
