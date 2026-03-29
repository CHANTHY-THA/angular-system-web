import { Component, OnInit, ViewChild, AfterViewInit } from '@angular/core';
import { PageEvent } from '@angular/material/paginator';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTable, MatTableDataSource } from '@angular/material/table';
import { Router } from '@angular/router';
import * as ExcelJS from 'exceljs';
import * as FileSaver from 'file-saver';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { BaseComponent } from '../baseComponent';
import { DryportService } from 'src/app/services/dryport/dryport.service';
import { DryPortModel } from 'src/app/model/dryport.model';
import { UserModel } from 'src/app/model/user.model';
import { Criterial } from 'src/app/services/predata/criterial';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';
import swal from 'sweetalert2';
import { MatSort } from '@angular/material/sort';

@Component({
  selector: 'app-dryport',
  templateUrl: './dryport.component.html',
  styleUrls: ['./dryport.component.scss']
})
export class DryPortComponent extends BaseComponent implements OnInit, AfterViewInit {
  displayedColumns: string[] = ["KhmerName", 'EnglishName', 'Description', "Created_Date", "Action"];
  public dataSourceDryPort: MatTableDataSource<DryPortModel> = new MatTableDataSource();
  @ViewChild('tblDryPort', { static: false }) tblDryPort: MatTable<any>;
  @ViewChild(MatSort) sort: MatSort;

  pageLength = 0;
  pageSize = 30;
  pageSizeOptions: number[] = [30, 50, 100];
  pageEvent: PageEvent;
  filter: CriterialFilter;
  criterial = '';
  isFocused = false;
  loading = false;
  isSearching = false;
  exporting = false;

  constructor(
    private readonly matSnackbar: MatSnackBar,
    public router: Router,
    private readonly dryPortService: DryportService
  ) {
    super(router)
  }

  ngOnInit(): void {
    let user = this.session.getLoginSession() as UserModel;
    this.permission = user.group.groupPermission.find(res => res.pageID == Criterial.dryPortPageID);

    if (this.permission && this.permission.isView) {
      this.initFilter();
    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  ngAfterViewInit(): void {
    this.dataSourceDryPort.sort = this.sort;
  }

  initFilter() {
    this.filter = new CriterialFilter();
    this.filter.pageIndex = 0;
    this.filter.pageSize = this.pageSize;
    this.getDryPortList(this.filter);
    this.setUpPagination();
  }

  setUpPagination() {
    this.dryPortService.getCountDryPort().subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.pageLength = res.body[0];
      }
    })
  }

  paginatorEvent(event) {
    let pageIndex = ((event.pageIndex) * event.pageSize);
    this.filter.pageIndex = pageIndex;
    this.filter.pageSize = event.pageSize;
    this.getDryPortList(this.filter);
  }

  getDryPortList(filter: CriterialFilter) {
    this.loading = true;
    this.dataSourceDryPort.data = [];

    this.dryPortService.getDryPortList(filter).subscribe(res => {
      this.loading = false;

      if (res.status == StatusCode.success && res.body.length > 0) {
        this.dataSourceDryPort.data = res.body;
      }
    })
  }

  onClick_Search() {
    this.isSearching = true;
    this.dataSourceDryPort.data = [];
    this.pageLength = 0;

    this.dryPortService.getDryPortByName(this.criterial.trim()).subscribe(res => {
      this.isSearching = false;
      this.pageLength = res.body?.length;

      if (res.status == StatusCode.success && res.body.length > 0) {
        this.dataSourceDryPort.data = res.body;
      }
    })
  }

  refreshData(value: string) {
    this.dataSourceDryPort.data = [];
    this.dataSourceDryPort.filter = value;
    this.initFilter();
  }

  applyFilter(value) {
    this.dataSourceDryPort.filter = value;
  }

  async exportToExcel(): Promise<void> {
    const confirm = await swal({
      title: 'Export to Excel?',
      text: 'This will export all dry port records.',
      type: 'question',
      showCancelButton: true,
      confirmButtonClass: 'btn btn-info',
      cancelButtonClass: 'btn btn-default',
      confirmButtonText: 'Export',
      buttonsStyling: false,
    });
    if (!confirm.value) return;

    this.exporting = true;
    this.dryPortService.getAllDryPortList().subscribe({
      next: async res => {
        this.exporting = false;
        const data: DryPortModel[] = res.body ?? [];
        if (!data.length) return;

        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Dry Port');

        worksheet.columns = [
          { key: 'no', width: 6 },
          { key: 'khName', width: 30 },
          { key: 'engName', width: 30 },
          { key: 'description', width: 35 },
          { key: 'created', width: 18 },
        ];

        // Title row
        const titleRow = worksheet.addRow(['Dry Port Summary']);
        worksheet.mergeCells(titleRow.number, 1, titleRow.number, 5);
        titleRow.getCell(1).font = { name: 'Calibri', bold: true, size: 14 };
        titleRow.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
        titleRow.height = 24;

        worksheet.addRow([]);

        // Header row
        const headerRow = worksheet.addRow(['No.', 'Khmer Name', 'English Name', 'Description', 'Created Date']);
        headerRow.height = 20;
        headerRow.eachCell(cell => {
          cell.font = { name: 'Calibri', bold: true, size: 11, color: { argb: 'FFFFFFFF' } };
          cell.alignment = { horizontal: 'center', vertical: 'middle' };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1976D2' } };
          cell.border = { bottom: { style: 'thin', color: { argb: 'FFB0BEC5' } } };
        });

        // Data rows
        data.forEach((item, index) => {
          const row = worksheet.addRow([
            index + 1,
            item.khName ?? '',
            item.engName ?? '',
            item.description ?? '',
            item.created_date ? (() => { const d = new Date(item.created_date); const dd = String(d.getDate()).padStart(2, '0'); const mmm = d.toLocaleString('en-GB', { month: 'short' }); return `${dd}-${mmm}-${d.getFullYear()}`; })() : '',
          ]);
          row.eachCell(cell => {
            cell.font = { name: 'Calibri', size: 11 };
            cell.alignment = { vertical: 'middle' };
          });
          row.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
          // Khmer Name column — use Khmer OS Battambang font
          row.getCell(2).font = { name: 'Khmer OS Battambang', size: 11 };
        });

        const date = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/ /g, '-');
        const buffer = await workbook.xlsx.writeBuffer();
        FileSaver.saveAs(new Blob([buffer], { type: 'application/octet-stream' }), `DryPort-Export-${date}.xlsx`);
      },
      error: () => {
        this.exporting = false;
        this.matSnackbar.open('Export failed. Please try again.', 'Close', { duration: 4000 });
      }
    });
  }

  onClick_new() {
    this.router.navigate(['/dryPort-form']);
  }

  onClick_Edit(id: number) {
    this.router.navigate(['/dryPort-form', id]);
  }

  onClick_remove(dryPort: DryPortModel) {
    swal({
      title: "Are you sure to delete?",
      html: "You won't be able to revert this!",
      type: 'warning',
      showCancelButton: true,
      confirmButtonClass: 'btn btn-info',
      cancelButtonClass: 'btn btn-default',
      confirmButtonText: 'Yes',
      buttonsStyling: false
    }).then((result) => {
      if (result.value) {
        this.dryPortService.removeDryPortByID(dryPort.ID).subscribe(res => {
          if (res.status == StatusCode.success) {
            this.dataSourceDryPort.data.splice(this.dataSourceDryPort.data.indexOf(dryPort), 1);
            this.dataSourceDryPort.sort = this.sort;
            this.tblDryPort.renderRows();
            this.pageLength = this.dataSourceDryPort.data?.length;
            this.matSnackbar.open(res.status, "success", { duration: 3000 });
          } else {
            console.log(res.body);
            this.matSnackbar.open(res.body[0].toString(), "close");
          }
        });
      }
    });
  }

}
