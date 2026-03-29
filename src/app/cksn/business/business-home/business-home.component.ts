import { Component, OnInit, ViewChild } from '@angular/core';
import { BusinessPartnerModel } from '../../../model/businesspartner.model';
import { MatTableDataSource } from '@angular/material/table';
import { MatTable } from '@angular/material/table';
import { PageEvent } from '@angular/material/paginator';
import { MatSnackBar } from '@angular/material/snack-bar';
import { CriterialFilter } from '../../../model/filter/criterialFilter';
import { Router } from '@angular/router';
import { BusinessPartnerService } from '../../../services/business/business-partner.service';
import { StatusCode } from '../../../utilities/StatusCode';
import { Criterial } from '../../../services/predata/criterial';
import { UserModel } from '../../../model/user.model';
import { ComponentUtilities } from '../../../utilities/componentUtilities';
import { BaseComponent } from '../../baseComponent';
import { AskForConfirmationDialogComponent } from '../../ask-for-confirmation-dialog/ask-for-confirmation-dialog.component';
import { MatDialog } from '@angular/material/dialog';
import { MatSort } from '@angular/material/sort';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { Subject } from 'rxjs';

@Component({
  selector: 'app-business-home',
  templateUrl: './business-home.component.html',
  styleUrls: ['./business-home.component.scss']
})
export class BusinessHomeComponent extends BaseComponent implements OnInit {
  displayedColumns: string[] = ["NAME", 'COMPANY', "EMAIL", 'TELEPHONE', "ADDRESS", "Status", "CreatedDate", "action"];
  businessPartnerList: BusinessPartnerModel[] = [];
  public dataSourceBusinessPartner: MatTableDataSource<BusinessPartnerModel> = new MatTableDataSource();
  @ViewChild('tblBusinessPartner', { static: false }) tblBusinessPartner: MatTable<any>
  @ViewChild(MatSort) sort: MatSort;

  pageLength = 0;
  pageSize = 30;
  pageSizeOptions: number[] = [30, 50, 100];
  pageEvent: PageEvent;
  filter: CriterialFilter;
  criterial = '';
  inviableLoading = true;
  isFocused: boolean = false;
  search$ = new Subject<string>();

  constructor(
    private dialog: MatDialog,
    private matSnackbar: MatSnackBar,
    public router: Router,
    private businessPartnerService: BusinessPartnerService
  ) { super(router) }

  ngOnInit() {
    let user = this.session.getLoginSession() as UserModel;
    this.permission = user.group.groupPermission.filter(res => res.pageID == Criterial.businessPageID)[0];
    if (this.permission && this.permission.isView) {
      this.initFilter();
      this.initializeGlobalSearch();
      this.inviableLoading = false;
    }
    else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  ngAfterViewInit() {
    this.dataSourceBusinessPartner.sort = this.sort;
  }

  initFilter() {
    this.filter = new CriterialFilter();
    this.filter.pageIndex = 0;
    this.filter.pageSize = this.pageSize;

    this.setUpPagination();
    this.getListBusinessPartner();
  }

  setUpPagination() {
    this.businessPartnerService.getCountBusinessPartner().subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.pageLength = res.body[0];
      }
    })
  }

  paginatorEvent(event) {
    let pageIndex = ((event.pageIndex) * event.pageSize);
    this.filter.pageIndex = pageIndex;
    this.filter.pageSize = event.pageSize;
    this.getListBusinessPartner();
  }

  getListBusinessPartner() {
    this.dataSourceBusinessPartner.data = [];
    this.businessPartnerService.getListBusinessPartner(this.filter).subscribe(res => {
      this.inviableLoading = true;
      if (res.status == StatusCode.success && res.body.length > 0) {
        res.body.forEach(biz => {
          biz.name = biz.name.toUpperCase();
          biz.company = biz.company ? biz.company.toUpperCase() : biz.company;
        })
        this.dataSourceBusinessPartner.data = res.body;
      }
    })
  }

  onClick_new() {
    this.router.navigate(["./business-form"]);
  }

  onClick_Edit(id: number) {
    this.router.navigate(["./business-form", id]);
  }

  onClick_remove(element: BusinessPartnerModel) {
    const dialogRef = this.dialog.open(AskForConfirmationDialogComponent, {
      width: '270px',
      data: { message: "Are you sure to delete?", title: "Remove" }
    });
    dialogRef.afterClosed().subscribe(result => {
      if (result == 1) {
        this.businessPartnerService.removeBusinessPartnerByID(element.ID).subscribe(res => {
          if (res.status == StatusCode.success) {
            this.dataSourceBusinessPartner.data.splice(this.dataSourceBusinessPartner.data.indexOf(element), 1);
            this.dataSourceBusinessPartner.sort = this.sort;
            this.tblBusinessPartner.renderRows();
            this.matSnackbar.open(res.body[0].toString(), res.status, {
              duration: 3000,
            });

          } else {
            console.log(res.body);
            this.matSnackbar.open(res.body[0].toString(), res.status);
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
    this.dataSourceBusinessPartner.filter = filterValue.toLowerCase();

    if (filterValue === '') {
      this.initFilter();
      return;
    }

    // global search
    this.search$.next(filterValue);
  }

  refreshData(value: string) {
    this.dataSourceBusinessPartner.filter = value;
    this.initFilter();
  }

  onClick_Search(name: string) {
    this.dataSourceBusinessPartner.data = [];
    this.businessPartnerService.getBizPartnerByName(name?.trim()).subscribe(res => {
      this.pageLength = res.body.length;
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.dataSourceBusinessPartner.data = res.body;
      }
    })
  }
}
