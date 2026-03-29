import { Component, OnInit, ViewChild, AfterViewInit } from '@angular/core';
import { Router, NavigationExtras } from '@angular/router';
import { MatTableDataSource } from '@angular/material/table';
import { MatTable } from '@angular/material/table';
import { MatSort } from '@angular/material/sort';
import { PageEvent } from '@angular/material/paginator';
import { MatSnackBar } from '@angular/material/snack-bar';
import { UserModel } from '../../../model/user.model';
import { UserService } from '../../../services/user/user.service';
import { StatusCode } from '../../../utilities/StatusCode';
import { ComponentUtilities } from '../../../utilities/componentUtilities';
import { Criterial } from '../../../services/predata/criterial';
import { BaseComponent } from '../../baseComponent';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import swal from 'sweetalert2';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

@Component({
  selector: 'app-user',
  templateUrl: './user-home.component.html',
  styleUrls: ['./user-home.component.scss']
})
export class UserHomeComponent extends BaseComponent implements OnInit, AfterViewInit {
  displayedColumns: string[] = ['userName', 'departmentName', 'groupName', "positionName", "officeName", "dateJoined", "expirationDate", "Status", "action"];
  userList: UserModel[] = [];
  public dataSourceUser: MatTableDataSource<UserModel> = new MatTableDataSource();
  @ViewChild('tblUser', { static: false }) tblUser: MatTable<any>
  @ViewChild(MatSort, { static: true }) sort: MatSort;

  pageLength = 0;
  pageSize = 30;
  pageSizeOptions: number[] = [30, 50, 100];
  pageEvent: PageEvent;
  filter: CriterialFilter
  criterial = '';
  loading = false;
  isSearching = false;
  isFocused: boolean = false;
  search$ = new Subject<string>();

  maleProfile = "./assets/img/male-user-profile.png";
  femaleProfile = "./assets/img/female-user-profile.png";

  constructor(
    public router: Router,
    private readonly userService: UserService,
    private readonly matSnackbar: MatSnackBar
  ) {
    super(router)
  }

  ngOnInit() {
    this.user = this.session.getLoginSession() as UserModel;
    this.permission = this.user.group.groupPermission.find(res => res.pageID == Criterial.usersPageID);
    if (this.permission && this.permission.isView == true) {
      this.initFilter();
      this.initializeGlobalSearch();

    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  ngAfterViewInit() {
    this.dataSourceUser.sort = this.sort;
  }

  initFilter() {
    this.filter = new CriterialFilter();
    this.filter.pageIndex = 0;
    this.filter.pageSize = this.pageSize;
    this.setUpPagination();
    this.getListUsers(this.filter);
  }

  setUpPagination() {
    this.userService.getCountUsers().subscribe(res => {
      if (res.status == StatusCode.success) {
        this.pageLength = res.body[0];
      }
    })
  }

  paginatorEvent(event) {
    let pageIndex = ((event.pageIndex) * event.pageSize);
    this.filter.pageIndex = pageIndex;
    this.filter.pageSize = event.pageSize;
    this.getListUsers(this.filter);
  }

  getListUsers(filter: CriterialFilter): void {
    this.loading = true;
    this.userService.getListUsers(filter).subscribe({
      next: (res) => {
        this.loading = false;
        if (res.status === StatusCode.success) {
          res.body.forEach(user => this.mapUserDisplayFields(user));
          this.dataSourceUser.data = res.body;
        }
      },
      error: (err) => {
        this.loading = false;
        console.error('[getListUsers] Failed to load users:', err);
      }
    });
  }

  private mapUserDisplayFields(user: UserModel): void {
    user['userName'] = user.firstName?.[0]?.toUpperCase() + user.firstName?.slice(1).toLowerCase() + ' ' + user.lastName?.toUpperCase();
    user['departmentName'] = user.group?.department?.name;
    user['groupName'] = user.group?.group;
    user['positionName'] = user.position?.value;
    user['officeName'] = user.office?.Name;
  }

  onClick_New() {
    this.router.navigate(["./user-form"]);
  }

  onClick_edit(id: number) {
    this.router.navigate(["./user-form", id]);
  }

  onClick_remove(element: UserModel) {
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
        this.userService.removeUserByID(element.ID).subscribe(res => {
          if (res.status == StatusCode.success) {
            this.dataSourceUser.data.splice(this.dataSourceUser.data.indexOf(element), 1);
            this.dataSourceUser.sort = this.sort;
            this.tblUser.renderRows();
            this.pageLength = this.dataSourceUser.data?.length;
            this.matSnackbar.open(res.status, res.status, {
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

  initializeGlobalSearch() {
    this.search$
      .pipe(
        debounceTime(400),
        distinctUntilChanged()
      )
      .subscribe(value => {
        if (value.trim()) {
          this.onClick_Search(value);
        }
      });
  }

  applyFilter(event: any) {
    const filterValue = (event.target as HTMLInputElement).value.trim().toLowerCase();
    this.dataSourceUser.filter = filterValue;

    if (filterValue === '') {
      this.search$.next('');
      this.initFilter();
      return;
    }

    this.search$.next(event.target.value);
  }

  refreshData(value: string) {
    this.dataSourceUser.data = [];
    this.dataSourceUser.filter = value;
    this.initFilter();
    this.search$.next('');
  }

  onClick_Search(criterial: string): void {
    this.isSearching = true;
    this.userService.getUserByName(criterial?.trim()).subscribe({
      next: (res) => {
        this.isSearching = false;
        if (res.status === StatusCode.success && res.body?.length > 0) {
          res.body.forEach(user => this.mapUserDisplayFields(user));
          this.dataSourceUser.data = res.body;
          this.pageLength = res.body.length;
        } else {
          this.dataSourceUser.data = [];
          this.pageLength = 0;
        }
      },
      error: (err) => {
        this.isSearching = false;
        console.error('[onClick_Search] Search failed for criterial:', criterial, err);
      }
    });
  }

  // reset user password
  onClick_resetPassword(user) {
    let isEdit = "1"
    let ID = user.ID
    let body = JSON.stringify({ "ID": ID, "isEdit": isEdit })
    let navigationExtra: NavigationExtras = {
      queryParams: {
        "update": body
      }
    }
    this.router.navigate(["./reset_password"], navigationExtra)
  }

}
