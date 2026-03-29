import { Component, OnInit, ViewChild } from '@angular/core';
import { BaseComponent } from '../../baseComponent';
import { UserModel } from 'src/app/model/user.model';
import { Criterial } from 'src/app/services/predata/criterial';
import { Router } from '@angular/router';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';
import { MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatTableDataSource, MatTable } from '@angular/material/table';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { DieselLocationService } from 'src/app/services/diesel-location/diesel_location.service';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { DieselLocationModel } from 'src/app/model/diesel_location.model';
import { MatSort } from '@angular/material/sort';
import swal from 'sweetalert2';
import { MatSnackBar } from '@angular/material/snack-bar';

@Component({
  selector: 'app-diesel-location',
  templateUrl: './diesel-location.component.html',
  styleUrls: ['./diesel-location.component.scss']
})
export class DieselLocationComponent extends BaseComponent implements OnInit {
  displayedColumns: string[] = ["border", "location", "litter", "modify_by", "createdDate", "action"];
  public dataSourceDieselLocation: MatTableDataSource<DieselLocationModel> = new MatTableDataSource();
  @ViewChild('tblDieselLocation', { static: false }) tblDieselLocation: MatTable<any>;
  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;

  pageLength = 0;
  pageSize = 30;
  pageSizeOptions: number[] = [30, 50, 100];
  pageEvent: PageEvent;
  filter: CriterialFilter
  criterial = '';
  inviableLoading = true;

  constructor(
    public router: Router,
    private matSnackbar: MatSnackBar,
    private readonly dieselLocationService: DieselLocationService
  ) { super(router) }

  ngOnInit(): void {
    let user = this.session.getLoginSession() as UserModel;
    this.permission = user.group.groupPermission.filter(res => res.pageID == Criterial.dieselLocationID)[0];
    if (this.permission && this.permission.isView == true) {
      this.initFilter();
    }
    else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  ngAfterViewInit() {
    this.dataSourceDieselLocation.sort = this.sort;
  }

  initFilter() {
    this.filter = new CriterialFilter();
    this.filter.pageIndex = 0;
    this.filter.pageSize = this.pageSize;
    this.getDieselLocationList(this.filter);
    this.setUpPagination();
  }

  setUpPagination() {
    this.dieselLocationService.getCountDieselLocation().subscribe(res => {
      if (res.status == StatusCode.success) {
        this.pageLength = res.body[0];
      }
    });
  }

  paginatorEvent(event) {
    let pageIndex = ((event.pageIndex) * event.pageSize);
    this.filter.pageIndex = pageIndex;
    this.filter.pageSize = event.pageSize;
    this.getDieselLocationList(this.filter);

  }

  getDieselLocationList(filter: CriterialFilter) {
    this.inviableLoading = false;
    this.dieselLocationService.getDieselLocationList(filter).subscribe(res => {
      this.dataSourceDieselLocation.data = [];
      this.inviableLoading = true;
      if (res.status == StatusCode.success) {
        this.dataSourceDieselLocation.data = res.body;
      }
    });
  }

  onClick_new() {
    this.router.navigate(['/diesel-location-form']);
  }

  onClick_Edit(id: number) {
    this.router.navigate(['/diesel-location-form', id]);
  }

  onClick_remove(element: DieselLocationModel) {
    swal({
      title: "Are you sure to delete ?",
      text: "You won't be able to revert this!",
      type: 'warning',
      showCancelButton: true,
      confirmButtonClass: 'btn btn-info',
      cancelButtonClass: 'btn btn-default',
      confirmButtonText: 'Yes',
      buttonsStyling: false
    }).then((result) => {
      if (result.value) {
        this.dieselLocationService.deleteDieselLocationByID(element.ID).subscribe(res => {
          if (res.status == StatusCode.success) {
            this.dataSourceDieselLocation.data.splice(this.dataSourceDieselLocation.data.indexOf(element), 1);
            this.dataSourceDieselLocation.sort = this.sort;
            this.tblDieselLocation.renderRows();
            this.matSnackbar.open(res.status, "success", { duration: 3000 });
          } else {
            this.matSnackbar.open(res.body[0].toString(), res.status, {
              duration: 3000,
            });
          }
        });
      }
    });
  }

  refreshData(event: string) {
    this.criterial = '';
    this.applyFilter(event);
    this.initFilter();
  }

  applyFilter(value: string) {
    this.dataSourceDieselLocation.filter = value;
  }

  onClick_Search() {
    if (this.criterial) {
      this.dieselLocationService.getDieselLocationByFilter(this.criterial).subscribe(res => {
        this.dataSourceDieselLocation.data = [];
        this.pageLength = res.body.length;
        if (res.status == StatusCode.success) {
          this.dataSourceDieselLocation.data = res.body;
          console.log(res.body);
        }
      });
    }
  }

}
