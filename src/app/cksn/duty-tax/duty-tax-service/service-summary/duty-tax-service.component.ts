import { Component, OnInit, ViewChild, AfterViewInit } from '@angular/core';
import { MatPaginator } from '@angular/material/paginator';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatSort } from '@angular/material/sort';
import { MatTable, MatTableDataSource } from '@angular/material/table';
import { Router } from '@angular/router';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { DutyTaxItemModel } from 'src/app/model/duty_tax_item.model';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { Permission } from 'src/app/model/permission.model';
import { UserModel } from 'src/app/model/user.model';
import { DutyTaxItemService } from 'src/app/services/duty_tax/duty_tax_item.service';
import { Criterial } from 'src/app/services/predata/criterial';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import { SessionManagement } from 'src/app/utilities/session_management';
import { StatusCode } from 'src/app/utilities/StatusCode';
import swal from 'sweetalert2';

@Component({
  selector: 'app-duty-tax-service',
  templateUrl: './duty-tax-service.component.html',
  styleUrls: ['./duty-tax-service.component.scss']
})
export class DutyTaxServiceComponent implements OnInit, AfterViewInit {
  displayedColumns: string[] = ["No", 'En_name', "type", 'cost', "Acc_code", "Acc_name", "action"];
  public dataSourceDutyTaxService: MatTableDataSource<DutyTaxItemModel> = new MatTableDataSource();
  @ViewChild('tblDutyTaxService', { static: false }) tblDutyTaxService: MatTable<any>
  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;

  pageLength = 0;
  pageSize = 30;
  pageSizeOptions: number[] = [30, 50, 100];

  criterial = '';
  filter: CriterialFilter;
  loading = false;
  isSearching = false;
  isFocused: boolean = false;
  session: SessionManagement = new SessionManagement();
  permission: Permission;
  user: UserModel;
  search$ = new Subject<string>();

  constructor(
    private readonly router: Router,
    private readonly dutyTaxItemService: DutyTaxItemService,
    private readonly datePip: DateFormatPipe,
    private readonly matSnackbar: MatSnackBar,
  ) { }

  ngOnInit(): void {
    this.user = this.session.getLoginSession() as UserModel;
    this.permission = this.user.group.groupPermission.find(res => res.pageID == Criterial.dutyTaxService);
    if (this.permission && this.permission.isView) {
      this.initFilter();
      this.initializeGlobalSearch();

    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  ngAfterViewInit() {
    this.dataSourceDutyTaxService.sort = this.sort;
  }

  initFilter() {
    this.filter = new CriterialFilter();
    this.filter.pageIndex = 0;
    this.filter.pageSize = this.pageSize;
    this.setUpPagination();
    this.getListDutyTaxService(this.filter);
  }

  // get duty tax service list
  getListDutyTaxService(filter: CriterialFilter) {
    this.loading = true;
    this.dataSourceDutyTaxService.data = [];
    this.dutyTaxItemService.getListDutyTaxItem(filter).subscribe(res => {
      this.loading = false;

      if (res.status == StatusCode.success && res.body.length > 0) {
        this.dataSourceDutyTaxService.data = res.body;
      }
    })
  }

  // get count duty tax service
  setUpPagination() {
    this.dutyTaxItemService.getCountDutyTaxService(this.filter).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.pageLength = res.body[0];
      }
    })
  }

  paginatorEvent(event: any) {
    let pageIndex = ((event.pageIndex) * event.pageSize);
    this.filter.pageIndex = pageIndex;
    this.filter.pageSize = event.pageSize;
    this.getListDutyTaxService(this.filter);
  }

  // create new duty tax service
  onClickNew() {
    this.router.navigate(['/dutyTax-service-form/new']);
  }

  // edit duty tax service by id
  onClickEdit(id: number) {
    this.router.navigate(['/dutyTax-service-form', id]);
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
    this.dataSourceDutyTaxService.filter = filterValue.toLowerCase();

    if (filterValue === '') {
      this.initFilter();
      return;
    }

    // global search
    this.search$.next(filterValue);
  }

  refreshData(value: string) {
    this.dataSourceDutyTaxService.filter = value;
    this.initFilter();
  }

  onClick_Search(criterial: string) {
    this.dataSourceDutyTaxService.data = [];
    this.isSearching = true;

    this.dutyTaxItemService.getDutyTaxServiceByName(criterial).subscribe(res => {
      this.isSearching = false;
      this.pageLength = res.body?.length;
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.dataSourceDutyTaxService.data = res.body;
      }
    })
  }

  // remove duty tax service by id
  onClickRemove(element: DutyTaxItemModel) {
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
        let newDate = this.datePip.formatdate(new Date(), 'yyyy-MM-dd hh:mm aa');
        let modify_by = this.user.lastName.toUpperCase() + " " + this.user.firstName[0].toUpperCase() + this.user.firstName.substring(1).toLowerCase();

        let filter = {
          "ID": element.ID,
          "modify_date": newDate,
          "modify_by": modify_by
        }

        this.dutyTaxItemService.removeDutyTaxServiceByID(filter).subscribe(res => {
          if (res.status == StatusCode.success) {
            this.dataSourceDutyTaxService.data.splice(this.dataSourceDutyTaxService.data.indexOf(element), 1);
            this.dataSourceDutyTaxService.sort = this.sort;
            this.tblDutyTaxService.renderRows();
            this.matSnackbar.open(res.status, "success", { duration: 3000 });
          }
          else {
            this.matSnackbar.open(res.body[0].toString(), res.status, {
              duration: 3000,
            });
          }
        })
      }
    }).catch(swal.noop);
  }

}
