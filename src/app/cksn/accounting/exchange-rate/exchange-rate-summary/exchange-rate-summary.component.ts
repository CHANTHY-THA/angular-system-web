import { Component, OnInit, ViewChild, AfterViewInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatTable, MatTableDataSource } from '@angular/material/table';
import { AskForConfirmationDialogComponent } from 'src/app/cksn/ask-for-confirmation-dialog/ask-for-confirmation-dialog.component';
import { ExchangeRateModel } from 'src/app/model/exchange_rate.model';
import { UserModel } from 'src/app/model/user.model';
import { Criterial } from 'src/app/services/predata/criterial';
import { ExchangeRateFormComponent } from '../exchange-rate-form/exchange-rate-form.component';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ExchangeRateService } from 'src/app/services/exchange_rate/exchange_rate.service';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import { ExchangeRateHistoryService } from 'src/app/services/exchange_rate/exchange_rate_history.service';
import { ExchangeRateHistoryModel } from 'src/app/model/exchange_rate_history.model';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { MatSort } from '@angular/material/sort';
import { MatPaginator } from '@angular/material/paginator';
import { FormControl, FormGroup } from '@angular/forms';
import { BaseComponent } from 'src/app/cksn/baseComponent';
import { Router } from '@angular/router';
import * as ExcelJS from 'exceljs';
import * as FileSaver from 'file-saver';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';

@Component({
  selector: 'app-exchange-rate-summary',
  templateUrl: './exchange-rate-summary.component.html',
  styleUrls: ['./exchange-rate-summary.component.scss']
})
export class ExchangeRateSummaryComponent extends BaseComponent implements OnInit, AfterViewInit {

  displayedColumns: string[] = ["Rate", "Description", "ModifyBy", "ModifyDate", "action"];
  displayedColumnsHistory: string[] = ["no", "amount", "description", "createdDate", "modify_date", "modify_by", "action"];
  public dataSourceExchangeRate: MatTableDataSource<ExchangeRateModel> = new MatTableDataSource();
  public dataSourceExchangeRateHistory: MatTableDataSource<ExchangeRateHistoryModel> = new MatTableDataSource();
  @ViewChild('tblExchangeRate', { static: false }) tblExchangeRate: MatTable<any>;
  @ViewChild('tblExchangeRateHistory', { static: false }) tblExchangeRateHistory: MatTable<any>;
  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;

  pageLength = 0;
  pageSize = 10;
  pageSizeOptions: number[] = [10, 50, 100];
  filter: CriterialFilter;
  fileNameReport = "Exchange Rate Report";
  loading = false;

  filterForm = new FormGroup({
    selection_date: new FormControl(new Date)
  });

  constructor(
    public router: Router,
    private readonly dialog: MatDialog,
    private readonly matSnackbar: MatSnackBar,
    private readonly exchangeRateService: ExchangeRateService,
    private readonly datePip: DateFormatPipe,
    private readonly exchangeHistoryService: ExchangeRateHistoryService
  ) { super(router) }

  ngOnInit(): void {
    this.user = this.session.getLoginSession() as UserModel;
    this.permission = this.user.group.groupPermission.find(res => res.pageID == Criterial.exchangeRateID);

    if (this.permission && this.permission.isView) {
      this.getExchangeRateList();
      this.initFilter();
    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  // Prevent Saturday and Sunday from being selected.
  onValidateDate = (d: Date | null): boolean => {
    const day = (d || new Date()).getDay();
    return day !== 0 && day !== 6;
  }

  ngAfterViewInit() {
    this.dataSourceExchangeRateHistory.sort = this.sort;
  }

  initFilter() {
    this.filter = new CriterialFilter();
    this.filter.pageIndex = 0;
    this.filter.pageSize = this.pageSize;
    this.getExchangeHistoryList(this.filter);
    this.setUpPagination();
  }

  //get exchange rate list
  getExchangeRateList() {
    this.exchangeRateService.getExchangeRateList().subscribe({
      next: (res) => {
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.dataSourceExchangeRate.data = res.body;
        }
      },
      error: (err) => {
        this.matSnackbar.open('Failed to load exchange rate', 'Error', { duration: 4000 });
        console.error('getExchangeRateList error:', err);
      }
    });
  }

  setUpPagination() {
    this.exchangeHistoryService.getCountExchangeRateHistory(this.filter).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.pageLength = res.body[0];
      }
    })
  }

  paginatorEvent(event) {
    let pageIndex = ((event.pageIndex) * event.pageSize);
    this.filter.pageIndex = pageIndex;
    this.filter.pageSize = event.pageSize;
    this.getExchangeHistoryList(this.filter);
  }

  //get exchange rate history
  getExchangeHistoryList(dataFilter: CriterialFilter) {
    this.loading = true;
    this.dataSourceExchangeRateHistory.data = [];

    this.exchangeHistoryService.getExchangeHistoryList(dataFilter).subscribe({
      next: (res) => {
        this.loading = false;
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.dataSourceExchangeRateHistory.data = res.body;
        }
      },
      error: (err) => {
        this.loading = false;
        this.matSnackbar.open('Failed to load exchange rate history', 'Error', { duration: 4000 });
        console.error('getExchangeHistoryList error:', err);
      }
    });
  }

  onClick_Edit(id: number) {
    let askForConfirmationDialogComponent = ExchangeRateFormComponent
    const dialogRef = this.dialog.open(askForConfirmationDialogComponent, {
      width: '400px',
      data: {
        message: "Are you sure want to save?",
        title: "Exchange Rate",
        id: id
      }
    });
    dialogRef.afterClosed().subscribe(result => {
      if (result == 1) {
        this.matSnackbar.open("Saved", "Success", {
          duration: 4000,
        });

        this.getExchangeRateList();
        this.initFilter();
      }
    })
  }

  onClick_Save() {
    let askForConfirmationDialogComponent = ExchangeRateFormComponent
    const dialogRef = this.dialog.open(askForConfirmationDialogComponent, {
      width: '400px',
      data: {
        message: "Are you sure want to save?",
        title: "Exchange Rate"
      }
    });
    dialogRef.afterClosed().subscribe(result => {
      if (result == 1) {
        this.matSnackbar.open("Saved", "Success", {
          duration: 4000,
        });

        this.getExchangeRateList();
        this.initFilter();
      }
    })
  }

  onClick_remove(element: ExchangeRateHistoryModel) {
    const dialogRef = this.dialog.open(AskForConfirmationDialogComponent, {
      width: '300px',
      data: { message: "Are you sure to remove this rate?", title: "Remove Rate" }
    });
    dialogRef.afterClosed().subscribe(result => {
      if (result == 1) {
        this.exchangeHistoryService.removeExchangeRateHistoryByID(element.ID).subscribe(res => {
          if (res.status == StatusCode.success) {
            this.dataSourceExchangeRateHistory.data.splice(this.dataSourceExchangeRateHistory.data.indexOf(element), 1);
            this.dataSourceExchangeRateHistory.sort = this.sort;
            this.tblExchangeRateHistory.renderRows();

            this.matSnackbar.open(res.body[0], res.status, {
              duration: 4000,
            });
          }
        })
      }
    })
  }

  // filter exchange rate by date
  getExchangeRateByDate() {
    let selection_date = this.datePip.formatdate(this.filterForm.value.selection_date, 'yyyy-MM-dd');
    this.exchangeHistoryService.getExchangeRateByDate(selection_date).subscribe(res => {
      this.dataSourceExchangeRateHistory.data = [];
      if (res.status == StatusCode.success && (res.body.length > 0 && res.body[0] != null)) {
        if (res.body[0].createdDate != null) {
          res.body[0].createdDate = this.datePip.formatdate(res.body[0].createdDate, "dd-MMM-yyyy");
        }

        if (res.body[0].modify_date != null) {
          res.body[0].modify_date = this.datePip.formatdate(res.body[0].modify_date, "dd-MMM-yyyy");
        }
        this.dataSourceExchangeRateHistory.data = res.body;
      }
    });
  }

  onClick_export() {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Sheet1');
    const data = this.dataSourceExchangeRateHistory.data;

    const headers = [
      { title: 'No', key: 'no' },
      { title: 'Exchange Rate', key: 'amount' },
      { title: 'Description', key: 'description' },
      { title: 'Created Date', key: 'createdDate' },
      { title: 'Modify Date', key: 'modify_date' },
      { title: 'Modify By', key: 'modify_by' }
    ];

    // Header row
    worksheet.addRow(headers.map(h => h.title));
    worksheet.getRow(1).eachCell(cell => {
      cell.font = { name: 'Calibri', bold: true, size: 12 };
    });

    // Data rows
    data.forEach((item, index) => {
      worksheet.addRow(
        headers.map(h => {
          if (h.key === 'no') return index + 1;

          return item[h.key] ?? '';
        })
      );
    });

    // Style
    worksheet.getColumn(1).alignment = {
      vertical: 'middle',
      horizontal: 'center'
    };

    worksheet.getColumn(2).alignment = {
      vertical: 'middle',
      horizontal: 'left'
    };

    // Adjust column widths
    worksheet.columns.forEach((column, index) => {
      const headerLength = headers[index]?.title.length || 10;
      column.width = headerLength < 10 ? 15 : headerLength + 5;
    });

    const fileName = this.fileNameReport + ' ' + this.datePip.formatdate(new Date(), 'dd-MMM-yyyy');
    workbook.xlsx.writeBuffer().then(buffer => {
      const blob = new Blob([buffer], { type: 'application/octet-stream' });
      FileSaver.saveAs(blob, fileName + '.xlsx');
    });
  }

  clearSelectionDate(): void {
    this.filterForm.get('selection_date')?.reset();
    this.initFilter();
  }

}
