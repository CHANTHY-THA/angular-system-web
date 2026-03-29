import { Component, OnInit, ViewChild } from '@angular/core';
import { DepartmentModel } from '../../model/department.model';
import { Router } from '@angular/router';
import { StatusCode } from '../../utilities/StatusCode';
import { ComponentUtilities } from '../../utilities/componentUtilities';
import { Criterial } from '../../services/predata/criterial';
import { UserModel } from '../../model/user.model';
import { DepartmentService } from '../../services/department/department.service';
import { MatTableDataSource } from '@angular/material/table';
import { MatTable } from '@angular/material/table';
import { PageEvent } from '@angular/material/paginator';
import { BaseComponent } from '../baseComponent';
import { MatSnackBar } from '@angular/material/snack-bar';
import { PreData } from 'src/app/model/pre.data';
import { PredataService } from 'src/app/services/predata/predata.service';
import { MatSort } from '@angular/material/sort';
import swal from 'sweetalert2';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

declare const $: any;
@Component({
  selector: 'app-department',
  templateUrl: './department.component.html',
  styleUrls: ['./department.component.scss']
})
export class DepartmentComponent extends BaseComponent implements OnInit {
  displayedColumns: String[] = ["Name", "Type", "Status", "CreateDate", "action"];
  public dataSourceDepartment: MatTableDataSource<DepartmentModel> = new MatTableDataSource();
  @ViewChild('tblDepartment', { static: false }) tblDepartment: MatTable<any>;
  @ViewChild(MatSort) sort: MatSort;
  pageLength = 0;
  pageSize = 30;
  pageSizeOptions: number[] = [30, 50, 100];
  pageEvent: PageEvent;
  criterial = '';
  department = new DepartmentModel();
  departmentTypeList: PreData[] = [];
  inviableLoading = false;
  isFocused: boolean = false;
  search$ = new Subject<string>();

  constructor(
    public route: Router,
    private depService: DepartmentService,
    public matSnackbar: MatSnackBar,
    private predataService: PredataService
  ) {
    super(route)
  }

  ngOnInit() {
    this.user = this.session.getLoginSession() as UserModel;
    this.permission = this.user.group.groupPermission.filter(res => res.pageID == Criterial.groupsPageID)[0];
    if (this.permission && this.permission.isView == true) {
      this.initFilter();
      this.onLoadPreData();
      this.initializeGlobalSearch();
      this.inviableLoading = true;
    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  ngAfterViewInit() {
    this.dataSourceDepartment.sort = this.sort;
  }

  initFilter() {
    this.getCountDepartment();
    this.getListDepartment(0, this.pageSize);
  }

  getCountDepartment() {
    this.depService.getCountDepartment().subscribe(res => {
      if (res.status == StatusCode.success) {
        this.pageLength = res.body[0];
      }
    })
  }

  getListDepartment(pageIndex, pageSize) {
    try {
      this.dataSourceDepartment.data = [];
      this.depService.getListDepartment(pageIndex, pageSize).subscribe({
        next: res => {
          this.inviableLoading = false;
          if (res.status == StatusCode.success && res.body.length > 0) {
            this.dataSourceDepartment.data = res.body;
          }
        },
        error: err => {
          if (err.status === 404) {
            console.warn('Endpoint not found');
            this.inviableLoading = false;
            this.matSnackbar.open('Department service is not available', 'Close', {
              horizontalPosition: 'right',
              verticalPosition: 'bottom',
            });
          }
        }
      })
    } catch (error) {
      console.log(error);
      this.inviableLoading = false;
    }
  }

  paginatorEvent(event) {
    let pageIndex = ((event.pageIndex) * event.pageSize);
    this.getListDepartment(pageIndex, event.pageSize);
  }

  initializeGlobalSearch() {
    this.search$
      .pipe(
        debounceTime(400),
        distinctUntilChanged()
      )
      .subscribe(value => {
        this.onClickSearch(value);
      });
  }

  applyFilter(event: any) {
    const filterValue = (event.target as HTMLInputElement).value.trim();
    this.dataSourceDepartment.filter = filterValue.toLowerCase();

    if (filterValue === '') {
      this.initFilter();
      return;
    }

    // global search
    this.search$.next(filterValue);
  }

  refreshData(value: string) {
    this.dataSourceDepartment.data = [];
    this.dataSourceDepartment.filter = value;
    this.initFilter();
  }

  // save department
  addDepartment() {
    this.depService.addDepartment(this.department).subscribe(res => {
      if (res.status == StatusCode.success) {
        $("#modalAdding").modal('toggle');
        this.department = new DepartmentModel();
        // this.dataSourceDepartment.sort = this.sort;
        // this.tblDepartment.renderRows();
        this.getListDepartment(0, this.pageSize);
        this.matSnackbar.open(res.status, res.status, { duration: 3000 });
      } else {
        this.matSnackbar.open(res.body[0].toString(), res.status);
      }
    })
  }

  // edit department
  onClick_edit(dep: DepartmentModel) {
    this.department = JSON.parse(JSON.stringify(dep));
    $("#modalAdding").modal('toggle');
  }

  change(event) {
    this.department.isActive = event.checked;
  }

  // load pre data
  onLoadPreData() {
    this.predataService.getPreDefinedsByCriterial(Criterial.department_type).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.departmentTypeList = res.body;
      }
    });
  }

  // on change format type
  async onChangeType(event: any) {
    let typeID = event.value;
    this.department.departmentType = this.departmentTypeList.filter(type => type.ID == typeID)[0];
  }

  onClickDelete(department: DepartmentModel) {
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
        this.depService.deleteDepartmentByID(department.ID).subscribe(res => {
          if (res.status == StatusCode.success) {
            this.dataSourceDepartment.data.splice(this.dataSourceDepartment.data.indexOf(department), 1);
            this.dataSourceDepartment.sort = this.sort;
            this.tblDepartment.renderRows();
            this.matSnackbar.open(res.status, "success", {
              duration: 3000,
            });
          } else {
            console.log(res.body);
            this.matSnackbar.open(res.body[0].toString(), "Close");
          }
        })
      }
    }).catch(swal.noop);
  }

  onClickSearch(name: string) {
    try {
      this.dataSourceDepartment.data = [];
      this.depService.getDepartmentByName(name).subscribe({
        next: res => {
          this.pageLength = res.body.length;
          if (res.status == StatusCode.success && res.body.length > 0) {
            this.dataSourceDepartment.data = res.body as DepartmentModel[];
          }
        },
        error: err => {
          if (err.status === 404) {
            console.warn('Endpoint not found');
            this.matSnackbar.open('Department service is not available', 'Close', {
              horizontalPosition: 'right',
              verticalPosition: 'bottom',
            });
          }
        }
      })
    } catch (error) {
      console.log(error);
    }
  }
}
