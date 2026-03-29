import { AfterViewInit, Component, ElementRef, OnDestroy, OnInit, Renderer2, ViewChild } from '@angular/core';
import { FormControl, FormGroup } from '@angular/forms';
import { Observable } from 'rxjs';
import { map, startWith } from 'rxjs/operators';
import { OfficeModel } from 'src/app/model/office.model';
import { PreData } from 'src/app/model/pre.data';
import { UserModel } from 'src/app/model/user.model';
import { ExpenseRequest } from 'src/app/services/expenseoperation/expense.service';
import { OfficeService } from 'src/app/services/offices/office.service';
import { Criterial } from 'src/app/services/predata/criterial';
import { PredataService } from 'src/app/services/predata/predata.service';
import { UserService } from 'src/app/services/user/user.service';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import { SessionManagement } from 'src/app/utilities/session_management';
import { StatusCode } from 'src/app/utilities/StatusCode';
import * as XLSX from 'xlsx';
import { SelectionFilter } from '../booking-report/booking-report.component';
import { JWTHelper } from 'src/app/utilities/jwt';
import { environment_portal } from "src/environments/environment-portal.uat"
import { BaseComponent } from '../../baseComponent';
import { Router } from '@angular/router';
import { PartnerPortalService } from 'src/app/services/partnerPortal/partnerPortal.service';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';
import { MatSnackBar } from '@angular/material/snack-bar';

export class FilterReportModel {
  fromDate: Date;
  toDate: Date;
  userOperationID: number;
  expenseStatusID: number;
  officeID: number;
  selectionDate: string;
  CKSNFile: string;
}

@Component({
  selector: 'app-expense-report',
  templateUrl: './expense-report.component.html',
  styleUrls: ['./expense-report.component.scss']
})
export class ExpenseReportComponent extends BaseComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('expenseReport', { static: true }) expenseReport: ElementRef;

  filterReportMode = new FilterReportModel();
  fileNameReport: any;
  reportType: any;
  inviableLoading = true;
  checked = false;

  reportingExpenseData: any[] = [];
  userOperationList: UserModel[];
  filteredUserOperation: Observable<UserModel[]>;
  expenseStatusesReport: PreData[] = [];
  officeList: OfficeModel[] = [];
  isAdd = false;
  record = 0;
  minFromDate: Date;
  maxFromDate: Date;
  minToDate: Date;
  maxToDate: Date;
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

  dateFilter: SelectionFilter[] = [
    { label: "Create Date", value: "create_date" },
    { label: "Clearance Date", value: "clearance_date" },
    { label: "Submit Date", value: "submit_date" },
    { label: "Approve Date", value: "approve_date" },
    { label: "Complete Date", value: "complete_date" }
  ]

  reportTypeList: SelectionFilter[] = [
    { label: "EnterBatch Report", value: "EnterBatch_Report" },
    { label: "EnterBatch Partner Report", value: "EnterBatch_Partner_Report" },
    { label: "Summary Advance", value: "Summary_Advance_Report" },
    { label: "Expense Report", value: "Expense_Report" },
    { label: "Expense Partner Report", value: "Expense_Partner_Report" },
    { label: "Customer Job Report", value: "Customer_Job_Report" },
  ]

  filterForm = new FormGroup({
    fromDate: new FormControl(),
    toDate: new FormControl(),
    selectionDate: new FormControl(),
    userOperation: new FormControl(),
    expenseStatus: new FormControl(),
    office: new FormControl(),
    CKSNFile: new FormControl(),
    selectionReport: new FormControl()
  });

  constructor(
    public router: Router,
    private readonly userService: UserService,
    private readonly predataService: PredataService,
    private readonly officeService: OfficeService,
    private readonly datePip: DateFormatPipe,
    private readonly expenseService: ExpenseRequest,
    private readonly render: Renderer2,
    private readonly jwtService: JWTHelper,
    private readonly sessionService: SessionManagement,
    private readonly partnerPortalService: PartnerPortalService,
    private readonly matSnackbar: MatSnackBar,
  ) { super(router) }

  ngOnInit(): void {
    this.user = this.session.getLoginSession() as UserModel;
    this.permission = this.user.group.groupPermission.find(res => res.pageID == Criterial.expenseReport);

    if (this.permission && this.permission.isView) {
      this.loadOperationUser();
      this.getExpenseStatusReport();
      this.getOfficeList();

    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  ngAfterViewInit(): void {
    let fromDate = new Date();
    fromDate.setDate(fromDate.getDate() - 30); // 1 months
    this.filterForm.get("fromDate").setValue(fromDate);
    this.filterForm.get("toDate").setValue(new Date().toISOString());
    this.filterForm.get("selectionDate").setValue(this.dateFilter[0].value);
    this.reportType = this.reportTypeList[0];
    this.fileNameReport = this.reportTypeList[0].label;
    this.onChangeFilterDate();
  }

  loadOperationUser() {
    let filter = { "operationID": this.user.ID, "isViewAll": this.permission.isViewAll }
    this.userService.getListOperationExpense(filter).subscribe(res => {
      if (res.status == StatusCode.success) {
        this.userOperationList = res.body
        if (this.permission.isViewAll) {
          let pre = new UserModel();
          pre.ID = Criterial.allValue;
          pre.firstName = Criterial.all;
          this.userOperationList.unshift(pre);
        }

        this.filteredUserOperation = this.filterForm.get("userOperation").valueChanges.pipe(
          startWith(''),
          map(value => typeof value === 'string' ? value : value ? value.name : ''),
          map(name => name ? this.onfilteredUserOperation(name) : this.userOperationList.slice())
        )

        this.filterForm.get("userOperation").setValue(this.userOperationList[0])
      }
    })
  }

  async getPartnerUserList() {
    const status = await this.loginPortal();
    if (status) {
      let filter = {
        userID: this.user.ID,
        isViewAll: this.permission.isViewAll
      };

      this.partnerPortalService.getPartnerUserList(filter).subscribe(res => {
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.userOperationList = res.body
          if (this.permission.isViewAll) {
            let pre = new UserModel();
            pre.ID = Criterial.allValue;
            pre.firstName = Criterial.all;
            this.userOperationList.unshift(pre);
          }

          this.filteredUserOperation = this.filterForm.get("userOperation").valueChanges.pipe(
            startWith(''),
            map(value => typeof value === 'string' ? value : value ? value.name : ''),
            map(name => name ? this.onfilteredUserOperation(name) : this.userOperationList.slice())
          )

          this.filterForm.get("userOperation").setValue(this.userOperationList[0])
        }
      });

    } else {
      console.log("You can't login to partner!");
    }
  }

  async getPartnerPortalStatus() {
    const status = await this.loginPortal();
    if (status) {
      this.partnerPortalService.getPartnerPortalStatus(Criterial.portal_status).subscribe((res) => {
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.expenseStatusesReport = res.body;
          let pre = new PreData();
          pre.ID = Criterial.allValue;
          pre.value = Criterial.all;
          this.expenseStatusesReport.unshift(pre);
          this.filterForm.get("expenseStatus").setValue(this.expenseStatusesReport[0].ID);
        }
      });
    } else {
      console.log("You can't login to partner!");
    }
  }

  async getPartnerPortalOffice() {
    const status = await this.loginPortal();
    if (status) {
      this.partnerPortalService.getPartnerPortalOffice().subscribe((res) => {
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.officeList = res.body;
          if (this.permission.isViewAll) {
            let pre = new OfficeModel();
            pre.ID = Criterial.allValue;
            pre.Name = Criterial.all;
            this.officeList.unshift(pre);

          } else {
            this.officeList = res.body.filter(off => off.ID == this.user.office.ID);
          }
          this.filterForm.get("office").setValue(this.officeList[0].ID);
        }
      });

    } else {
      console.log("You can't login to partner!");
    }
  }

  onfilteredUserOperation(val: string): UserModel[] { return this.userOperationList.filter(us => (us.firstName.toLowerCase() + "" + us.lastName.toLowerCase()).includes(val.toLowerCase())) }

  displayFNUserOperation(us: UserModel) {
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
      this.filterReportMode.userOperationID = us.ID
    }
  }

  getExpenseStatusReport() {
    this.predataService.getPreDefinedsByCriterial(Criterial.expense_status).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.expenseStatusesReport = res.body;
        let pre = new PreData();
        pre.ID = Criterial.allValue;
        pre.value = Criterial.all;
        this.expenseStatusesReport.unshift(pre);
        this.filterForm.get("expenseStatus").setValue(this.expenseStatusesReport[0].ID);
      }
    })
  }

  getOfficeList() {
    this.officeService.getAllOffices().subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.officeList = res.body;
        if (this.permission.isViewAll) {
          let pre = new OfficeModel();
          pre.ID = Criterial.allValue;
          pre.Name = Criterial.all;
          this.officeList.unshift(pre);

        } else {
          this.officeList = res.body.filter(off => off.ID == this.user.office.ID);
        }
        this.filterForm.get("office").setValue(this.officeList[0].ID);
      }
    })
  }

  reportSelection($event) {
    this.reportType = $event.value;
    this.fileNameReport = $event.value.label;

    if (this.reportType.value == 'EnterBatch_Partner_Report' || this.reportType.value == 'Expense_Partner_Report') {
      this.getPartnerUserList();
      this.getPartnerPortalStatus();
      this.getPartnerPortalOffice();

    } else {
      this.loadOperationUser();
      this.getExpenseStatusReport();
      this.getOfficeList();
    }
  }

  checkExpenseCKSNFiLE($event) {
    this.checked = $event;
  }

  async onClick_filter() {
    this.inviableLoading = false;
    this.filterReportMode.fromDate = this.datePip.transform(this.filterForm.get("fromDate").value);
    this.filterReportMode.toDate = this.datePip.transform(this.filterForm.get("toDate").value);

    let usOp = this.filterForm.get("userOperation").value as UserModel;
    this.filterReportMode.userOperationID = usOp.ID;

    let exStatusID = this.filterForm.get("expenseStatus").value;
    this.filterReportMode.expenseStatusID = exStatusID;

    let officeID = this.filterForm.get("office").value;
    this.filterReportMode.officeID = officeID;

    if (this.checked) {
      this.filterReportMode.selectionDate = 'cksnfile';
    } else {
      let selectionDate = this.filterForm.get("selectionDate").value;
      this.filterReportMode.selectionDate = selectionDate;
    }

    this.filterReportMode.CKSNFile = this.filterForm.value.CKSNFile != null ? this.filterForm.value.CKSNFile.toUpperCase().trim() : '';

    // console.log(this.filterReportMode);

    if (this.reportType.value == 'EnterBatch_Report') {
      this.expenseService.getEnterBatchReport(this.filterReportMode).subscribe(res => {
        this.reportingExpenseData = res.body;
        this.buildHtmlTable(this.expenseReport, res.body);
        this.inviableLoading = true;
        this.animateRecord(res.body.length);
      })

    } else if (this.reportType.value == 'EnterBatch_Partner_Report') {
      const status = await this.loginPortal();
      if (status) {
        try {
          this.partnerPortalService.getEnterBatchPartnerReport(this.filterReportMode).subscribe({
            next: res => {
              this.reportingExpenseData = res.body;
              this.buildHtmlTable(this.expenseReport, res.body);
              this.inviableLoading = true;
              this.animateRecord(res.body.length);
            },
            error: err => {
              if (err.status === 404) {
                console.warn('Endpoint not found');
                this.inviableLoading = true;
                this.matSnackbar.open('Report service is not available', 'Close', {
                  horizontalPosition: 'right',
                  verticalPosition: 'bottom',
                });
              }
            }
          })

        } catch (error) {
          console.log(error);
          this.inviableLoading = true;
        }

      } else {
        console.log("You can't login to partner!");
      }

    } else if (this.reportType.value == 'Expense_Partner_Report') {
      const status = await this.loginPortal();
      if (status) {
        try {
          this.partnerPortalService.getExpensePartnerReport(this.filterReportMode).subscribe({
            next: res => {
              this.reportingExpenseData = res.body;
              this.buildHtmlTable(this.expenseReport, res.body);
              this.inviableLoading = true;
              this.animateRecord(res.body.length);
            },
            error: err => {
              if (err.status === 404) {
                console.warn('Endpoint not found');
                this.inviableLoading = true;
                this.matSnackbar.open('Report service is not available', 'Close', {
                  horizontalPosition: 'right',
                  verticalPosition: 'bottom',
                });
              }
            }
          })

        } catch (error) {
          console.log(error);
          this.inviableLoading = true;
        }

      } else {
        console.log("You can't login to partner!");
      }

    } else if (this.reportType.value == 'Summary_Advance_Report') {
      this.expenseService.getExpenseSummaryReport(this.filterReportMode).subscribe(res => {
        this.reportingExpenseData = res.body
        this.buildHtmlTable(this.expenseReport, res.body)
        this.inviableLoading = true
        this.isAdd = true;
        this.animateRecord(res.body.length);
      })

    } else if (this.reportType.value == 'Expense_Report') {
      this.expenseService.getExpenseReport(this.filterReportMode).subscribe(res => {
        this.reportingExpenseData = res.body
        this.buildHtmlTable(this.expenseReport, res.body)
        this.inviableLoading = true;
        this.animateRecord(res.body.length);
      })

    } else if (this.reportType.value == 'Customer_Job_Report') {
      this.expenseService.getCustomerJobReport(this.filterReportMode).subscribe(res => {
        this.reportingExpenseData = res.body
        this.buildHtmlTable(this.expenseReport, res.body)
        this.inviableLoading = true;
        this.animateRecord(res.body.length);
      })
    }
  }

  onClick_export() {
    let data = this.reportingExpenseData

    if (this.reportType.value == 'Summary_Advance_Report') {
      let totalExpense = 0
      let header: any = {};
      this.reportingExpenseData.forEach(ex => {
        totalExpense = totalExpense + Number(ex.AMOUNT)
      })

      let columnSet = [];
      for (var i = 0; i < this.reportingExpenseData.length; i++) {
        var rowHash = this.reportingExpenseData[i];
        for (var key in rowHash) {
          if (columnSet.indexOf(key) == -1) {
            columnSet.push(key);
            header[key] = '';
          }
        }
      }

      if (header.MEMO != undefined) {
        header.MEMO = 'TOTAL AMOUNT';
      }

      if (header.AMOUNT != undefined) {
        header.AMOUNT = "$ " + Number(totalExpense);
      }

      if (this.isAdd) {
        this.isAdd = false;
        this.reportingExpenseData.push(header)
      }

      data = this.reportingExpenseData
    }

    const ws: XLSX.WorkSheet = XLSX.utils.json_to_sheet(data);
    /* generate workbook and add the worksheet */
    const wb: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
    /* save to file */
    let fileName = this.fileNameReport + " " + this.datePip.formatdate(new Date(), 'dd-MMM-yyyy')
    XLSX.writeFile(wb, fileName + '.xlsx');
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

  //   // Adds a header row to the table and returns the set of columns.
  //   // Need to do union of keys from all records as some records may not contain
  //   // all records.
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

  async loginPortal(): Promise<boolean> {
    let portal_token = this.sessionService.getAcTokenPortal();
    let isTokenExpired = portal_token ? this.jwtService.isTokenExpired(portal_token) : true;

    if (isTokenExpired) {
      let user = new UserModel();
      user.userName = environment_portal.portal_user;
      user.password = environment_portal.portal_password;
      return new Promise((resolve) => {
        this.userService.loginPortal(user).subscribe(res => {
          if (res.status === StatusCode.success) {
            let token = res.body[0].access_token;
            this.sessionService.setAcTokenPortal(token);
          } else {
            console.log(res);
          }
          resolve(true);
        }, () => resolve(false));
      });
    }
    return Promise.resolve(true);
  }

}

