import { Component, ElementRef, OnDestroy, OnInit, Renderer2, ViewChild, AfterViewInit } from '@angular/core';
import { FormControl, FormGroup } from '@angular/forms';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { Observable } from 'rxjs';
import { CustomerModel } from 'src/app/model/customer.model';
import { SessionManagement } from 'src/app/utilities/session_management';
import { Permission } from 'src/app/model/permission.model';
import { UserModel } from 'src/app/model/user.model';
import { Criterial } from 'src/app/services/predata/criterial';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import { UserService } from 'src/app/services/user/user.service';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { map, startWith } from 'rxjs/operators';
import { CustomerService } from 'src/app/services/customer/customer.service';
import { PreData } from 'src/app/model/pre.data';
import { PredataService } from 'src/app/services/predata/predata.service';
import * as ExcelJS from 'exceljs';
import * as FileSaver from 'file-saver';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { DutyTaxService } from 'src/app/services/duty_tax/duty_tax.service';
import { DutyTaxRateService } from 'src/app/services/duty_tax/duty_tax_rate.service';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';

export class FilterReportModel {
  fromDate: Date
  toDate: Date
  customerID: number
  selectionDate: String
  userID: number
  dutyTaxStatusID: number
  CKSNFile: String
}

export interface ReportType {
  value: string
  label: string
}

@Component({
  selector: 'app-duty-tax-report',
  templateUrl: './duty-tax-report.component.html',
  styleUrls: ['./duty-tax-report.component.scss']
})
export class DutyTaxReportComponent implements OnInit, AfterViewInit, OnDestroy {
  userOperationList: UserModel[]
  filteredUserOperation: Observable<UserModel[]>

  customersList: CustomerModel[]
  filteredCustomer: Observable<CustomerModel[]>

  dutyTaxStatusList: PreData[] = []
  reportingData: any[] = []
  billingTypeList: PreData[] = []
  serviceKHRList: PreData[] = []
  soaPrepareReport: PreData;

  filterReportMode = new FilterReportModel()
  session: SessionManagement = new SessionManagement()
  permission: Permission
  filter: CriterialFilter;
  user: UserModel;
  durationFilter = 3; // filter 3 month
  durationList = [
    { label: '3 Months', value: 3 },
    { label: '6 Months', value: 6 },
    // { label: '1 Year', value: 12 },
  ];
  rangeHint: string = '';
  badgePop = false;
  recordTimer: any;
  private tooltipEl: HTMLDivElement | null = null;
  private tooltipTimer: any;

  dateFilter: ReportType[] = [
    { label: "Create Date", value: "create_date" },
    { label: "Request Date", value: "request_date" },
    { label: "Submit Date", value: "submit_date" },
    { label: "Approve Date", value: "approve_date" },
  ]

  reportTypeList: ReportType[] = [
    { label: "Summary Buy Duty Tax", value: "summary_duty_tax_report" },
    { label: "Duty Tax Report", value: "duty_tax_report" }
  ]

  reportType: any;
  fileNameReport: any;
  inviableLoading = true;
  checkedFile = false;
  record = 0;
  isAdd = false;
  minFromDate: Date;
  maxFromDate: Date;
  minToDate: Date;
  maxToDate: Date;
  dutyTaxRate: number = 0;

  filterForm = new FormGroup({
    fromDate: new FormControl(),
    toDate: new FormControl(),
    customer: new FormControl(),
    user: new FormControl(),
    dutyTaxStatus: new FormControl(),
    selectionDate: new FormControl(),
    CKSNFile: new FormControl(),
    selectionReport: new FormControl(),
  });

  @ViewChild('dutyTaxReport', { static: true }) dutyTaxReport: ElementRef;

  constructor(
    private readonly datePip: DateFormatPipe,
    private readonly userService: UserService,
    private readonly customerService: CustomerService,
    private readonly predataService: PredataService,
    private readonly dutyTaxService: DutyTaxService,
    private readonly render: Renderer2,
    private readonly dutyTaxRateService: DutyTaxRateService
  ) { }

  ngOnInit(): void {
    this.user = this.session.getLoginSession() as UserModel;
    this.permission = this.user.group.groupPermission.find(res => res.pageID == Criterial.dutyTaxReport);

    if (this.permission && this.permission.isView) {
      this.initFilter();
      this.loadUser();
      this.loadListCustomers(Criterial.type_of_customer);
      this.getDutyTaxStatusList();
      this.onLoadPreData();
    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  initFilter() {
    this.filter = new CriterialFilter();
    this.filter.departmentID = this.user.group.departmentID;
    this.filter.isDepartment = this.permission.isDepartment;
    this.filter.isViewAll = this.permission.isViewAll;
    this.filter.userID = Number.parseInt(this.session.getUID());
  }

  ngAfterViewInit(): void {
    let fromDate = new Date()
    fromDate.setDate(fromDate.getDate())
    this.filterForm.get("fromDate").setValue(fromDate)
    this.filterForm.get("toDate").setValue(new Date().toISOString())
    this.filterForm.get("selectionDate").setValue(this.dateFilter[0].value)
    this.filterForm.get("selectionReport").setValue(this.reportTypeList[0])
    this.reportType = this.reportTypeList[0]
    this.fileNameReport = this.reportTypeList[0].label
    this.onChangeFilterDate();
  }

  displayCustomer(customer: CustomerModel) { return customer ? (customer.name) : undefined }
  onSelectionCustomerChanged(event: MatAutocompleteSelectedEvent) {
    if (event.option.value) {
      let customer = event.option.value as CustomerModel
      this.filterReportMode.customerID = customer.ID
    }
  }
  onfilteredCustomers(name: String): CustomerModel[] { return this.customersList.filter(cust => (cust.name).toLowerCase().includes(name.toLowerCase()) == true) }

  loadListCustomers(customerType) {
    this.customerService.getCustomerByType(customerType).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        if (customerType == Criterial.type_of_customer) {
          try {
            res.body.forEach(cus => cus.name = cus.name.toUpperCase())
            this.customersList = res.body
            let pre = new CustomerModel()
            pre.ID = Criterial.allValue
            pre.name = Criterial.all
            this.customersList.unshift(pre)
            this.filteredCustomer = this.filterForm.get("customer").valueChanges.pipe(
              startWith(''),
              map(value => typeof value === 'string' ? value : value ? value.name : ''),
              map(name => name ? this.onfilteredCustomers(name) : this.customersList.slice())
            )
            this.filterForm.get("customer").setValue(this.customersList[0])
          } catch (error) {
            console.log(error)
          }
        }
      }
    })
  }

  onfilteredUserOperation(val: string): UserModel[] {
    return this.userOperationList.filter(us => (us.firstName.toLowerCase() + "" + us.lastName.toLowerCase()).includes(val.toLowerCase()))
  }

  displayUserOperation(us: UserModel) {
    if (us == undefined || us.firstName == Criterial.all) {
      return Criterial.all
    }
    else {
      return us ? us.lastName + ' ' + us.firstName : undefined
    }
  }

  onSelectionUserOperationChanged(event) {
    if (event.option.value) {
      let us = event.option.value
      this.filterReportMode.userID = us.ID
    }
  }

  // get user list
  loadUser() {
    this.userService.getListUserDutyTax(this.filter).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        res.body.forEach(user => {
          user.lastName = user.lastName.toUpperCase();
          user.firstName[0].toUpperCase() + user.firstName.substr(1).toLowerCase();
        })
        this.userOperationList = res.body;
        if (this.permission.isViewAll || this.permission.isDepartment) {
          let pre = new UserModel()
          pre.ID = Criterial.allValue
          pre.firstName = Criterial.all
          this.userOperationList.unshift(pre)
        } else {
          this.userOperationList = this.userOperationList.filter(us => (us.ID == this.user.ID));
        }

        this.filteredUserOperation = this.filterForm.get("user").valueChanges.pipe(
          startWith(''),
          map(value => typeof value === 'string' ? value : value ? value.name : ''),
          map(name => name ? this.onfilteredUserOperation(name) : this.userOperationList.slice())
        )
        this.filterForm.get("user").setValue(this.userOperationList[0]);
      }
    })
  }

  // get duty tax status list
  getDutyTaxStatusList() {
    this.predataService.getPreDefinedsByCriterial(Criterial.dutyTax_status).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.dutyTaxStatusList = res.body;
        let pre = new PreData();
        pre.ID = Criterial.allValue;
        pre.value = Criterial.all;
        this.dutyTaxStatusList.unshift(pre);
        this.filterForm.get("dutyTaxStatus").setValue(this.dutyTaxStatusList[0].ID);
      }
    })
  }

  // on set min and max for filter date
  onChangeFilterDate() {
    let fromDate = new Date(this.filterForm.get("fromDate").value);
    let toDate = new Date(this.filterForm.get("toDate").value);
    // set min, max from date
    this.minFromDate = new Date(toDate.getFullYear(), toDate.getMonth() - this.durationFilter, toDate.getDate());
    this.maxFromDate = new Date(toDate.getFullYear(), toDate.getMonth(), toDate.getDate());
    // set min, max to date
    this.minToDate = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
    this.maxToDate = new Date(fromDate.getFullYear(), fromDate.getMonth() + this.durationFilter, fromDate.getDate());
    if (fromDate && toDate) {
      this.rangeHint = `${this.formatDate(fromDate)} – ${this.formatDate(toDate)}`;
    }
  }

  onChangeDuration(value: number) {
    this.durationFilter = value;
    this.onChangeFilterDate();
  }

  animateRecord(target: number) {
    clearInterval(this.recordTimer);
    this.record = 0;
    const steps = 30;
    const increment = Math.ceil(target / steps);
    let current = 0;
    this.recordTimer = setInterval(() => {
      current += increment;
      if (current >= target) {
        this.record = target;
        clearInterval(this.recordTimer);
        this.badgePop = true;
        setTimeout(() => (this.badgePop = false), 400);
      } else {
        this.record = current;
      }
    }, 20);
  }

  formatDate(d: Date): string {
    return d ? d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '';
  }

  // get billing type list
  onLoadPreData() {
    this.dutyTaxRateService.getLatestDutyTaxRate().subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.dutyTaxRate = Number(res.body[0].amount);
      }
    })
  }

  //Select Report Type
  reportSelection($event) {
    this.reportType = $event.value
    this.fileNameReport = $event.value.label
  }

  //Get Report By Booking File Number
  onCheckedFile($event) {
    this.checkedFile = $event
  }

  // filter report
  onClick_filter() {
    this.inviableLoading = false;
    this.record = 0;
    this.filterReportMode.fromDate = this.datePip.transform(this.filterForm.get("fromDate").value);
    this.filterReportMode.toDate = this.datePip.transform(this.filterForm.get("toDate").value);
    let user = this.filterForm.get("user").value as UserModel;
    this.filterReportMode.userID = user.ID;
    let cus = this.filterForm.get("customer").value as CustomerModel;
    this.filterReportMode.customerID = cus.ID;

    if (this.checkedFile) {
      this.filterReportMode.selectionDate = 'cksnfile';
      this.filterReportMode.dutyTaxStatusID = Criterial.allValue;

    } else {
      let billingStatusID = this.filterForm.get("dutyTaxStatus").value;
      this.filterReportMode.dutyTaxStatusID = billingStatusID;

      let selectionDate = this.filterForm.get("selectionDate").value;
      this.filterReportMode.selectionDate = selectionDate;
    }

    let cksnfile = this.filterForm.get('CKSNFile').value;
    this.filterReportMode.CKSNFile = cksnfile ? cksnfile.toUpperCase().trim() : "";

    // console.log(this.filterReportMode);

    if (this.reportType.value == 'summary_duty_tax_report') {
      this.dutyTaxService.getSummaryDutyTaxReport(this.filterReportMode).subscribe(res => {
        this.inviableLoading = true;

        this.reportingData = res.body;
        this.buildHtmlTable(this.dutyTaxReport, res.body);
        this.inviableLoading = true;
        this.animateRecord(res.body.length);
      })
    } else if (this.reportType.value == 'duty_tax_report') {
      this.dutyTaxService.getDutyTaxReport(this.filterReportMode).subscribe(res => {
        this.inviableLoading = true;

        this.reportingData = res.body;
        this.buildHtmlTable(this.dutyTaxReport, res.body);
        this.inviableLoading = true;
        this.animateRecord(res.body.length);
      })
    }
  }

  // export report as excel
  async onClick_export() {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Sheet1');
    // data for export
    const data = this.reportingData;
    const headers = Object.keys(data[0]);

    // custom font with specific column
    if (this.reportType.value == 'summary_duty_tax_report') {
      worksheet.addRow(headers);
      // Apply custom formatting to the headers
      worksheet.getRow(1).eachCell((cell) => {
        cell.font = { name: 'Calibri', bold: true, size: 13 };
      });

      // Add each object as a row
      data.forEach((item) => {
        const row = worksheet.addRow(Object.values(item));
        row.eachCell((cell) => {
          cell.font = { name: 'Calibri', size: 12 };
        });
      });

      worksheet.eachRow((row, rowIndex) => {
        if (rowIndex > 1) {
          let columns_center = [4];
          columns_center.forEach((colIndex) => {
            const cell = row.getCell(colIndex);
            cell.alignment = { horizontal: 'center', vertical: 'middle' };
          })

          // format amount
          let columns = [8];
          columns.forEach((colIndex) => {
            let cell = row.getCell(colIndex);
            if (typeof cell.value === 'string') {
              cell.value = cell.value.replace(/,/g, '');
            }
            if (cell.value !== null && cell.value !== undefined && cell.value !== '') {
              cell.value = Number(cell.value);
              cell.alignment = { horizontal: 'right', vertical: 'middle' };
              cell.numFmt = '_($* #,##0.00_);_($* (#,##0.00);_($* "-"??_);_(@_)';
            }
          })
        }
      })

    } else if (this.reportType.value == 'duty_tax_report') {
      let titleEn = "BUY DUTY & TAX";
      let titleKh = "ទិញពន្ធគយ";
      // add header1
      worksheet.spliceRows(1, 0, []);
      worksheet.mergeCells('A1:J1');
      const headerCell = worksheet.getCell("A1");
      headerCell.value = titleEn + " " + titleKh;
      headerCell.alignment = { horizontal: "center", vertical: "middle" };
      headerCell.font = { bold: true, size: 28 };

      // add header2
      worksheet.spliceRows(2, 0, []);
      worksheet.spliceRows(3, 0, []);
      const headerE3Cell = worksheet.getCell("E3");
      headerE3Cell.value = "TOTAL AMOUNT";
      headerE3Cell.font = { name: 'Calibri', bold: true, size: 20, color: { argb: 'FF0000FF' } };
      headerE3Cell.alignment = { horizontal: "right", vertical: "middle" };
      const headerF3Cell = worksheet.getCell("F3");
      const headerG3Cell = worksheet.getCell("G3");
      const headerH3Cell = worksheet.getCell("H3");
      worksheet.spliceRows(4, 0, []);

      worksheet.addRow(headers);
      const headerRow = worksheet.getRow(5);
      headerRow.eachCell((cell) => {
        if (typeof cell.value === 'string') {
          cell.value = cell.value.replace(/_/g, ' ');
        }
        cell.font = { name: 'Calibri', bold: true, size: 14 };
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
        cell.border = {
          top: { style: "thin" },
          left: { style: "thin" },
          bottom: { style: "thin" },
          right: { style: "thin" },
        };
      });

      headerRow.commit(); // Save changes to the row

      // Add each data as a row
      data.forEach((item) => {
        // Replace null/undefined values with empty string
        const rowValues = Object.values(item).map(v => v == null ? '' : v);
        const row = worksheet.addRow(rowValues);
        row.eachCell((cell, cellIndex) => {
          cell.font = { name: 'Calibri', size: 11 };
          cell.border = {
            top: { style: "thin" },
            left: { style: "thin" },
            bottom: { style: "thin" },
            right: { style: "thin" },
          };

          let columns = [1, 5, 6, 7, 8, 9, 11, 13, 14];
          columns.forEach((colIndex) => {
            const cell = row.getCell(colIndex);
            cell.alignment = { horizontal: 'center', vertical: 'middle' };
          })
        });
      });

      // custom format with specific column
      let total_amountKHR = 0;
      let total_amountUSD = 0;
      worksheet.eachRow((row, rowIndex) => {
        if (rowIndex > 5) {
          // format amount
          let columnsKHR = [6, 13];
          columnsKHR.forEach((colIndex) => {
            const cell = row.getCell(colIndex);
            if (typeof cell.value === 'string') {
              cell.value = cell.value.replace(/,/g, '');
            }
            if (cell.value !== null && cell.value !== undefined && cell.value !== '') {
              cell.value = Number(cell.value);
              cell.alignment = { horizontal: 'right', vertical: 'middle' };
              cell.numFmt = '#,##0';
            }
          })
          // format amount
          let columns = [8];
          columns.forEach((colIndex) => {
            const cell = row.getCell(colIndex);
            if (typeof cell.value === 'string') {
              cell.value = cell.value.replace(/,/g, '');
            }
            if (cell.value !== null && cell.value !== undefined && cell.value !== '') {
              cell.value = Number(cell.value);
              cell.alignment = { horizontal: 'right', vertical: 'middle' };
              cell.numFmt = '_($* #,##0.00_);_($* (#,##0.00);_($* "-"??_);_(@_)';
            }
          })

          // sum amount KHR
          const rowKH = row.getCell(6);
          if (typeof rowKH.value === 'string') {
            rowKH.value = rowKH.value.replace(/,/g, '');
          }
          const amountKH = Number(rowKH.value);
          if (!isNaN(amountKH)) {
            total_amountKHR += amountKH;
          }

          // sum amount USD
          const rowUSD = row.getCell(8);
          if (typeof rowUSD.value === 'string') {
            rowUSD.value = rowUSD.value.replace(/,/g, '');
          }
          const amountUS = Number(rowUSD.value);
          if (!isNaN(amountUS)) {
            total_amountUSD += amountUS;
          }
        }
      });

      headerF3Cell.value = total_amountKHR;
      headerF3Cell.numFmt = '#,##0';
      headerF3Cell.font = { name: 'Calibri', bold: true, size: 20, color: { argb: 'FF0000FF' } };
      headerG3Cell.value = this.dutyTaxRate;
      headerG3Cell.font = { name: 'Calibri', bold: true, size: 20, color: { argb: 'FF0000FF' } };
      headerH3Cell.value = total_amountUSD;
      headerH3Cell.numFmt = '#,##0.00';
      headerH3Cell.font = { name: 'Calibri', bold: true, size: 20, color: { argb: 'FF0000FF' } };
    }

    // Adjust column widths
    worksheet.columns.forEach((column, index) => {
      column.width = headers[index].length < 10 ? 15 : headers[index].length + 5;
    });

    // Save to Excel file
    let fileName = this.fileNameReport + " " + this.datePip.formatdate(new Date(), "dd-MMM-yyyy")
    workbook.xlsx.writeBuffer().then((buffer) => {
      const blob = new Blob([buffer], { type: 'application/octet-stream' });
      FileSaver.saveAs(blob, fileName + '.xlsx');
    });
  }

  ngOnDestroy(): void {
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

  // build Html Table
  buildHtmlTable(selector: ElementRef, data: any[]): void {
    const columns = this.addAllColumnHeaders(selector, data);
    const tbl = selector.nativeElement as HTMLTableElement;
    const existingBody = tbl.getElementsByTagName('tbody')[0];
    if (existingBody) this.render.removeChild(tbl, existingBody);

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

  addAllColumnHeaders(selector: ElementRef, myList) {
    var columnSet = [];
    var newhThead = document.createElement("thead")
    var headerTr = document.createElement("tr");
    newhThead.className = "thead-dark"

    for (var i = 0; i < myList.length; i++) {
      var rowHash = myList[i];
      for (var key in rowHash) {
        if (columnSet.indexOf(key) == -1) {
          columnSet.push(key);
          let th = document.createElement("th")
          let text = document.createTextNode(key)
          th.appendChild(text)
          headerTr.append(th)
        }
      }
    }
    newhThead.appendChild(headerTr)
    if (selector.nativeElement.tHead != null) {
      this.render.removeChild(selector.nativeElement, selector.nativeElement.tHead)
    }
    this.render.appendChild(selector.nativeElement, newhThead);

    return columnSet;
  }
}
