import { Component, OnInit, ViewChild } from '@angular/core';
import { AskForConfirmationDialogComponent } from '../../ask-for-confirmation-dialog/ask-for-confirmation-dialog.component';
import { TruckModel } from '../../../model/truck.model';
import { StatusCode } from '../../../utilities/StatusCode';
import { Router } from '@angular/router';
import { ComponentUtilities } from '../../../utilities/componentUtilities';
import { Criterial } from '../../../services/predata/criterial';
import { UserModel } from '../../../model/user.model';
import { MatTableDataSource } from '@angular/material/table';
import { MatTable } from '@angular/material/table';
import { MatSort } from '@angular/material/sort';
import { PageEvent } from '@angular/material/paginator';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatDialog } from '@angular/material/dialog';
import { BaseComponent } from '../../baseComponent';
import { TruckService } from '../../../services/truck/truck.service';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';

@Component({
  selector: 'app-truck',
  templateUrl: './truck.component.html',
  styleUrls: ['./truck.component.scss']
})
export class TruckComponent extends BaseComponent implements OnInit {
  displayedColumns: String[] = ["plateNo", "model", "weight", "created", "action"];
  public dataSourceTruck: MatTableDataSource<TruckModel> = new MatTableDataSource();
  @ViewChild('tblTruck', { static: false }) tblTruck: MatTable<any>;
  @ViewChild(MatSort, { static: false }) sort: MatSort;

  truck: TruckModel;
  pageLength = 0;
  pageSize = 30;
  pageSizeOptions: number[] = [30, 50, 100];
  pageEvent: PageEvent;
  criterial = '';
  inviableLoading = true;
  isFocused: boolean = false;
  filter: CriterialFilter = new CriterialFilter();

  constructor(public route: Router,
    private truckService: TruckService,
    private dialog: MatDialog,
    private matSnackbar: MatSnackBar) {
    super(route)
  }

  ngOnInit() {
    let user = this.session.getLoginSession() as UserModel;
    this.permission = user.group.groupPermission.filter(res => res.pageID == Criterial.truckSummary)[0];
    if (this.permission && this.permission.isView == true) {
      this.initFilter();
      this.inviableLoading = false;
    }
    else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  ngAfterViewInit(): void {
    this.dataSourceTruck.sort = this.sort;
  }

  initFilter() {
    this.filter.pageIndex = 0;
    this.filter.pageSize = this.pageSize;
    this.getCountPort();
    this.getListTrucks(this.filter);
  }

  getCountPort() {
    this.truckService.getCountTrucks().subscribe(res => {
      if (res.status == StatusCode.success) {
        this.pageLength = res.body[0];
      }
    })
  }

  getListTrucks(filter: CriterialFilter) {
    this.dataSourceTruck.data = [];
    this.truckService.getTruckList(filter).subscribe(res => {
      this.inviableLoading = true;
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.dataSourceTruck.data = res.body;
      }
    })
  }

  paginatorEvent(event) {
    let pageIndex = ((event.pageIndex) * event.pageSize);
    this.filter.pageIndex = pageIndex;
    this.filter.pageSize = event.pageSize;
    this.getListTrucks(this.filter);
  }

  refreshData(value: string) {
    this.dataSourceTruck.data = [];
    this.dataSourceTruck.filter = value;
    this.initFilter();
  }

  applyFilter(filterValue: string) {
    this.dataSourceTruck.filter = filterValue;
    if (filterValue === '') {
      this.initFilter();
      return;
    }

    setTimeout(() => {
      this.onClick_Search();
    }, 500);
  }

  onClick_New() {
    this.route.navigate(["/truck-form"]);
  }

  onClick_edit(id: number) {
    this.route.navigate(["/truck-form", id]);
  }

  onClick_remove(element: TruckModel) {
    const dialogRef = this.dialog.open(AskForConfirmationDialogComponent, {
      width: '270px',
      data: { message: "Are you sure ?", title: "Remove" }
    });
    dialogRef.afterClosed().subscribe(result => {
      if (result == 1) {
        this.truckService.removeTruck(element.ID).subscribe(res => {
          if (res.status == StatusCode.success) {
            this.dataSourceTruck.data.splice(this.dataSourceTruck.data.indexOf(element), 1)
            this.tblTruck.renderRows();
            this.dataSourceTruck.sort = this.sort;
            this.matSnackbar.open(res.body[0].toString(), res.status, {
              duration: 3000,
            });
          } else {
            console.log(res.body);
            this.matSnackbar.open(res.body[0].toString(), "Close");
          }
        })
      }
    });
  }

  onClick_Search() {
    this.truckService.getTruckByPlateNo(this.criterial.trim()).subscribe(res => {
      this.dataSourceTruck.data = [];
      this.pageLength = res.body.length;
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.dataSourceTruck.data = res.body;
      }
    })
  }

}
