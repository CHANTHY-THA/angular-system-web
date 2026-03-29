import { Component, OnInit, ViewChild, AfterViewInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTable, MatTableDataSource } from '@angular/material/table';
import { Router } from '@angular/router';
import { CoaImportModalComponent } from '../coa-import-modal/coa-import-modal.component';
import * as ExcelJS from 'exceljs';
import * as FileSaver from 'file-saver';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { UserModel } from 'src/app/model/user.model';
import { Criterial } from 'src/app/services/predata/criterial';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';
import { BaseComponent } from '../../../baseComponent';
import { CoaModel } from 'src/app/model/coa.model';
import { CoaService } from 'src/app/services/coa/cos.service';
import swal from 'sweetalert2';
import { MatSort } from '@angular/material/sort';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

@Component({
  selector: 'app-chart-of-account',
  templateUrl: './chart-of-account.component.html',
  styleUrls: ['./chart-of-account.component.scss']
})
export class ChartOfAccountComponent extends BaseComponent implements OnInit, AfterViewInit {
  displayedColumns: string[] = ["Coa_Code", 'Coa_Name', 'Coa_Name_Import_Pro', 'Description', "Type", "createdDate", "action"];
  public dataSourceCoa: MatTableDataSource<CoaModel> = new MatTableDataSource()
  @ViewChild('tblCoa', { static: false }) tblCoa: MatTable<any>;
  @ViewChild(MatPaginator) paginator: MatPaginator;
  @ViewChild(MatSort) sort: MatSort;

  pageLength = 0;
  pageSize = 30;
  pageSizeOptions: number[] = [30, 50, 100];
  pageEvent: PageEvent;
  filter: CriterialFilter
  criterial = '';
  loading = false;
  isSearching = false;
  exporting = false;
  isFocused: boolean = false;
  search$ = new Subject<string>();

  constructor(
    private readonly matSnackbar: MatSnackBar,
    public router: Router,
    private readonly coaService: CoaService,
    private readonly dialog: MatDialog,
  ) {
    super(router)
  }

  ngOnInit(): void {
    let user = this.session.getLoginSession() as UserModel;
    this.permission = user.group.groupPermission.find(res => res.pageID == Criterial.chartOfAccountPageID);

    if (this.permission?.isView) {
      this.initFilter();
      this.initializeGlobalSearch();

    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  ngAfterViewInit() {
    this.dataSourceCoa.sort = this.sort;
  }

  initFilter() {
    this.filter = new CriterialFilter();
    this.filter.pageIndex = 0;
    this.filter.pageSize = this.pageSize;

    this.getCoaList(this.filter);
    this.setUpPagination();
  }

  setUpPagination() {
    this.coaService.getCountCoa().subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.pageLength = res.body[0];
      }
    })
  }

  paginatorEvent(event) {
    let pageIndex = ((event.pageIndex) * event.pageSize);
    this.filter.pageIndex = pageIndex;
    this.filter.pageSize = event.pageSize;
    this.getCoaList(this.filter);
  }

  getCoaList(filter: CriterialFilter) {
    this.loading = true;
    this.coaService.getCoaList(filter).subscribe(res => {
      this.loading = false;
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.dataSourceCoa.data = res.body;
      }
    })
  }

  onClick_Search(criterial: string) {
    this.filter.criterial = criterial?.trim();
    this.dataSourceCoa.data = [];
    this.isSearching = true;

    this.coaService.getCoaByFilter(this.filter).subscribe(res => {
      this.isSearching = false;
      this.pageLength = res.body.length;
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.dataSourceCoa.data = res.body;
      }
    })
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
    this.dataSourceCoa.filter = filterValue.toLowerCase();

    if (filterValue === '') {
      this.initFilter();
      return;
    }

    // global search
    this.search$.next(filterValue);
  }

  refreshData(value: string) {
    this.dataSourceCoa.data = [];
    this.dataSourceCoa.filter = value;
    this.initFilter();
  }

  async exportToExcel(): Promise<void> {
    const confirm = await swal({
      title: 'Export to Excel?',
      text: 'This will export all chart of account records.',
      type: 'question',
      showCancelButton: true,
      confirmButtonClass: 'btn btn-info',
      cancelButtonClass: 'btn btn-default',
      confirmButtonText: 'Export',
      buttonsStyling: false,
    });
    if (!confirm.value) return;

    this.exporting = true;
    this.coaService.getAllCoas().subscribe({
      next: async res => {
        this.exporting = false;
        const data: CoaModel[] = res.body ?? [];
        if (!data.length) return;

        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Chart Of Account');

        worksheet.columns = [
          { key: 'no',                  width: 6  },
          { key: 'coa_code',            width: 18 },
          { key: 'coa_name',            width: 30 },
          { key: 'coa_name_import_pro', width: 30 },
          { key: 'description',         width: 30 },
          { key: 'type',                width: 18 },
          { key: 'created_date',        width: 18 },
        ];

        // Title row
        const titleRow = worksheet.addRow(['Chart Of Account Summary']);
        worksheet.mergeCells(titleRow.number, 1, titleRow.number, 7);
        titleRow.getCell(1).font = { name: 'Calibri', bold: true, size: 14 };
        titleRow.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
        titleRow.height = 24;

        worksheet.addRow([]);

        // Header row
        const headerRow = worksheet.addRow(['No.', 'COA Code', 'COA Name', 'COA Name Import Pro', 'Description', 'Type', 'Created Date']);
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
            item.Coa_code ?? '',
            item.Coa_name ?? '',
            item.Coa_name_import_pro ?? '',
            item.Description ?? '',
            item.Type ?? '',
            item.createDate ? new Date(item.createDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '',
          ]);
          row.eachCell(cell => {
            cell.font = { name: 'Calibri', size: 11 };
            cell.alignment = { vertical: 'middle' };
          });
          row.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
        });

        const date = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/ /g, '-');
        const buffer = await workbook.xlsx.writeBuffer();
        FileSaver.saveAs(new Blob([buffer], { type: 'application/octet-stream' }), `COA-Export-${date}.xlsx`);
      },
      error: () => {
        this.exporting = false;
        this.matSnackbar.open('Export failed. Please try again.', 'Close', { duration: 4000 });
      }
    });
  }

  openCoaImportModal(): void {
    this.dialog.open(CoaImportModalComponent, {
      width: '500px',
      autoFocus: 'dialog',
      data: { title: 'COA CSV Import' },
    });
  }

  onClick_new() {
    this.router.navigate(["/coa-form"]);
  }

  onClick_Edit(id: number) {
    this.router.navigate(["/coa-form", id]);
  }

  onClick_delete(element: CoaModel) {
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
        this.coaService.removeCoaByID(element.ID).subscribe(res => {
          if (res.status == StatusCode.success) {
            this.dataSourceCoa.data.splice(this.dataSourceCoa.data.indexOf(element), 1);
            this.dataSourceCoa.sort = this.sort;
            this.tblCoa.renderRows();
            this.matSnackbar.open(res.status, "success", {
              duration: 3000,
            });
          } else {
            console.log(res.body);
            this.matSnackbar.open(res.body[0].toString(), res.status);
          }
        })
      }
    })
  }
}
