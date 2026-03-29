import { Component, OnInit, ViewChild, AfterViewInit, } from '@angular/core';
import { MatTableDataSource } from '@angular/material/table';
import { MatTable } from '@angular/material/table';
import { PageEvent } from '@angular/material/paginator';
import { GroupModel } from '../../model/group.model';
import { GroupService } from '../../services/group/group.service';
import { StatusCode } from '../../utilities/StatusCode';
import { Router } from '@angular/router';
import { Criterial } from '../../services/predata/criterial';
import { UserModel } from '../../model/user.model';
import { ComponentUtilities } from '../../utilities/componentUtilities';
import { BaseComponent } from '../baseComponent';
import { MatSort } from '@angular/material/sort';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { MatSnackBar } from '@angular/material/snack-bar';
import swal from 'sweetalert2';

@Component({
  selector: 'app-group',
  templateUrl: './group.component.html',
  styleUrls: ['./group.component.scss']
})
export class GroupComponent extends BaseComponent implements OnInit, AfterViewInit {
  displayedColumns: String[] = ["group", "status", "created", "modifyDate", "modifyBy","action"];
  public dataSourceGroup: MatTableDataSource<GroupModel> = new MatTableDataSource();
  @ViewChild('tblGroup', { static: false }) tblGroup: MatTable<any>;
  @ViewChild(MatSort, { static: false }) sort: MatSort;

  group: GroupModel;
  pageLength = 0;
  pageSize = 30;
  pageSizeOptions: number[] = [30, 50, 100];
  pageEvent: PageEvent;
  criterial = '';
  loading = false;
  isSearching = false;
  isFocused: boolean = false;
  search$ = new Subject<string>();

  constructor(
    public route: Router,
    private readonly groupService: GroupService,
    private readonly matSnackbar: MatSnackBar,
  ) {
    super(route)
  }

  ngOnInit() {
    this.user = this.session.getLoginSession() as UserModel;
    this.permission = this.user.group.groupPermission.find(res => res.pageID == Criterial.groupsPageID);
    if (this.permission && this.permission.isView == true) {
      this.initFilter();
      this.initializeGlobalSearch();
    }
    else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  initFilter() {
    this.getCountGroup();
    this.getListGroups(0, this.pageSize);
  }

  ngAfterViewInit() {
    this.dataSourceGroup.sort = this.sort;
  }

  getCountGroup() {
    this.groupService.getCountGroups().subscribe(res => {
      if (res.status == StatusCode.success) {
        this.pageLength = res.body[0];
      }
    })
  }

  getListGroups(pageIndex: number, pageSize: number) {
    this.loading = true;
    this.dataSourceGroup.data = [];
    this.groupService.getListGroup(pageIndex, pageSize).subscribe(res => {
      this.loading = false;
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.dataSourceGroup.data = res.body as GroupModel[];
      }
    })
  }

  paginatorEvent(event) {
    let pageIndex = ((event.pageIndex) * event.pageSize);
    this.getListGroups(pageIndex, event.pageSize);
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
    this.dataSourceGroup.filter = filterValue.toLowerCase();

    if (filterValue === '') {
      this.initFilter();
      return;
    }

    // global search
    this.search$.next(filterValue);
  }

  refreshData(value: string) {
    this.dataSourceGroup.data = [];
    this.dataSourceGroup.filter = value;
    this.initFilter();
  }

  onClick_New() {
    this.route.navigate(["/group-form"]);
  }

  onClick_edit(ID: number) {
    this.route.navigate(["group-form", ID]);
  }

  openAddGroupDialog(group: GroupModel) {
    // this.dialog
    //        .open(AddGroupDialogComponent,{data:group,height: '700px',width: '700px',})
    //        .componentInstance.onAddGroup.subscribe(rs=>{
    //            this.dialog.closeAll();
    //            this.getCountGroup();
    //            this.getListGroups(0,50)
    //        })
  }

  onClickSearch(name: string) {
    this.isSearching = true;
    this.dataSourceGroup.data = [];
    this.groupService.getGroupByName(name).subscribe({
      next: res => {
        this.isSearching = false;
        this.pageLength = res.body.length;
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.dataSourceGroup.data = res.body as GroupModel[];
        }
      },
      error: () => {
        this.isSearching = false;
        this.matSnackbar.open('Failed to search. Please try again.', 'Close', { duration: 4000 });
      }
    });
  }

  onClickDelete(group: GroupModel) {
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
        this.groupService.deleteGroup(group.ID).subscribe(res => {
          if (res.status == StatusCode.success) {
            this.dataSourceGroup.data.splice(this.dataSourceGroup.data.indexOf(group), 1);
            this.dataSourceGroup.sort = this.sort;
            this.tblGroup.renderRows();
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

}
