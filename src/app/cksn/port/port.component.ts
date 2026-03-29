import { Component, OnInit, ViewChild } from '@angular/core';
import { NavigationExtras, Router } from '@angular/router';
import { PortModel } from 'src/app/model/port.model';
import { StatusCode } from '../../utilities/StatusCode';
import { Criterial } from '../../services/predata/criterial';
import { ComponentUtilities } from '../../utilities/componentUtilities';
import { PortService } from '../../services/port/port.service';
import { MatTableDataSource } from '@angular/material/table';
import { MatTable } from '@angular/material/table';
import { PageEvent } from '@angular/material/paginator';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatDialog } from '@angular/material/dialog';
import { UserModel } from '../../model/user.model';
import { BaseComponent } from '../baseComponent';
import { AskForConfirmationDialogComponent } from '../ask-for-confirmation-dialog/ask-for-confirmation-dialog.component';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { Subject } from 'rxjs';

@Component({
  selector: 'app-port',
  templateUrl: './port.component.html',
  styleUrls: ['./port.component.scss']
})
export class PortComponent extends BaseComponent implements OnInit {
  displayedColumns: String[] = ["Port", "Code", "Country", "action"];
  public dataSourcePort: MatTableDataSource<PortModel> = new MatTableDataSource();
  @ViewChild('tblPort', { static: false }) tblPort: MatTable<any>;
  port: PortModel;
  pageLength = 0;
  pageSize = 30;
  pageSizeOptions: number[] = [30, 50, 100];
  pageEvent: PageEvent;
  criterial = '';
  inviableLoading = true;
  isFocused: boolean = false;
  search$ = new Subject<string>();

  constructor(public route: Router,
    private portService: PortService,
    private dialog: MatDialog,
    private matSnackbar: MatSnackBar) {
    super(route)
  }

  ngOnInit() {
    let user = this.session.getLoginSession() as UserModel;
    this.permission = user.group.groupPermission.filter(res => res.pageID == Criterial.portSummary)[0];
    if (this.permission && this.permission.isView) {
      this.initFilter();
      this.initializeGlobalSearch();
      this.inviableLoading = false;
    }
    else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  initFilter() {
    let pageIndex = 0;
    let pageSize = this.pageSize;

    this.getListPorts(pageIndex, pageSize);
    this.getCountPort();
  }

  getCountPort() {
    this.portService.getCountPorts().subscribe(res => {
      if (res.status == StatusCode.success) {
        this.pageLength = res.body[0];
      }
    })
  }

  paginatorEvent(event) {
    let pageIndex = ((event.pageIndex) * event.pageSize);
    this.getListPorts(pageIndex, event.pageSize);
  }

  getListPorts(pageIndex: number, pageSize: number) {
    this.dataSourcePort.data = [];
    this.portService.getPortListWithSize(pageIndex, pageSize).subscribe(res => {
      this.inviableLoading = true;
      if (res.status == StatusCode.success && res.body.length > 0) {
        res.body.forEach(port => {
          port.port = port.port ? port.port.toUpperCase() : port.port;
          port.code = port.code ? port.code.toUpperCase() : port.code;
        })
        this.dataSourcePort.data = res.body;
      }
    })
  }

  onClick_New() {
    // let newGroup = new GroupModel()
    // this.openAddGroupDialog(newGroup)
    let body = JSON.stringify({ "isEdit": 0 })
    let navigationExtra: NavigationExtras = {
      queryParams: {
        "element": body
      }
    }
    this.route.navigate(["/port-form"], navigationExtra);
  }

  onClick_edit(port: PortModel) {
    // this.openAddGroupDialog(group)
    let body = JSON.stringify({ "isEdit": 1, "data": port })
    let navigationExtra: NavigationExtras = {
      queryParams: {
        "element": body
      }
    }
    this.route.navigate(["/port-form"], navigationExtra);
  }

  onClick_remove(element: PortModel) {
    const dialogRef = this.dialog.open(AskForConfirmationDialogComponent, {
      width: '270px',
      data: { message: "Are you sure ?", title: "Remove" }
    });
    dialogRef.afterClosed().subscribe(result => {
      if (result == 1) {
        element.isActive = 0
        this.portService.addPort(element).subscribe(res => {
          if (res.status == StatusCode.success) {
            this.dataSourcePort.data.splice(this.dataSourcePort.data.indexOf(element), 1)
            this.tblPort.renderRows();
            this.matSnackbar.open(res.body[0].toString(), res.status, {
              duration: 2000,
            });

            this.router.navigate(["/port"])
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
    this.dataSourcePort.filter = filterValue.toLowerCase();

    if (filterValue === '') {
      this.initFilter();
      return;
    }

    // global search
    this.search$.next(filterValue);
  }

  refreshData(value: string) {
    this.dataSourcePort.filter = value;
    this.initFilter();
  }

  onClick_Search(criterial: string) {
    this.portService.getPortByName(criterial).subscribe(res => {
      this.dataSourcePort.data = [];
      this.pageLength = res.body?.length;
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.dataSourcePort.data = res.body;
      }
    })
  }

}
