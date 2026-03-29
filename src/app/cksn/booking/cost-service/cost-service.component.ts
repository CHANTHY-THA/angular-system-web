import { Component, OnInit } from '@angular/core';
import { PageEvent } from '@angular/material/paginator';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableDataSource } from '@angular/material/table';
import { Router } from '@angular/router';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { UserModel } from 'src/app/model/user.model';
import { CostServiceItem } from 'src/app/services/cost_service/cost_service.service';
import { Criterial } from 'src/app/services/predata/criterial';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';
import { BaseComponent } from '../../baseComponent';
import { MatDialog } from '@angular/material/dialog';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { AskForConfirmationDialogComponent } from '../../ask-for-confirmation-dialog/ask-for-confirmation-dialog.component';
import { FormControl, FormGroup } from '@angular/forms';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';

@Component({
  selector: 'app-cost-service',
  templateUrl: './cost-service.component.html',
  styleUrls: ['./cost-service.component.scss']
})
export class CostServiceComponent extends BaseComponent implements OnInit {
  filterForm: FormGroup;
  displayedColumns: string[] = ['ServiceKh', 'ServiceEng', 'Price', 'CreatedDate', 'Remark', 'action'];
  dataSource = new MatTableDataSource<any>([]);
  totalRecords = 0;
  pageSize = 30;
  pageSizeOptions = [30, 50, 100];
  loading = true;
  criterial: string = '';
  isFocused: boolean = false;
  isSearching = false;
  user: UserModel;
  permission: any;

  constructor(
    public router: Router,
    private readonly matSnackbar: MatSnackBar,
    private readonly dialog: MatDialog,
    private readonly costService: CostServiceItem,
    private readonly datePip: DateFormatPipe
  ) {
    super(router);
  }

  ngOnInit(): void {
    this.user = this.session.getLoginSession() as UserModel;
    this.permission = this.user.group.groupPermission.find(res => res.pageID == Criterial.fleetCostServicePageID);

    const today = new Date();
    const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
    const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0);

    this.filterForm = new FormGroup({
      fromDate: new FormControl(firstDay),
      toDate: new FormControl(lastDay)
    });

    if (this.permission && this.permission.isView) {
      this.onLoadData();
    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  onLoadData() {
    this.loading = true;

    this.costService.getListOfCostServiceItem().subscribe({
      next: (res) => {
        if (res.status === StatusCode.success) {
          this.dataSource = new MatTableDataSource(res.body);
          this.totalRecords = res.body.length;
        }
      },
      error: (err) => {
        this.matSnackbar.open("Error while loading data.", "Close", { duration: 3000 });
      },
      complete: () => {
        this.loading = false;
      }
    });
  }

  onTable_filter(value: string) {
    this.dataSource.filter = value.trim().toLowerCase();

    if (this.dataSource.paginator) {
      this.dataSource.paginator.firstPage();
    }
  }

  applyFilter(event: any) {
    const value = typeof event === 'string'
      ? event
      : (event?.target as HTMLInputElement)?.value ?? '';
    this.isSearching = true;
    this.onTable_filter(value);
    this.isSearching = false;
  }

  onClick_Search(criterial: string): void {
    this.isSearching = true;
    this.onTable_filter(criterial);
    this.isSearching = false;
  }

  refreshData() {
    this.criterial = '';
    this.onTable_filter('');
    this.onLoadData();
  }

  onFilterByDate() {
    const formValues = this.filterForm.value;
    const filter: CriterialFilter = {
      ...formValues,
      fromDate: this.datePip.transform(formValues.fromDate, "yyyy-MM-dd"),
      toDate: this.datePip.transform(formValues.toDate, "yyyy-MM-dd")
    };

    if (filter.fromDate && filter.toDate) {
      this.filterCostServiceItemByDate(filter);
    } else {
      this.matSnackbar.open("Please select valid From and To dates.", "Close", { duration: 3000 });
    }
  }

  filterCostServiceItemByDate(filter: CriterialFilter) {
    this.loading = true;

    this.costService.filterCostServiceItemByDate(filter).subscribe({
      next: (res) => {
        if (res.status === StatusCode.success) {
          this.dataSource = new MatTableDataSource(res.body);
          this.totalRecords = res.body.length;
        } else {
          this.dataSource = new MatTableDataSource([]);
          this.totalRecords = 0;
        }
      },
      error: (err) => {
        this.matSnackbar.open("Error while filtering data.", "Close", { duration: 3000 });
      },
      complete: () => {
        this.loading = false;
      }
    });
  }

  handlePageEvent(event: PageEvent) {
    this.pageSize = event.pageSize;
  }

  onClick_new() {
    this.router.navigate(['/cost-service-form']);
  }

  onClick_edit(ID: number) {
    this.router.navigate([`/cost-service-form/edit/${ID}`]);
  }

  onClick_remove(element: any) {
    const dialogRef = this.dialog.open(AskForConfirmationDialogComponent, {
      width: "400px",
      data: {
        message: "Are you sure to remove?",
        title: "Remove",
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result == 1) {
        this.costService.deleteCostServiceItemByID(element.ID).subscribe((res) => {
          if (res.status == StatusCode.success) {
            this.matSnackbar.open("Cost Service Item Removed Successfully.", "Close", {
              duration: 3000,
            });
            this.onLoadData();
          } else {
            this.matSnackbar.open("Cost Service Item Cannot be Removed.", "Error", {
              duration: 3000,
            });
          }
        });
      }
    });
  }
}