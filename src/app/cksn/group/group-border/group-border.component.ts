import { Component, OnInit, ViewChild } from '@angular/core';
import { PageEvent } from '@angular/material/paginator';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTable, MatTableDataSource } from '@angular/material/table';
import { Router } from '@angular/router';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { GroupBorderModel } from 'src/app/model/group-border.model';
import { PreData } from 'src/app/model/pre.data';
import { UserModel } from 'src/app/model/user.model';
import { GroupBorderService } from 'src/app/services/group/group-border.service';
import { Criterial } from 'src/app/services/predata/criterial';
import { PredataService } from 'src/app/services/predata/predata.service';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { BaseComponent } from '../../baseComponent';
import { GroupBorderTypeModel } from 'src/app/model/group-border-type.model';
import swal from 'sweetalert2';
import { MatSort } from '@angular/material/sort';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged, takeUntil } from 'rxjs/operators';

declare const $: any;
@Component({
  selector: 'app-group-border',
  templateUrl: './group-border.component.html',
  styleUrls: ['./group-border.component.scss']
})
export class GroupBorderComponent extends BaseComponent implements OnInit {
  displayedColumns: string[] = ["Name", "Status", "CreateDate", "action"];
  public dataSourceGroupBorder: MatTableDataSource<GroupBorderModel> = new MatTableDataSource();
  @ViewChild('tblGroupBorder', { static: false }) tblGroupBorder: MatTable<any>
  @ViewChild(MatSort) sort: MatSort;

  pageLength = 0;
  pageSize = 30;
  pageSizeOptions: number[] = [30, 50, 100];
  pageEvent: PageEvent;
  criterial = '';
  groupBorder = new GroupBorderModel();
  borderList: PreData[] = [];
  filter = new CriterialFilter();
  borderType: any = [];
  loading = false;
  isFocused: boolean = false;
  isSearching = false;
  search$ = new Subject<string>();
  private readonly destroy$ = new Subject<void>();

  constructor(
    private readonly route: Router,
    private readonly groupBorderService: GroupBorderService,
    private readonly matSnackbar: MatSnackBar,
    private readonly predataService: PredataService,
  ) {
    super(route)
  }

  ngOnInit(): void {
    this.user = this.session.getLoginSession() as UserModel;
    this.permission = this.user.group.groupPermission.find(res => res.pageID == Criterial.groupBorderID);
    if (this.permission?.isView) {
      this.onLoadPreData();
      this.initFilter();
      this.initializeGlobalSearch();

    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }

    $('#modalAdding').on('hidden.bs.modal', () => {
      this.groupBorder = new GroupBorderModel();
      this.borderType = [];
    });
  }

  initFilter() {
    this.filter.pageIndex = 0;
    this.filter.pageSize = this.pageSize;
    this.getGroupBorderList();
  }

  getGroupBorderList() {
    this.dataSourceGroupBorder.data = [];
    this.loading = true;

    this.groupBorderService.getGroupBorderList(this.filter).subscribe({
      next: res => {
        this.loading = false;
        this.pageLength = res.body.length;

        if (res.status == StatusCode.success && res.body.length > 0) {
          this.dataSourceGroupBorder.data = res.body;
        }
      },
      error: err => {
        this.loading = false;
        console.error('Error loading getGroupBorderList:', err);
      }
    });
  }

  paginatorEvent(event) {
    let pageIndex = ((event.pageIndex) * event.pageSize);
    this.filter.pageIndex = pageIndex;
    this.getGroupBorderList();
  }

  // save group border
  addGroupBorder() {
    this.getBorderTypeSelected();
    this.groupBorderService.addGroupBorder(this.groupBorder).subscribe(res => {
      if (res.status == StatusCode.success) {
        $("#modalAdding").modal('toggle');
        this.groupBorder = new GroupBorderModel();
        this.borderType = [];
        this.initFilter();
        this.matSnackbar.open(res.status, res.status, { duration: 3000 });
      } else {
        this.matSnackbar.open(res.body[0].toString(), res.status, { duration: 4000 });
      }
    })
  }

  getBorderTypeSelected() {
    let listClientTypeSelected: any[] = this.borderType;
    if (this.groupBorder.borderType.length > 0) {
      // #1 function append list 
      listClientTypeSelected.forEach(typeSelected => {
        // data found existing customer type
        // find record in customer type ID
        let filterData = this.groupBorder.borderType.filter(res => res.predataID == typeSelected)
        if (filterData.length > 0) {
          // get only none duplicate
          let filterData2 = listClientTypeSelected.filter(res => res = !filterData[0].predataID)
          if (filterData2.length > 0) {
            let customerType = new GroupBorderTypeModel();
            customerType.predataID = typeSelected;
            this.groupBorder.borderType.push(customerType);
          }
        }
        // if new record
        else {
          // prevent invalid data 
          let isExistingData = this.groupBorder.borderType.filter(res => res.predataID == typeSelected)
          if (isExistingData.length == 0) {
            let customerType = new GroupBorderTypeModel();
            customerType.predataID = typeSelected;
            this.groupBorder.borderType.push(customerType);
          }
        }
      })

      //#2 set isActive to zero 
      this.groupBorder.borderType.forEach(rs => { rs.isActive = 0 })
      // loop find record that still active by set isActive to 1
      listClientTypeSelected.forEach(typeSelected => {
        this.groupBorder.borderType.filter(f => f.predataID == typeSelected)[0].isActive = 1;
      })

    } else {
      // add new 
      listClientTypeSelected.forEach(res => {
        let borderType = new GroupBorderTypeModel();
        borderType.isActive = 1;
        borderType.predataID = res;
        this.groupBorder.borderType.push(borderType);
      })
    }
  }

  // edit group border
  onClick_edit(groupBorder: GroupBorderModel) {
    let borderType = [];
    groupBorder.borderType.forEach(res => {
      if (res.isActive == 1) {
        borderType.push(res.predataID);
      }
    })
    this.borderType = borderType;
    this.groupBorder = JSON.parse(JSON.stringify(groupBorder));
    $("#modalAdding").modal('toggle');
  }

  change(event) {
    this.groupBorder.isActive = event.checked;
  }

  // load pre data
  onLoadPreData() {
    this.predataService.getPreDefinedsByCriterial(Criterial.border).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.borderList = res.body;
      }
    });
  }

  onClick_delete(element: GroupBorderModel) {
    swal({
      title: "Are you sure to delete ?",
      text: "You won't be able to revert this!",
      type: 'warning',
      showCancelButton: true,
      confirmButtonClass: 'btn btn-info',
      cancelButtonClass: 'btn btn-default ml-3',
      confirmButtonText: 'Yes',
      buttonsStyling: false
    }).then((result) => {
      if (result.value) {
        this.groupBorderService.deleteGroupBorderByID(element.ID).subscribe(res => {
          if (res.status == StatusCode.success) {
            this.dataSourceGroupBorder.data.splice(this.dataSourceGroupBorder.data.indexOf(element), 1);
            this.dataSourceGroupBorder.sort = this.sort;
            this.tblGroupBorder.renderRows();
            this.matSnackbar.open(res.status, res.status, {
              duration: 3000,
            });

          } else {
            this.matSnackbar.open(res.body[0].toString(), res.status);
          }
        })
      }
    })
  }

  initializeGlobalSearch() {
    this.search$
      .pipe(debounceTime(400), distinctUntilChanged(), takeUntil(this.destroy$))
      .subscribe({ next: value => this.onClick_Search(value) });
  }

  applyFilter(event: any) {
    const filterValue = (event.target as HTMLInputElement).value.trim();
    this.dataSourceGroupBorder.filter = filterValue.toLowerCase();

    if (filterValue === '') {
      this.initFilter();
      return;
    }

    // global search
    this.search$.next(filterValue);
  }

  refreshData(value: string) {
    this.dataSourceGroupBorder.data = [];
    this.dataSourceGroupBorder.filter = value;
    this.initFilter();
  }

  onClick_Search(criterial: string) {
    this.isSearching = true;
    this.pageLength = 0;
    this.dataSourceGroupBorder.data = [];
    this.filter.criterial = criterial == null ? '' : criterial.toUpperCase().trim();

    this.groupBorderService.getGroupBorderByName(this.filter).subscribe({
      next: res => {
        this.isSearching = false;
        this.pageLength = res.body?.length;

        if (res.status == StatusCode.success && res.body.length > 0) {
          this.dataSourceGroupBorder.data = res.body;
        }
      },
      error: (err: any) => {
        this.isSearching = false;
        console.error('Error searching group border', err);
        this.matSnackbar.open('Failed to search group border.', 'Close', { duration: 4000 });
      }
    });
  }

}
