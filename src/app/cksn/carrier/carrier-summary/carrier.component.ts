import { Component, OnInit, ViewChild, AfterViewInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTable, MatTableDataSource } from '@angular/material/table';
import { Router } from '@angular/router';
import { CarrierImportModalComponent } from '../carrier-import-modal/carrier-import-modal.component';
import * as ExcelJS from 'exceljs';
import * as FileSaver from 'file-saver';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { CarrierModel } from 'src/app/model/carrier.model';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { UserModel } from 'src/app/model/user.model';
import { CarrierService } from 'src/app/services/carrier/carrier.service';
import { Criterial } from 'src/app/services/predata/criterial';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';
import { StatusCode } from 'src/app/utilities/StatusCode';
import swal from 'sweetalert2';
import { BaseComponent } from '../../baseComponent';
import { MatSort } from '@angular/material/sort';

@Component({
  selector: 'app-carrier',
  templateUrl: './carrier.component.html',
  styleUrls: ['./carrier.component.scss']
})
export class CarrierComponent extends BaseComponent implements OnInit, AfterViewInit {
  displayedColumns: string[] = ["company", "name", "type", "telephone", "email", "address", "action"];
  CarrierList: CarrierModel[] = [];
  public dataSourceCarrier: MatTableDataSource<CarrierModel> = new MatTableDataSource();
  @ViewChild('tblCarrier', { static: false }) tblCarrier: MatTable<any>;
  @ViewChild(MatSort, { static: false }) sort: MatSort;

  pageLength = 0;
  pageSize = 30;
  pageSizeOptions: number[] = [30, 50, 100];
  filter: CriterialFilter;
  criterial = '';
  isFocused = false;
  loading = false;
  isSearching = false;
  exporting = false;
  search$ = new Subject<string>();

  constructor(
    public router: Router,
    private readonly carrierService: CarrierService,
    private readonly matSnackbar: MatSnackBar,
    private readonly dialog: MatDialog,
  ) { super(router) }

  ngOnInit(): void {
    let user = this.session.getLoginSession() as UserModel;
    this.permission = user.group.groupPermission.find(res => res.pageID == Criterial.carrierID);
    if (this.permission && this.permission.isView) {
      this.initFilter();
      this.initializeGlobalSearch();

    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  ngAfterViewInit(): void {
    this.dataSourceCarrier.sort = this.sort;
  }

  initFilter() {
    this.getCarrierList(0, this.pageSize);
  }

  paginatorEvent(event) {
    let pageIndex = ((event.pageIndex) * event.pageSize);
    this.getCarrierList(pageIndex, event.pageSize);
  }

  getCarrierList(pageIndex: number, pageSize: number) {
    this.loading = true;
    this.dataSourceCarrier.data = [];
    this.pageLength = 0;

    this.carrierService.getListCarriers(pageIndex, pageSize).subscribe({
      next: res => {
        this.loading = false;
        const data: CarrierModel[] = res.body[0]?.data ?? [];
        const total: number = res.body[0]?.total ?? 0;
        this.pageLength = total;

        if (res.status == StatusCode.success && data.length > 0) {
          data.forEach(carrier => {
            carrier.name = carrier.name ? carrier.name.toUpperCase() : carrier.name;
            carrier.company = carrier.company ? carrier.company.toUpperCase() : carrier.company;
          });
          this.dataSourceCarrier.data = data;
        }
      },
      error: err => {
        this.loading = false;
        this.matSnackbar.open('Failed to load carriers. Please try again.', 'Close', { duration: 4000 });
        console.error('getCarrierList error:', err);
      }
    });
  }

  async exportToExcel(): Promise<void> {
    const confirm = await swal({
      title: 'Export to Excel?',
      text: 'This will export all carrier/vendor records.',
      type: 'question',
      showCancelButton: true,
      confirmButtonClass: 'btn btn-info',
      cancelButtonClass: 'btn btn-default',
      confirmButtonText: 'Export',
      buttonsStyling: false,
    });
    if (!confirm.value) return;

    this.exporting = true;
    this.carrierService.getAllCarriers().subscribe({
      next: async res => {
        this.exporting = false;
        const data: CarrierModel[] = res.body ?? [];
        if (!data.length) return;

        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Carrier');

        worksheet.columns = [
          { key: 'no',        width: 6  },
          { key: 'company',   width: 30 },
          { key: 'name',      width: 25 },
          { key: 'type',      width: 18 },
          { key: 'telephone', width: 18 },
          { key: 'email',     width: 28 },
          { key: 'address',   width: 35 },
        ];

        // Title row
        const titleRow = worksheet.addRow(['Carrier/Vendor Summary']);
        worksheet.mergeCells(titleRow.number, 1, titleRow.number, 7);
        titleRow.getCell(1).font = { name: 'Calibri', bold: true, size: 14 };
        titleRow.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
        titleRow.height = 24;

        // Spacer
        worksheet.addRow([]);

        // Header row
        const headers = ['No.', 'Company', 'Name', 'Type', 'Telephone', 'Email', 'Address'];
        const headerRow = worksheet.addRow(headers);
        headerRow.height = 20;
        headerRow.eachCell(cell => {
          cell.font = { name: 'Calibri', bold: true, size: 11 };
          cell.alignment = { horizontal: 'center', vertical: 'middle' };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1976D2' } };
          cell.font = { name: 'Calibri', bold: true, size: 11, color: { argb: 'FFFFFFFF' } };
          cell.border = {
            bottom: { style: 'thin', color: { argb: 'FFB0BEC5' } },
          };
        });

        // Data rows
        data.forEach((carrier, index) => {
          const row = worksheet.addRow([
            index + 1,
            carrier.company ?? '',
            carrier.name ?? '',
            carrier.type?.value ?? '',
            carrier.telephone ?? '',
            carrier.email ?? '',
            carrier.address ?? '',
          ]);
          row.eachCell(cell => {
            cell.font = { name: 'Calibri', size: 11 };
            cell.alignment = { vertical: 'middle' };
          });
          row.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
        });

        const date = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/ /g, '-');
        const buffer = await workbook.xlsx.writeBuffer();
        FileSaver.saveAs(new Blob([buffer], { type: 'application/octet-stream' }), `Carrier-Export-${date}.xlsx`);
      },
      error: () => {
        this.exporting = false;
        this.matSnackbar.open('Export failed. Please try again.', 'Close', { duration: 4000 });
      }
    });
  }

  openCarrierImportModal(): void {
    this.dialog.open(CarrierImportModalComponent, {
      width: '500px',
      autoFocus: 'dialog',
      data: { title: 'Carrier CSV Import' },
    });
  }

  onClick_New() {
    this.router.navigate(["/carrier-form"]);
  }

  onClick_Edit(id: number) {
    this.router.navigate(["./carrier-form", id]);
  }

  onClick_remove(element: CarrierModel) {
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
        this.carrierService.removeCarrier(element.ID).subscribe({
          next: res => {
            if (res.status == StatusCode.success) {
              this.dataSourceCarrier.data.splice(this.dataSourceCarrier.data.indexOf(element), 1);
              this.tblCarrier.renderRows();
              this.dataSourceCarrier.sort = this.sort;
              this.pageLength = this.dataSourceCarrier.data?.length;
              this.matSnackbar.open('Deleted successfully', 'OK', { duration: 3000 });
            } else {
              this.matSnackbar.open(res.body?.[0]?.toString() ?? 'Delete failed', 'Close', { duration: 4000 });
            }
          },
          error: err => {
            this.matSnackbar.open('Failed to delete carrier. Please try again.', 'Close', { duration: 4000 });
            console.error('removeCarrier error:', err);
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
        if (value) {
          this.getCarrierByName(value);
        }
      });
  }

  applyFilter(event: any) {
    const filterValue = (event.target as HTMLInputElement).value.trim();
    this.dataSourceCarrier.filter = filterValue.toLowerCase();

    if (filterValue === '') {
      this.search$.next('');
      this.initFilter();
      return;
    }

    // global search
    this.search$.next(filterValue);
  }

  refreshData(value: string) {
    this.search$.next('');
    this.dataSourceCarrier.filter = value;
    this.initFilter();
  }

  getCarrierByName(criterial: string) {
    this.isSearching = true;
    this.dataSourceCarrier.data = [];

    this.carrierService.getCarrierByName(criterial?.trim()).subscribe({
      next: res => {
        this.isSearching = false;
        this.pageLength = res.body.length;
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.dataSourceCarrier.data = res.body;
        }
      },
      error: err => {
        this.isSearching = false;
        this.matSnackbar.open('Search failed. Please try again.', 'Close', { duration: 4000 });
        console.error('getCarrierByName error:', err);
      }
    });
  }
}
