import { Component, OnInit, ViewChild, AfterViewInit } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { MatPaginator } from '@angular/material/paginator';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatSort } from '@angular/material/sort';
import { MatTable, MatTableDataSource } from '@angular/material/table';
import { DutyTaxRateModel } from 'src/app/model/duty_tax_rate.model';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { Permission } from 'src/app/model/permission.model';
import { UserModel } from 'src/app/model/user.model';
import { Criterial } from 'src/app/services/predata/criterial';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import { SessionManagement } from 'src/app/utilities/session_management';
import { DutyRateFormComponent } from '../duty-rate-form/duty-rate-form.component';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { DutyTaxRateService } from 'src/app/services/duty_tax/duty_tax_rate.service';
import swal from 'sweetalert2';
import * as ExcelJS from 'exceljs';
import * as FileSaver from 'file-saver';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';

@Component({
  selector: 'app-duty-rate-summary',
  templateUrl: './duty-rate-summary.component.html',
  styleUrls: ['./duty-rate-summary.component.scss']
})
export class DutyRateSummaryComponent implements OnInit, AfterViewInit {
  displayedColumns: string[] = ["no", "amount", "type", "description", "modify_by", "modify_date", "createdDate", "action"];
  public dataSourceDutyTaxRate: MatTableDataSource<DutyTaxRateModel> = new MatTableDataSource();
  @ViewChild('tblDutyTaxRate', { static: false }) tblDutyTaxRate: MatTable<any>;
  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;

  pageLength = 0;
  pageSize = 10;
  pageSizeOptions: number[] = [10, 30, 50];
  session: SessionManagement = new SessionManagement();
  permission: Permission;
  filter: CriterialFilter;
  user: UserModel;
  loading = false;
  fileNameReport = "DutyTax Rate Report";

  filterForm = new UntypedFormGroup({
    selection_date: new UntypedFormControl(new Date)
  });

  constructor(
    private readonly dialog: MatDialog,
    private readonly matSnackbar: MatSnackBar,
    private readonly dutyTaxRateService: DutyTaxRateService,
    private readonly datePip: DateFormatPipe
  ) { }

  ngOnInit(): void {
    this.user = this.session.getLoginSession() as UserModel;
    this.permission = this.user.group.groupPermission.find(res => res.pageID == Criterial.dutyTaxRateSummary);
    if (this.permission && this.permission.isView) {
      this.initFilter();

    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  ngAfterViewInit() {
    this.dataSourceDutyTaxRate.sort = this.sort;
  }

  initFilter() {
    this.filter = new CriterialFilter();
    this.filter.pageIndex = 0;
    this.filter.pageSize = this.pageSize;
    this.getDutyTaxRateList(this.filter);
    this.setUpPagination();
  }

  setUpPagination() {
    this.dutyTaxRateService.getCountDutyTaxRate().subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.pageLength = res.body[0];
      }
    })
  }

  paginatorEvent(event: any) {
    let pageIndex = ((event.pageIndex) * event.pageSize);
    this.filter.pageIndex = pageIndex;
    this.filter.pageSize = event.pageSize;
    this.getDutyTaxRateList(this.filter);
  }

  //get duty tax rate list
  getDutyTaxRateList(filter: CriterialFilter) {
    this.dataSourceDutyTaxRate.data = [];
    this.loading = true;

    this.dutyTaxRateService.getDutyTaxRateList(filter).subscribe(res => {
      this.loading = false;

      if (res.status == StatusCode.success && res.body.length > 0) {
        this.formatData(res.body);
      }
    })
  }

  // edit duty tax rate
  onClick_Edit(id: number) {
    const dialogRef = this.dialog.open(DutyRateFormComponent, {
      width: '500px',
      data: {
        message: "Are you sure want to save?",
        title: "Edit Duty Tax Rate",
        id: id
      }
    });
    dialogRef.afterClosed().subscribe(result => {
      if (result == 1) {
        this.initFilter();
      }
    })
  }

  // delete duty tax rate by id
  onClick_remove(element: DutyTaxRateModel) {
    let title = "Are you sure to delete ?"
    swal({
      title: title,
      text: "You won't be able to revert this!",
      type: 'warning',
      showCancelButton: true,
      confirmButtonClass: 'btn btn-info',
      cancelButtonClass: 'btn btn-default',
      confirmButtonText: 'Yes',
      buttonsStyling: false
    }).then((result) => {
      if (result.value) {
        this.dutyTaxRateService.deleteDutyTaxByID(element.ID).subscribe(res => {
          if (res.status == StatusCode.success) {
            this.dataSourceDutyTaxRate.data.splice(this.dataSourceDutyTaxRate.data.indexOf(element), 1);
            this.dataSourceDutyTaxRate.sort = this.sort;
            this.tblDutyTaxRate.renderRows();

            this.matSnackbar.open(res.status, "Success", {
              duration: 4000,
            });

          } else {
            this.matSnackbar.open(res.status.toString(), "Success", {
              duration: 4000,
            });
          }
        });
      }
    })
  }

  // filter duty tax rate history by date
  getDutyTaxRateByFilter() {
    let date = this.datePip.formatdate(this.filterForm.value.selection_date, 'yyyy-MM-dd');
    let filter = { "date": date };
    this.dutyTaxRateService.getDutyTaxRateByFilter(filter).subscribe(res => {
      this.dataSourceDutyTaxRate.data = [];
      this.pageLength = res.body.length;
      if (res.status == StatusCode.success && (res.body.length > 0 && res.body[0] != null)) {
        this.formatData(res.body);
      }
    });
  }

  // format data
  formatData(data: any) {
    data.forEach(rate => {
      let date1 = this.normalizeDate(new Date());
      let date2 = this.normalizeDate(new Date(rate.createdDate));
      rate["isEdit"] = date1.getTime() == date2.getTime() ? true : false;
    })

    this.dataSourceDutyTaxRate.data = data;
  }

  normalizeDate(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  // create new duty tax rate
  onClick_Create() {
    const dialogRef = this.dialog.open(DutyRateFormComponent, {
      width: '500px',
      data: {
        message: "Are you sure want to save?",
        title: "Duty Tax Rate"
      }
    });
    dialogRef.afterClosed().subscribe(result => {
      if (result == 1) {
        this.initFilter();
      }
    })
  }

  onClick_export() {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Sheet1');
    const data = this.dataSourceDutyTaxRate.data;

    const headers = [
      { title: 'No', key: 'no' },
      { title: 'Exchange Rate', key: 'amount' },
      { title: 'Type', key: 'rateType' },
      { title: 'Description', key: 'description' },
      { title: 'Modify By', key: 'modify_by' },
      { title: 'Modify Date', key: 'modify_date' },
      { title: 'Created Date', key: 'createdDate' }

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

          if (h.key === 'rateType') return item[h.key].value;

          if (['createdDate', 'modify_date'].includes(h.key)) {
            return item[h.key]
              ? this.datePip.formatdate(item[h.key], 'dd-MMM-yyyy')
              : '';
          }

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
