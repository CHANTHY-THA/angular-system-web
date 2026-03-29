import { AfterViewInit, Component, ElementRef, OnDestroy, OnInit, Renderer2, ViewChild } from '@angular/core';
import { FormControl, FormGroup } from '@angular/forms';
import { Observable } from 'rxjs';
import { Permission } from 'src/app/model/permission.model';
import { PreData } from 'src/app/model/pre.data';
import { UserModel } from 'src/app/model/user.model';
import { Criterial } from 'src/app/services/predata/criterial';
import { UserService } from 'src/app/services/user/user.service';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { SessionManagement } from 'src/app/utilities/session_management';
import { map, startWith } from 'rxjs/operators';
import { PredataService } from 'src/app/services/predata/predata.service';
import * as XLSX from 'xlsx';
import { ThcRequestExpenseService } from 'src/app/services/thcrequest_expense/thcrequest.service';
import { SelectionFilter } from '../booking-report/booking-report.component';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';

export class FilterReportModel {
  fromDate: Date
  toDate: Date
  userOperationID: number
  thcStatusID: number
  selectionDate: String
  CKSNFile: String
}

@Component({
  selector: 'app-thc-report',
  templateUrl: './thc-report.component.html',
  styleUrls: ['./thc-report.component.scss']
})
export class ThcReportComponent implements OnInit, AfterViewInit, OnDestroy {
  fileNameReport: any;
  reportType: any;
  inviableLoading = true;
  isAdd = false;
  checked = false;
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

  userOperationList: UserModel[]
  filteredUserOperation: Observable<UserModel[]>
  thcStatusesReport: PreData[] = []
  expenseStatusesReport: PreData[] = []
  reportingThcData: any[]

  @ViewChild('ThcReport', { static: true }) ThcReport: ElementRef;

  filterReportMode = new FilterReportModel();
  filter: CriterialFilter;
  session: SessionManagement = new SessionManagement();
  permission: Permission;
  user: UserModel;

  dateFilter: SelectionFilter[] = [
    { label: "Create Date", value: "create_date" },
    { label: "Request Date", value: "request_date" },
    { label: "Approve Date", value: "approve_date" },
    { label: "Complete Date", value: "complete_date" }
  ]

  reportTypeList: SelectionFilter[] = [
    { label: "EnterBatch Report", value: "EnterBatch_Report" },
    { label: "Summary Advance", value: "Summary_Report" },
    { label: "Deposit Container", value: "Deposit_Report" },
  ]

  filterForm = new FormGroup({
    fromDate: new FormControl(),
    toDate: new FormControl(),
    selectionDate: new FormControl(),
    userOperation: new FormControl(),
    thcStatus: new FormControl(),
    CKSNFile: new FormControl(),
    selectionReport: new FormControl(),
  });

  constructor(
    private readonly userService: UserService,
    private readonly predataService: PredataService,
    private readonly datePip: DateFormatPipe,
    private readonly thcService: ThcRequestExpenseService,
    private readonly render: Renderer2
  ) { }

  ngOnInit(): void {
    this.user = this.session.getLoginSession() as UserModel;
    this.permission = this.user.group.groupPermission.find(res => res.pageID == Criterial.thcRequestReportID);

    if (this.permission && this.permission.isView) {
      this.initFilter();
      this.loadOperationUser();
      this.loadPreData();

    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  // init filter data
  initFilter() {
    this.filter = new CriterialFilter();
    this.filter.isDepartment = this.permission.isDepartment;
    this.filter.departmentID = this.user.group.departmentID;
    this.filter.isViewAll = this.permission.isViewAll;
    this.filter.operationID = this.user.ID;
  }

  ngAfterViewInit(): void {
    let fromDate = new Date()
    fromDate.setDate(fromDate.getDate())
    this.filterForm.get("fromDate").setValue(fromDate)
    this.filterForm.get("toDate").setValue(new Date().toISOString())
    this.filterForm.get("selectionDate").setValue(this.dateFilter[0].value)
    this.reportType = this.reportTypeList[0]
    this.fileNameReport = this.reportTypeList[0].label
    this.onChangeFilterDate();
  }

  loadOperationUser() {
    this.userService.getListOperationThcRequest(this.filter).subscribe(res => {
      if (res.status !== StatusCode.success || res.body.length === 0) return;

      // normalize display names before building the list
      const users: UserModel[] = res.body.map(us => this.formatUserName(us));

      if (this.permission.isViewAll || this.permission.isDepartment) {
        const allOption = Object.assign(new UserModel(), { ID: Criterial.allValue, firstName: Criterial.all });
        this.userOperationList = [allOption, ...users];
      } else {
        this.userOperationList = users.filter(us => us.ID === this.user.ID);
      }

      this.filteredUserOperation = this.filterForm.get("userOperation").valueChanges.pipe(
        startWith(''),
        map(value => typeof value === 'string' ? value : value ? value.firstName : ''),
        map(name => name ? this.onfilteredUserOperation(name) : this.userOperationList.slice())
      );

      this.filterForm.get("userOperation").setValue(this.userOperationList[0]);
    });
  }

  private formatUserName(us: UserModel): UserModel {
    us.firstName = us.firstName.toLowerCase();
    us.firstName = us.firstName[0].toUpperCase() + us.firstName.slice(1);
    us.lastName = us.lastName.toUpperCase();
    return us;
  }

  onfilteredUserOperation(val: string): UserModel[] { return this.userOperationList.filter(us => (us.firstName.toLowerCase() + "" + us.lastName.toLowerCase()).includes(val.toLowerCase())) }

  displayThcOperation(us: UserModel) {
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

  loadPreData() {
    this.predataService.getPreDefinedsByCriterial(Criterial.expense_status).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.expenseStatusesReport = res.body
        let pre = new PreData()
        pre.ID = Criterial.allValue
        pre.value = Criterial.all
        this.expenseStatusesReport.unshift(pre)
        this.filterForm.get("thcStatus").setValue(this.expenseStatusesReport[0].ID)
      }
    })
  }

  //Filter Report By File
  checkboxCKSNFiLE($event) {
    this.checked = $event
  }

  //Selection Report Type
  reportSelection($event) {
    this.reportType = $event.value
    this.fileNameReport = $event.value.label
  }

  //On Filter Report
  onClick_filter() {
    this.inviableLoading = false;
    this.filterReportMode.fromDate = this.datePip.transform(this.filterForm.get("fromDate").value)
    this.filterReportMode.toDate = this.datePip.transform(this.filterForm.get("toDate").value)

    let usOp = this.filterForm.get("userOperation").value as UserModel
    this.filterReportMode.userOperationID = usOp.ID

    let thcStatusID = this.filterForm.get("thcStatus").value
    this.filterReportMode.thcStatusID = thcStatusID

    if (this.checked) {
      this.filterReportMode.selectionDate = 'cksnfile'
    } else {
      let selectionDate = this.filterForm.get("selectionDate").value;
      this.filterReportMode.selectionDate = selectionDate;
    }

    this.filterReportMode.CKSNFile = this.filterForm.value.CKSNFile != null ? this.filterForm.value.CKSNFile.toUpperCase().trim() : '';

    if (this.reportType.value == 'EnterBatch_Report') {
      this.thcService.getthcEnterBatchReport(this.filterReportMode).subscribe(res => {
        res.body.forEach(thc => {
          if (thc.SERVICE_NAME == null) {
            thc.SERVICE_NAME = thc.DESCRIPTION;
          }

          if (thc.SERVICE_NAME == null) {
            thc["ExpenseDesc"] = "Deposit CTN: " + thc["ExpenseDesc"];
          } else {
            thc["ExpenseDesc"] = thc.SERVICE_NAME + ": " + thc["ExpenseDesc"];
          }

          delete thc.DESCRIPTION;
          delete thc.SERVICE_NAME;
        })

        this.reportingThcData = res.body
        this.buildHtmlTable(this.ThcReport, res.body)
        this.inviableLoading = true;
        this.animateRecord(res.body.length);
      })

    } else if (this.reportType.value == 'Summary_Report') {
      this.thcService.getthcExpenseSummaryReport(this.filterReportMode).subscribe(res => {
        this.reportingThcData = res.body
        this.buildHtmlTable(this.ThcReport, res.body)
        this.inviableLoading = true;
        this.isAdd = true;
        this.animateRecord(res.body.length);
      })

    } else if (this.reportType.value == 'Deposit_Report') {
      this.thcService.getthcDepositContainerReport(this.filterReportMode).subscribe(res => {
        // =======================Group and sum number of THC Request==============
        let result = res.body.reduce((item, curr) => {
          let index = item.findIndex(x => x.ID === curr.ID);
          if (index === -1) {

            if (curr["AMOUNT (USD)"] > 0) {
              item.push(curr);
            }

          } else {
            item[index]['AMOUNT (USD)'] = Number(item[index].AMOUNT) + Number(curr.AMOUNT);
            item[index]['CONTAINER #'] = item[index]['CONTAINER #'] + "/" + curr['CONTAINER #']
          }

          return item;
        }, [])

        res.body.forEach(d => { delete d.ID; delete d.AMOUNT });

        this.reportingThcData = result
        this.buildHtmlTable(this.ThcReport, result)
        this.inviableLoading = true;
        this.animateRecord(result.length);
      })
    }
  }

  //Export the report as Excel
  onClick_export() {
    let data = this.reportingThcData

    if (this.reportType.value == 'Summary_Report') {
      let totalExpense = 0
      let header: any = {};
      this.reportingThcData.forEach(ex => {
        totalExpense = totalExpense + Number(ex.AMOUNT)
      })

      let columnSet = [];
      for (var i = 0; i < this.reportingThcData.length; i++) {
        var rowHash = this.reportingThcData[i];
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
        this.reportingThcData.push(header)
      }

      data = this.reportingThcData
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

}
