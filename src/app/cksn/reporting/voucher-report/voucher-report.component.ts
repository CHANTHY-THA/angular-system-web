import { Component, ElementRef, OnInit, OnDestroy, Renderer2, ViewChild, AfterViewInit } from '@angular/core';
import { UserModel } from 'src/app/model/user.model';
import { Criterial } from 'src/app/services/predata/criterial';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';
import { BaseComponent } from '../../baseComponent';
import { Router } from '@angular/router';
import { PredataService } from 'src/app/services/predata/predata.service';
import { UserService } from 'src/app/services/user/user.service';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import { Observable, Subject } from 'rxjs';
import { PreData } from 'src/app/model/pre.data';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { FormControl, FormGroup } from '@angular/forms';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { MatSnackBar } from '@angular/material/snack-bar';
import * as ExcelJS from 'exceljs';
import * as FileSaver from 'file-saver';
import { map, startWith, takeUntil } from 'rxjs/operators';
import { CarrierModel } from 'src/app/model/carrier.model';
import { CarrierService } from 'src/app/services/carrier/carrier.service';
import { VoucherService } from 'src/app/services/voucher/voucher.service';

export class FilterReportModel {
  fromDate: Date;
  toDate: Date;
  paymentToID: number;
  selectionDate: string;
  userID: number;
  statusID: number;
  CKSNFile: string;
  voucherTypeID: number;
  voucherNo: string;
  voucherTypeCodes: string[];
}

const VOUCHER_TYPE_CODES: Record<number, string[]> = {
  1: ['PV', 'PVN', 'PVT', 'PCVN', 'PCV'],  // Payment Voucher
  2: ['JV', 'JVN'],                        // Journal Voucher
};

export interface ReportType {
  value: string;
  label: string;
}

@Component({
  selector: 'app-voucher-report',
  templateUrl: './voucher-report.component.html',
  styleUrls: ['./voucher-report.component.scss']
})
export class VoucherReportComponent extends BaseComponent implements OnInit, AfterViewInit, OnDestroy {

  @ViewChild('tblVoucherReport', { static: true }) tblVoucherReport: ElementRef;

  userList: UserModel[];
  filteredUser: Observable<UserModel[]>;

  paymentToList: CarrierModel[] = [];
  filteredPaymentTo: Observable<CarrierModel[]>;

  voucherStatusList: PreData[] = [];
  reportingData: any[] = [];

  filterReportMode = new FilterReportModel();
  filter: CriterialFilter;
  user: UserModel;
  durationFilter = 3;

  readonly dateFilter: ReportType[] = [
    { label: 'Create Date', value: 'create_date' },
    { label: 'Voucher Date', value: 'voucher_date' },
    { label: 'Complete Date', value: 'complete_date' },
  ];

  readonly durationList = [
    { label: '3 Months', value: 3 },
    { label: '6 Months', value: 6 },
    // { label: '1 Year', value: 12 },
  ];

  readonly reportTypeList: ReportType[] = [
    { label: 'EnterBatch Report', value: 'enterBatch_voucher_report' },
    { label: 'Summary Report', value: 'summary_voucher_report' },
  ];

  reportType: ReportType;
  fileNameReport: string;
  inviableLoading = true;
  checkedFile = false;
  checkedVoucherNo = false;
  record = 0;
  badgePop = false;
  minFromDate: Date;
  maxFromDate: Date;
  minToDate: Date;
  maxToDate: Date;
  rangeHint = '';

  voucherTypeOptions = [
    // { label: 'All', value: 0 },
    { label: 'Payment Voucher', value: 1 },
    { label: 'Journal Voucher', value: 2 },
  ];

  filterForm = new FormGroup({
    fromDate: new FormControl(),
    toDate: new FormControl(),
    paymentTo: new FormControl(),
    user: new FormControl(),
    voucherStatus: new FormControl(),
    selectionDate: new FormControl(),
    CKSNFile: new FormControl(),
    selectionReport: new FormControl(),
    voucherType: new FormControl(),
    voucherNo: new FormControl(),
  });

  private readonly destroy$ = new Subject<void>();
  private recordTimer: any;
  private tooltipEl: HTMLDivElement | null = null;
  private tooltipTimer: any;

  constructor(
    public router: Router,
    private readonly datePip: DateFormatPipe,
    private readonly matSnackbar: MatSnackBar,
    private readonly userService: UserService,
    private readonly predataService: PredataService,
    private readonly voucherService: VoucherService,
    private readonly render: Renderer2,
    private readonly carrierService: CarrierService,
  ) { super(router); }

  ngOnInit(): void {
    this.user = this.session.getLoginSession() as UserModel;
    this.permission = this.user.group.groupPermission.find(res => res.pageID == Criterial.voucherReportPageID);

    if (this.permission && this.permission.isView) {
      this.initFilter();
      this.loadUserList();
      this.getAllCarriers();
      this.getVoucherStatusList();
    } else {
      ComponentUtilities.showNotification('Permission Denied', Criterial.warningNotify);
    }
  }

  ngAfterViewInit(): void {
    this.filterForm.get('fromDate').setValue(new Date());
    this.filterForm.get('toDate').setValue(new Date().toISOString());
    this.filterForm.get('selectionDate').setValue(this.dateFilter[0].value);
    this.filterForm.get('selectionReport').setValue(this.reportTypeList[0]);
    this.filterForm.get('voucherType').setValue(this.voucherTypeOptions[0].value);
    this.reportType = this.reportTypeList[0];
    this.fileNameReport = this.reportTypeList[0].label;
    this.onChangeFilterDate();

    this.filterForm.get('voucherNo').valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe((val: string) => {
        const hasValue = !!(val && val.trim());
        if (hasValue !== this.checkedVoucherNo) {
          this.checkedVoucherNo = hasValue;
        }
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    clearInterval(this.recordTimer);
    clearTimeout(this.tooltipTimer);
    if (this.tooltipEl) {
      document.body.removeChild(this.tooltipEl);
      this.tooltipEl = null;
    }
  }

  private getOrCreateTooltip(): HTMLDivElement {
    if (!this.tooltipEl) {
      this.tooltipEl = document.createElement('div');
      this.tooltipEl.className = 'cell-copy-tooltip';

      const header = document.createElement('div');
      header.className = 'cell-copy-tooltip-header';

      const textEl = document.createElement('span');
      textEl.className = 'cell-copy-tooltip-text';

      const copyBtn = document.createElement('button');
      copyBtn.className = 'cell-copy-tooltip-btn';
      copyBtn.innerHTML = '<span class="material-icons" style="font-size:16px;vertical-align:middle">content_copy</span> Copy';
      copyBtn.addEventListener('click', () => {
        navigator.clipboard.writeText(textEl.textContent ?? '').then(() => {
          copyBtn.innerHTML = '<span class="material-icons" style="font-size:16px;vertical-align:middle">check</span> Copied!';
          copyBtn.classList.add('copied');
          setTimeout(() => {
            copyBtn.innerHTML = '<span class="material-icons" style="font-size:16px;vertical-align:middle">content_copy</span> Copy';
            copyBtn.classList.remove('copied');
          }, 1500);
        });
      });

      header.appendChild(textEl);
      header.appendChild(copyBtn);
      this.tooltipEl.appendChild(header);

      this.tooltipEl.addEventListener('mouseenter', () => clearTimeout(this.tooltipTimer));
      this.tooltipEl.addEventListener('mouseleave', () => { this.tooltipEl.style.display = 'none'; });

      document.body.appendChild(this.tooltipEl);
    }
    return this.tooltipEl;
  }

  initFilter(): void {
    this.filter = new CriterialFilter();
    this.filter.departmentID = this.user.group.departmentID;
    this.filter.isDepartment = this.permission.isDepartment;
    this.filter.isViewAll = this.permission.isViewAll;
    this.filter.userID = Number.parseInt(this.session.getUID());
  }

  getAllCarriers(): void {
    this.carrierService.getAllCarriers()
      .pipe(takeUntil(this.destroy$))
      .subscribe(res => {
        if (res.status === StatusCode.success && res.body.length > 0) {
          res.body.forEach(pt => pt.company = pt.company.toUpperCase());
          this.paymentToList = res.body;
          const pre = new CarrierModel();
          pre.ID = Criterial.allValue;
          pre.company = Criterial.all;
          this.paymentToList.unshift(pre);
          this.filteredPaymentTo = this.filterForm.get('paymentTo').valueChanges.pipe(
            startWith(''),
            map(value => typeof value === 'string' ? value : value?.name ?? ''),
            map(name => name ? this.onFilteredPaymentTo(name) : this.paymentToList.slice()),
            takeUntil(this.destroy$),
          );
          this.filterForm.get('paymentTo').setValue(this.paymentToList[0]);
        }
      });
  }

  displayPaymentTo(paymentTo: CarrierModel): string {
    return paymentTo ? paymentTo.company : '';
  }

  onSelectionPaymentToChanged(event: MatAutocompleteSelectedEvent): void {
    const paymentTo = event.option.value as CarrierModel;
    if (paymentTo) {
      this.filterReportMode.paymentToID = paymentTo.ID;
    }
  }

  onFilteredPaymentTo(val: string): CarrierModel[] {
    return this.paymentToList.filter(pt => pt.company.toLowerCase().includes(val.toLowerCase()));
  }

  loadUserList(): void {
    const hasGroupDepartments = this.user.group.groupDepartment?.length > 0;
    this.filter.isDepartment = this.permission.isDepartment || hasGroupDepartments;
    this.filter.departmentList = hasGroupDepartments
      ? [this.user.group.departmentID, ...this.user.group.groupDepartment.map(gd => gd.departmentID)]
      : [this.user.group.departmentID];

    this.userService.getListUserPaymentVoucher(this.filter)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          if (res.status !== StatusCode.success || !res.body?.length) return;

          const users: UserModel[] = res.body.map(u => {
            u.lastName = u.lastName.toUpperCase();
            u.firstName = u.firstName[0].toUpperCase() + u.firstName.substring(1).toLowerCase();
            return u;
          });

          if (this.permission.isViewAll || this.permission.isDepartment) {
            const allOption = Object.assign(new UserModel(), { ID: Criterial.allValue, firstName: Criterial.all });
            this.userList = [allOption, ...users];
          } else {
            this.userList = users.filter(us => us.ID === this.user.ID);
          }

          this.filteredUser = this.filterForm.get('user').valueChanges.pipe(
            startWith(''),
            map(value => typeof value === 'string' ? value : value?.firstName ?? ''),
            map(name => name ? this.onFilteredUser(name) : this.userList.slice()),
            takeUntil(this.destroy$),
          );
          this.filterForm.get('user').setValue(this.userList[0]);
        },
        error: (err) => {
          console.error('Failed to load user list:', err);
          this.matSnackbar.open('Failed to load user list.', 'Close', { duration: 3000 });
        }
      });
  }

  onFilteredUser(val: string): UserModel[] {
    const search = val.toLowerCase();
    return this.userList.filter(us =>
      (us.firstName.toLowerCase() + ' ' + us.lastName.toLowerCase()).includes(search)
    );
  }

  displayUser(us: UserModel): string {
    if (!us || us.firstName === Criterial.all) return Criterial.all;
    return us.lastName + ' ' + us.firstName;
  }

  onSelectionUserChanged(event: MatAutocompleteSelectedEvent): void {
    const us = event.option.value as UserModel;
    if (us) {
      this.filterReportMode.userID = us.ID;
    }
  }

  getVoucherStatusList(): void {
    this.predataService.getPreDefinedsByCriterial(Criterial.voucher_status)
      .pipe(takeUntil(this.destroy$))
      .subscribe(res => {
        if (res.status === StatusCode.success && res.body.length > 0) {
          this.voucherStatusList = res.body;
          const pre = new PreData();
          pre.ID = Criterial.allValue;
          pre.value = Criterial.all;
          this.voucherStatusList.unshift(pre);
          this.filterForm.get('voucherStatus').setValue(this.voucherStatusList[0].ID);
        }
      });
  }

  onChangeFilterDate(): void {
    const fromDate = new Date(this.filterForm.get('fromDate').value);
    const toDate = new Date(this.filterForm.get('toDate').value);
    this.minFromDate = new Date(toDate.getFullYear(), toDate.getMonth() - this.durationFilter, toDate.getDate());
    this.maxFromDate = new Date(toDate.getFullYear(), toDate.getMonth(), toDate.getDate());
    this.minToDate = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
    this.maxToDate = new Date(fromDate.getFullYear(), fromDate.getMonth() + this.durationFilter, fromDate.getDate());
    this.rangeHint = `${this.formatDate(this.minFromDate)} \u2192 ${this.formatDate(this.maxToDate)}`;
  }

  onChangeDuration(value: number): void {
    this.durationFilter = value;
    this.onChangeFilterDate();
  }

  private formatDate(d: Date): string {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
  }

  reportSelection(event: any): void {
    this.reportType = event.value;
    this.fileNameReport = event.value.label;
  }

  onCheckedFile(checked: boolean): void {
    this.checkedFile = checked;
  }

  onCheckedVoucherNo(checked: boolean): void {
    this.checkedVoucherNo = checked;
    if (!checked) {
      this.filterForm.get('voucherNo').setValue('');
    }
  }

  onClickFilter(): void {
    this.inviableLoading = false;
    this.record = 0;

    this.filterReportMode.fromDate = this.datePip.transform(this.filterForm.get('fromDate').value);
    this.filterReportMode.toDate = this.datePip.transform(this.filterForm.get('toDate').value);
    this.filterReportMode.userID = (this.filterForm.get('user').value as UserModel).ID;
    this.filterReportMode.paymentToID = (this.filterForm.get('paymentTo').value as CarrierModel).ID;

    if (this.checkedFile) {
      this.filterReportMode.selectionDate = 'cksnfile';
      this.filterReportMode.statusID = Criterial.allValue;

    } else if (this.checkedVoucherNo) {
      this.filterReportMode.selectionDate = 'voucherNo';
      this.filterReportMode.statusID = Criterial.allValue;

    } else {
      this.filterReportMode.statusID = this.filterForm.get('voucherStatus').value;
      this.filterReportMode.selectionDate = this.filterForm.get('selectionDate').value;
    }

    const cksnfile = this.filterForm.get('CKSNFile').value;
    this.filterReportMode.CKSNFile = cksnfile ? cksnfile.toUpperCase().trim() : '';

    const voucherTypeID = this.filterForm.get('voucherType').value as number;
    this.filterReportMode.voucherTypeID = voucherTypeID;
    this.filterReportMode.voucherTypeCodes = this.reportType.value === 'enterBatch_voucher_report'
      ? (VOUCHER_TYPE_CODES[voucherTypeID] ?? [])
      : [];

    const voucherNo = this.filterForm.get('voucherNo').value;
    this.filterReportMode.voucherNo = this.checkedVoucherNo && voucherNo ? voucherNo.trim() : '';

    let service$;
    if (this.reportType.value === 'enterBatch_voucher_report') {
      service$ = voucherTypeID === 1
        ? this.voucherService.getVoucherExpenseBatchReport(this.filterReportMode)
        : this.voucherService.getVoucherEnterBatchReport(this.filterReportMode);
    } else {
      service$ = this.voucherService.getVoucherSummaryReport(this.filterReportMode);
    }

    service$.pipe(takeUntil(this.destroy$)).subscribe(res => {
      this.inviableLoading = true;
      if (res.status === StatusCode.success) {

        let reportData = res.body;

        // Apply Bank-to-Expense matching only for expense batch report
        if (this.reportType.value === 'enterBatch_voucher_report') {
          const expenseRows = res.body.filter((row: any) => row.rowType === 'expense');
          const bankRows = res.body.filter((row: any) => row.rowType === 'bank');

          if (voucherTypeID === 1) {
            const matched = this.matchBankToExpense(expenseRows, bankRows);
            reportData = matched.map(({ rowType, voucherID, BankAmount, sortOrder, ...rest }) => rest);

          }
        }

        this.reportingData = reportData;
        this.buildHtmlTable(this.tblVoucherReport, reportData);
        this.animateRecord(reportData.length);
      }
    });
  }

  private animateRecord(target: number): void {
    clearInterval(this.recordTimer);
    const step = Math.ceil(target / 30) || 1;
    let current = 0;
    this.record = 0;
    this.recordTimer = setInterval(() => {
      current = Math.min(current + step, target);
      this.record = current;
      if (current >= target) {
        clearInterval(this.recordTimer);
        this.badgePop = true;
        setTimeout(() => this.badgePop = false, 400);
      }
    }, 20);
  }

  // export report as excel
  async onClickExport(): Promise<void> {
    const data = this.reportingData;
    if (!data || data.length === 0) return;

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Sheet1');
    const usdFmt = '_($* #,##0.00_);_($* (#,##0.00);_($* "-"??_);_(@_)';

    if (this.reportType.value === 'summary_voucher_report') {
      const headers = Object.keys(data[0]);
      const totalCols = headers.length;
      const amountIdx = headers.indexOf('Amount') + 1;
      const balanceIdx = headers.indexOf('Balance') + 1;
      const accountIdx = headers.indexOf('Account') + 1;

      worksheet.columns = headers.map(h => ({ key: h, width: h.length < 10 ? 15 : h.length + 5 }));

      // Title row
      const titleRow = worksheet.addRow([this.fileNameReport]);
      worksheet.mergeCells(titleRow.number, 1, titleRow.number, totalCols);
      titleRow.getCell(1).font = { name: 'Calibri', bold: true, size: 14 };
      titleRow.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };
      titleRow.height = 22;

      // Date range row
      const dateRangeRow = worksheet.addRow([`From: ${this.filterReportMode.fromDate}   To: ${this.filterReportMode.toDate}`]);
      worksheet.mergeCells(dateRangeRow.number, 1, dateRangeRow.number, totalCols);
      dateRangeRow.getCell(1).font = { name: 'Calibri', size: 11 };
      dateRangeRow.getCell(1).alignment = { horizontal: 'center', vertical: 'middle' };

      // Spacer
      worksheet.addRow([]);

      // Header row (from SP keys)
      const headerRow = worksheet.addRow(headers);
      headerRow.height = 20;
      headerRow.eachCell(cell => {
        cell.font = { name: 'Calibri', bold: true, size: 12 };
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
      });

      // Data rows
      let runningBalance = 0;
      data.forEach(item => {
        const amount = Number(String(item['Amount'] ?? '0').replace(/,/g, '')) || 0;
        runningBalance += amount;

        const rowValues = headers.map(h => {
          if (h === 'Amount') return amount;
          if (h === 'Balance') return runningBalance;
          return item[h] ?? '';
        });

        const row = worksheet.addRow(rowValues);
        row.eachCell(cell => { cell.font = { name: 'Calibri', size: 11 }; });
        if (amountIdx > 0) {
          row.getCell(amountIdx).numFmt = usdFmt;
          row.getCell(amountIdx).alignment = { horizontal: 'right' };
        }
        if (balanceIdx > 0) {
          row.getCell(balanceIdx).numFmt = usdFmt;
          row.getCell(balanceIdx).alignment = { horizontal: 'right' };
        }
      });

      // TOTAL row
      const totalRowData = headers.map(h => h === 'Account' ? 'TOTAL' : (h === 'Amount' ? runningBalance : ''));
      const totalRow = worksheet.addRow(totalRowData);
      if (accountIdx > 0) {
        totalRow.getCell(accountIdx).font = { name: 'Calibri', bold: true, size: 12 };
        totalRow.getCell(accountIdx).alignment = { horizontal: 'right' };
      }
      if (amountIdx > 0) {
        totalRow.getCell(amountIdx).numFmt = usdFmt;
        totalRow.getCell(amountIdx).font = { name: 'Calibri', bold: true, size: 12 };
        totalRow.getCell(amountIdx).alignment = { horizontal: 'right' };
      }

    } else if (this.reportType.value === 'enterBatch_voucher_report') {
      const voucherTypeID = this.filterForm.get('voucherType').value as number;
      const headers = Object.keys(data[0]);
      const amountKey = voucherTypeID === 1 ? 'ExpenseAmount' : 'LineAmount';

      worksheet.columns = headers.map(h => ({ key: h, width: h.length < 10 ? 15 : h.length + 5 }));

      const amountColIdx = headers.indexOf(amountKey) + 1;

      const headerRow = worksheet.addRow(headers);
      headerRow.height = 20;
      headerRow.eachCell(cell => {
        cell.font = { name: 'Calibri', bold: true, size: 12 };
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
      });

      data.forEach(item => {
        const rowData = { ...item };
        if (rowData[amountKey] !== undefined) {
          rowData[amountKey] = Number(rowData[amountKey]) || 0;
        }
        const row = worksheet.addRow(headers.map(h => rowData[h]));
        row.eachCell(cell => { cell.font = { name: 'Calibri', size: 11 }; });
        if (amountColIdx > 0) {
          row.getCell(amountColIdx).numFmt = usdFmt;
          row.getCell(amountColIdx).alignment = { horizontal: 'right' };
        }
      });
    }

    const fileName = this.fileNameReport + ' ' + this.datePip.formatdate(new Date(), 'dd-MMM-yyyy');
    const buffer = await workbook.xlsx.writeBuffer();
    FileSaver.saveAs(new Blob([buffer], { type: 'application/octet-stream' }), fileName + '.xlsx');
  }

  private buildHtmlTable(selector: ElementRef, data: any[]): void {
    const columns = this.addAllColumnHeaders(selector, data);
    const tbl = selector.nativeElement as HTMLTableElement;
    const existingBody = tbl.getElementsByTagName('tbody')[0];
    if (existingBody) {
      this.render.removeChild(tbl, existingBody);
    }

    const tbody = document.createElement('tbody');
    const fragment = document.createDocumentFragment();

    data.forEach((item, i) => {
      const row = document.createElement('tr');
      row.classList.add('row-animate');
      row.style.setProperty('--row-delay', `${Math.min(i * 20, 600)}ms`);

      columns.forEach(col => {
        const fullText = String(item[col] ?? '');
        const td = document.createElement('td');
        td.className = 'colwidth';
        const span = document.createElement('span');
        span.className = 'cell-ellipsis';
        span.appendChild(document.createTextNode(fullText));

        span.addEventListener('mouseenter', (e: MouseEvent) => {
          clearTimeout(this.tooltipTimer);
          const tooltip = this.getOrCreateTooltip();
          const textEl = tooltip.querySelector<HTMLSpanElement>('.cell-copy-tooltip-text');
          if (textEl) textEl.textContent = fullText;
          const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
          tooltip.style.display = 'block';
          tooltip.style.top = `${rect.bottom + 6}px`;
          tooltip.style.left = `${rect.left}px`;
        });
        span.addEventListener('mouseleave', () => {
          this.tooltipTimer = setTimeout(() => {
            if (this.tooltipEl) this.tooltipEl.style.display = 'none';
          }, 150);
        });

        td.appendChild(span);
        row.appendChild(td);
      });

      fragment.appendChild(row);
    });

    tbody.appendChild(fragment);
    this.render.appendChild(tbl, tbody);
  }

  private addAllColumnHeaders(selector: ElementRef, data: any[]): string[] {
    const columnSet = Object.keys(data[0] ?? {});
    const thead = document.createElement('thead');
    const headerTr = document.createElement('tr');
    thead.className = 'thead-dark';

    columnSet.forEach(key => {
      const th = document.createElement('th');
      th.appendChild(document.createTextNode(key));
      headerTr.appendChild(th);
    });

    thead.appendChild(headerTr);

    if (selector.nativeElement.tHead) {
      this.render.removeChild(selector.nativeElement, selector.nativeElement.tHead);
    }
    this.render.appendChild(selector.nativeElement, thead);

    return columnSet;
  }

  private matchBankToExpense(expenseRows: any[], bankRows: any[]): any[] {
    const expenseByVoucher = new Map<number, any[]>();
    const bankByVoucher = new Map<number, any[]>();

    // Group expense rows by voucherID
    expenseRows.forEach(row => {
      if (!expenseByVoucher.has(row.voucherID)) {
        expenseByVoucher.set(row.voucherID, []);
      }
      expenseByVoucher.get(row.voucherID)!.push({ ...row, BankAccount: '' });
    });

    // Group bank rows by voucherID
    bankRows.forEach(row => {
      if (!bankByVoucher.has(row.voucherID)) {
        bankByVoucher.set(row.voucherID, []);
      }
      bankByVoucher.get(row.voucherID)!.push({ ...row });
    });

    const result: any[] = [];

    expenseByVoucher.forEach((expenses, voucherID) => {
      // Sort by sortOrder
      const sortedExpenses = expenses.sort((a, b) => a.sortOrder - b.sortOrder);
      const sortedBanks = (bankByVoucher.get(voucherID) || [])
        .sort((a, b) => a.sortOrder - b.sortOrder);

      sortedExpenses.forEach(expense => {
        // Find nearest bank whose sortOrder > expense sortOrder
        const nearestBank = sortedBanks.find(
          bank => bank.sortOrder > expense.sortOrder
        );
        expense.BankAccount = nearestBank ? nearestBank.BankAccount : '';
        result.push(expense);
      });
    });

    return result;
  }

}
