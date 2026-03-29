import { Component, OnInit, ViewChild } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatSort } from '@angular/material/sort';
import { MatTable, MatTableDataSource } from '@angular/material/table';
import { NavigationExtras, Router } from '@angular/router';
import { AskForConfirmationDialogComponent } from 'src/app/cksn/ask-for-confirmation-dialog/ask-for-confirmation-dialog.component';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { Permission } from 'src/app/model/permission.model';
import { ThcPreDataModule } from 'src/app/model/thcpredata.model';
import { UserModel } from 'src/app/model/user.model';
import { Criterial } from 'src/app/services/predata/criterial';
import { ThcPredataService } from 'src/app/services/thcrequest_expense/thcpredata.service';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { SessionManagement } from 'src/app/utilities/session_management';

@Component({
  selector: 'app-carrier-thc-predata',
  templateUrl: './carrier-thc-predata.component.html',
  styleUrls: ['./carrier-thc-predata.component.css']
})
export class CarrierThcPredataComponent implements OnInit {

  displayedColumns: string[] = ["Carrier", "CreatedDate", "modifyDate", "lastmodify_by", "Action"];
  public dataSourceThcPredata: MatTableDataSource<ThcPreDataModule> = new MatTableDataSource() // data source
  @ViewChild('tblThcPredata', { static: false }) tblThcPredata: MatTable<any>
  @ViewChild(MatSort, { static: false }) sort: MatSort;

  pageLength = 0;
  pageSize;
  pageSizeOptions: number[] = [50, 100, 300];
  criterial = '';
  inviableLoading = true;
  filter: CriterialFilter
  permission: Permission
  session: SessionManagement = new SessionManagement()

  constructor(
    private thcpredataService: ThcPredataService,
    private datePip: DateFormatPipe,
    public router: Router,
    private dialog: MatDialog,
    private matSnackbar: MatSnackBar

  ) { }

  ngOnInit(): void {
    let user = this.session.getLoginSession() as UserModel
    this.permission = user.group.groupPermission.filter(res => res.pageID == Criterial.thcPredata)[0]

    if (this.permission && this.permission.isView == true) {
      this.initFilter()
      this.setUpPagin()
    }
  }

  initFilter() {
    this.filter = new CriterialFilter()
    this.filter.pageIndex = 0
    this.filter.pageSize = 50
    this.filter.isViewAll = this.permission.isViewAll
    this.getThcPredataList(this.filter)
  }

  setUpPagin() {
    this.thcpredataService.getCountThcPredata(this.filter).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.pageLength = res.body[0]
      }
    })
  }

  paginatorEvent(event) {
    let pageIndex = ((event.pageIndex) * event.pageSize)
    this.filter.pageIndex = pageIndex
    this.filter.pageSize = event.pageSize
    this.filter.userID = parseInt(this.session.getUID());
    this.filter.isViewAll = this.permission.isViewAll
    this.getThcPredataList(this.filter)
  }

  //get THC pre data list
  getThcPredataList(filter: CriterialFilter) {
    this.inviableLoading = false;
    this.dataSourceThcPredata.data = [];
    this.thcpredataService.getThcPredataList(filter).subscribe(res => {
      this.inviableLoading = true;
      if (res.status == StatusCode.success && res.body.length > 0) {
        res.body.forEach(thcpredata => {
          if (thcpredata.createdDate != null) {
            thcpredata.createdDate = this.datePip.formatdate(thcpredata.createdDate, "dd-MMM-yyyy hh:mm aa")
          }

          if (thcpredata.modifyDate != null) {
            thcpredata.modifyDate = this.datePip.formatdate(thcpredata.modifyDate, "dd-MMM-yyyy hh:mm aa")
          }

          // if (thcpredata.operationID) {
          //   thcpredata.lastName = thcpredata.user.lastName.toUpperCase()
          //   thcpredata.firstName = thcpredata.user.firstName[0].toUpperCase() + thcpredata.user.firstName.substr(1).toLowerCase()
          // }
        })

        this.dataSourceThcPredata.data = res.body;
      }
    });

  }

  applyFilter(value) {
    this.dataSourceThcPredata.filter = value

    if (value == "") {
      this.setUpPagin()
      this.initFilter()
    }
  }

  // =============Refresh data=============
  refreshData(event) {
    this.dataSourceThcPredata.data = [];
    this.initFilter();
    this.applyFilter(event);
    this.setUpPagin();
  }

  // THC pre data by carrier name
  onClick_Search(criterial: any) {
    this.thcpredataService.getThcPredataByName(criterial).subscribe(res => {
      this.dataSourceThcPredata.data = [];
      this.pageLength = res.body.length;
      if (res.status == StatusCode.success) {
        res.body.forEach(thcpredata => {
          if (thcpredata.createdDate != null) {
            thcpredata.createdDate = this.datePip.formatdate(thcpredata.createdDate, "dd-MMM-yyyy hh:mm aa")
          }

          if (thcpredata.modifyDate != null) {
            thcpredata.modifyDate = this.datePip.formatdate(thcpredata.modifyDate, "dd-MMM-yyyy hh:mm aa")
          }

          // if (thcpredata.operationID) {
          //   thcpredata.lastName = thcpredata.user.lastName.toUpperCase()
          //   thcpredata.firstName = thcpredata.user.firstName[0].toUpperCase() + thcpredata.user.firstName.substr(1).toLowerCase()
          // }
        })

        this.dataSourceThcPredata.data = res.body;

      }
    })
  }

  // on click edit thc pre data
  onClick_edit(element) {
    let isEdit = "1"
    let ID = element.ID
    let body = JSON.stringify({ "ID": btoa(ID), "isEdit": btoa(isEdit) })
    let navigationExtra: NavigationExtras = {
      queryParams: {
        "element": body
      }
    }
    this.router.navigate(["./thc-predata-form"], navigationExtra)
  }

  onClick_remove(element) {
    let askForConfirmationDialogComponent = AskForConfirmationDialogComponent
    const dialogRef = this.dialog.open(askForConfirmationDialogComponent, {
      width: '270px',
      data: { message: "Are you sure to remove this predata", title: "Remove" }
    });
    dialogRef.afterClosed().subscribe(result => {
      if (result == 1) {
        this.thcpredataService.removeThcePredata(element.ID).subscribe(res => {
          if (res.status == StatusCode.success) {
            this.matSnackbar.open("Deleted", "success", {
              duration: 2000,
            });

            this.initFilter()
            this.setUpPagin()

          } else {
            this.matSnackbar.open(res.body[0].toString(), res.status, {
              duration: 2000,
            });
          }
        })
      }
    })
  }

}
