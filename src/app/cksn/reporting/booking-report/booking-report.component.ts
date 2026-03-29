import { Component, OnInit, AfterViewInit, ElementRef, ViewChild, Renderer2, OnDestroy } from '@angular/core';
import { CustomerModel } from 'src/app/model/customer.model';
import { Observable, Subject } from 'rxjs';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { Criterial } from 'src/app/services/predata/criterial';
import { map, startWith, takeUntil } from 'rxjs/operators';
import { CustomerService } from 'src/app/services/customer/customer.service';
import { FormControl, FormGroup } from '@angular/forms';
import { BusinessPartnerModel } from 'src/app/model/businesspartner.model';
import { BusinessPartnerService } from 'src/app/services/business/business-partner.service';
import { UserService } from 'src/app/services/user/user.service';
import { UserModel } from 'src/app/model/user.model';
import { PreData } from 'src/app/model/pre.data';
import { PredataService } from 'src/app/services/predata/predata.service';
import { BookingService } from 'src/app/services/booking/booking.service';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import { ReportService } from '../../../services/report-service.service';
import { SessionManagement } from 'src/app/utilities/session_management';
import { Permission } from 'src/app/model/permission.model';
import * as ExcelJS from 'exceljs';
import * as FileSaver from 'file-saver';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { DepartmentModel } from 'src/app/model/department.model';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';

export class FilterReportModel {
  customerID: number
  fromDate: Date
  toDate: Date
  lastUpdate: Date
  selectionDate: string
  bizPartnerID: number
  userOperationID: number
  bookingStatusID: number
  borderID: number
  CKSNFile: string
  departmentID: number
  isDepartment: any = false
  isViewAll: any = false
}

export interface SelectionFilter {
  value: string
  label: string
}

export interface SelectionReportType {
  value: string
  label: string
  mode: string
}

@Component({
  selector: 'app-booking-report',
  templateUrl: './booking-report.component.html',
  styleUrls: ['./booking-report.component.scss']
})
export class BookingReportComponent implements OnInit, AfterViewInit, OnDestroy {
  dateFilter: SelectionFilter[] = [
    { label: "Create date", value: "create_date" },
    { label: "Clearance Date", value: "clearance" },
    { label: "ETA Border", value: "eta_border" },
    { label: "Last Update", value: "last_update" },
    { label: "Pickup Date", value: "pick_date" }
  ]

  reportTypeList: SelectionReportType[] = [
    { label: "Air Console Report", value: "Import_Console_Report", mode: "Air" },
    { label: "Booking Report", value: "Booking_Report", mode: "Import" },
    { label: "Import Console Report", value: "Import_Console_Report", mode: "Import" },
    { label: "Export Console Report", value: "Export_Console_Report", mode: "Export" },
    { label: "Export Laden Daily Report", value: "Export_Laden_Daily_Report", mode: "Export" },
    { label: "Empty Report", value: "Empty_Return_Report", mode: "Domestic" },
    { label: "EIR Report", value: "EIR_Report", mode: "Domestic" },
    { label: "New Booking Report", value: "New_booking_Report", mode: "Import" },
  ]

  fileNameReport: any;
  reportType: any;
  inviableLoading = true;
  checked = false;
  customersList: CustomerModel[]
  filteredCustomer: Observable<CustomerModel[]>
  record = 0;
  badgePop = false;
  minFromDate: Date;
  maxFromDate: Date;
  minToDate: Date;
  maxToDate: Date;
  businessPartnerList: BusinessPartnerModel[]
  filteredbusinessPartner: Observable<BusinessPartnerModel[]>
  userOperationList: UserModel[]
  filteredUserOperation: Observable<UserModel[]>
  bookingStatusList: PreData[] = []
  borderList: PreData[] = []
  reportingData: any[] = []
  @ViewChild('bookingReport', { static: true }) bookingReport: ElementRef;

  filterForm = new FormGroup({
    customer: new FormControl(),
    fromDate: new FormControl(),
    toDate: new FormControl(),
    bizPartner: new FormControl(),
    userOperation: new FormControl(),
    bookingStatus: new FormControl(),
    selectionDate: new FormControl(),
    border: new FormControl(),
    CKSNFile: new FormControl(),
    lastUpdate: new FormControl(),
    selectionReport: new FormControl(),
  });

  filterReportMode = new FilterReportModel()
  session: SessionManagement = new SessionManagement()
  permission: Permission
  filter: CriterialFilter
  user: UserModel;
  department: DepartmentModel;
  durationFilter = 3;

  readonly durationList = [
    { label: '3 Months', value: 3 },
    { label: '6 Months', value: 6 },
    // { label: '1 Year', value: 12 },
  ];

  rangeHint = '';

  private readonly destroy$ = new Subject<void>();
  private recordTimer: any;
  private tooltipEl: HTMLDivElement | null = null;
  private tooltipTimer: any;

  constructor(
    private readonly customerService: CustomerService,
    private readonly buesinessPartnerService: BusinessPartnerService,
    private readonly userService: UserService,
    private readonly predataService: PredataService,
    private readonly bookingService: BookingService,
    private readonly reportService: ReportService,
    private readonly datePip: DateFormatPipe,
    private readonly render: Renderer2
  ) { }

  ngOnInit() {
    this.user = this.session.getLoginSession() as UserModel;
    this.department = this.user.group.department;
    this.permission = this.user.group.groupPermission.find(res => res.pageID == Criterial.report);

    if (this.permission && this.permission.isView) {
      this.initFilter();
      this.loadListCustomers(Criterial.type_of_customer);
      this.loadBusinessPartners();
      this.loadOperationUser();
      this.getBookingStatusList();
      this.getBorderList();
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
    let lastUpdate = new Date()
    fromDate.setDate(fromDate.getDate())
    lastUpdate.setDate(lastUpdate.getDate() - 1)
    this.filterForm.get("fromDate").setValue(fromDate)
    this.filterForm.get("toDate").setValue(new Date().toISOString())
    this.filterForm.get("selectionDate").setValue(this.dateFilter[0].value)
    this.filterForm.get("lastUpdate").setValue(lastUpdate)
    this.onChangeFilterDate();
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

  async loadPreData() {
    const departmentType = this.department.departmentType;
    const departmentModeList = await this.getDepartmentMode();
    const matched = departmentModeList.find(el =>
      el.value.toLowerCase().includes(departmentType?.value.toLowerCase())
    );

    if (!matched && !this.permission.isViewAll) {
      console.warn('[loadPreData] No mode matched for departmentType:', departmentType?.value,
        '| available modes:', departmentModeList.map(el => el.value));
      this.fileNameReport = this.reportTypeList[0].label;
      this.reportType = this.reportTypeList[0];
      return;
    }

    if (matched) {
      if (matched.value === 'Domestic') {
        this.reportTypeList = this.reportTypeList.filter(el =>
          el.mode.toLowerCase().includes(departmentType.value.toLowerCase()) ||
          el.mode === 'Import' ||
          el.mode === 'Export'
        );

      } else if (matched.value === 'Air') {
        this.reportTypeList = this.reportTypeList.filter(el =>
          el.mode === 'Air' || el.mode === 'Export'
        );

      } else if (matched.value === 'Export') {
        this.reportTypeList = this.reportTypeList.filter(el =>
          el.mode.toLowerCase().includes(departmentType.value.toLowerCase())
        );

      } else if (matched.value === 'Import') {
        this.reportTypeList = this.reportTypeList.filter(el =>
          el.mode.toLowerCase().includes(departmentType.value.toLowerCase())
        );

      } else {
        this.reportTypeList = this.reportTypeList.filter(el =>
          el.mode.toLowerCase().includes(departmentType.value.toLowerCase())
        );
      }
    }

    this.fileNameReport = this.reportTypeList[0].label;
    this.reportType = this.reportTypeList[0];
    this.filterForm.get('selectionReport').setValue(this.reportTypeList[0]);
  }

  getDepartmentMode(): Promise<PreData[]> {
    return this.predataService.getPreDefinedsByCriterial(Criterial.mode_permission).pipe(
      map(res =>
        res.status === StatusCode.success && res.body?.length > 0 && res.body[0] != null
          ? res.body
          : []
      )
    ).toPromise();
  }

  checkboxLabel($event) {
    this.checked = $event
  }

  reportSelection($event) {
    this.reportType = $event.value
    this.fileNameReport = $event.value.label
  }

  //On Filter Report
  onClick_filter() {
    this.inviableLoading = false;
    this.reportingData = [];

    this.filterReportMode.fromDate = this.datePip.transform(this.filterForm.get("fromDate").value)
    this.filterReportMode.toDate = this.datePip.transform(this.filterForm.get("toDate").value)
    this.filterReportMode.lastUpdate = this.datePip.transform(this.filterForm.get("lastUpdate").value)

    let bizMode = this.filterForm.get("bizPartner").value as BusinessPartnerModel
    this.filterReportMode.bizPartnerID = bizMode.ID;

    let usOp = this.filterForm.get("userOperation").value as UserModel
    this.filterReportMode.userOperationID = usOp.ID

    let cus = this.filterForm.get("customer").value as CustomerModel
    this.filterReportMode.customerID = cus.ID

    if (this.checked) {
      this.filterReportMode.selectionDate = 'cksnfile'
      this.filterReportMode.bookingStatusID = Criterial.allValue
    } else {
      let bStID = this.filterForm.get("bookingStatus").value
      this.filterReportMode.bookingStatusID = bStID

      let selectionDate = this.filterForm.get("selectionDate").value;
      this.filterReportMode.selectionDate = selectionDate;
    }

    let border = this.filterForm.get("border").value;
    this.filterReportMode.borderID = border;

    let cksnfile = this.filterForm.get('CKSNFile').value;
    this.filterReportMode.CKSNFile = cksnfile == null ? null : cksnfile.toUpperCase().trim();

    this.filterReportMode.departmentID = this.user.group.departmentID;
    this.filterReportMode.isDepartment = this.permission.isDepartment ? 1 : 0;
    this.filterReportMode.isViewAll = this.permission.isViewAll ? 1 : 0;

    if (this.reportType.value == 'Booking_Report') {
      this.bookingService.getBookingsReport(this.filterReportMode)
        .pipe(takeUntil(this.destroy$))
        .subscribe(res => {
          this.inviableLoading = true;
          if (res.status === StatusCode.success) {
            this.reportingData = res.body;
            this.buildHtmlTable(this.bookingReport, res.body)
            this.record = res.body.length;
            this.animateRecord(res.body.length);
          }
        })
    }
    else if (this.reportType.value == 'Empty_Return_Report') {
      this.reportService.getEmptyReport(this.filterReportMode)
        .pipe(takeUntil(this.destroy$))
        .subscribe(res => {
          this.inviableLoading = true;
          if (res.status === StatusCode.success) {
            this.reportingData = res.body;
            this.buildHtmlTable(this.bookingReport, res.body)
            this.record = res.body.length;
            this.animateRecord(res.body.length);
          }
        })
    }
    else if (this.reportType.value == 'EIR_Report') {
      this.reportService.getEIRReport(this.filterReportMode)
        .pipe(takeUntil(this.destroy$))
        .subscribe(res => {
          this.inviableLoading = true;
          if (res.status === StatusCode.success) {
            let result = [];
            res.body.forEach(con => {
              // check the container is the same
              let isValid = res.body.filter(ctn => ctn.FILE_NO == con.FILE_NO && ctn.CONTAINER_NO == con.CONTAINER_NO && con.isActive == 1);
              if (isValid.length > 0) {
                isValid.forEach(c => c.isActive = 0);
                let max_deposit = Math.max(...isValid.map(c => c.DEPOSIT));
                let container = isValid.filter(c => c.DEPOSIT === max_deposit);

                // push result
                if (max_deposit > 0) {
                  result.push(...container);
                } else {
                  result.push(con)
                }
              }
            })

            // set deposit, format and remove column not use
            result.forEach(con => {
              // set deposit status
              if (con.DEPOSIT > 0) {
                con.DEPOSIT = "YES";
              } else {
                con.DEPOSIT = "NO";
              }

              // check pickup date
              if (con.PICKUP_DATE) {
                let deadline_eir = new Date(con.PICKUP_DATE);
                let deadline_gate_fee = new Date(con.PICKUP_DATE);
                deadline_eir.setDate(deadline_eir.getDate() + 7);
                deadline_gate_fee.setDate(deadline_gate_fee.getDate() + 3);
                // Set time to midnight
                let date_eir = this.resetTime(deadline_eir).getTime();
                let date_gate_fee = this.resetTime(deadline_gate_fee).getTime();
                let current_date = this.resetTime(new Date()).getTime();
                // Calculate duration
                let duration_eir = date_eir - current_date;
                let duration_gate_fee = date_gate_fee - current_date;
                // Display the result
                con.DURATION_EIR = Math.floor(duration_eir / (1000 * 60 * 60 * 24));
                con.DURATION_GATE_FEE = Math.floor(duration_gate_fee / (1000 * 60 * 60 * 24));
                // Format date
                con.DEADLINE_EIR = this.datePip.formatdate(deadline_eir, "dd-MMM-yyyy");
                con.DEADLINE_GATE_FEE = this.datePip.formatdate(deadline_gate_fee, "dd-MMM-yyyy");
              }

              // remove column not use
              delete con.isActive
            })

            this.reportingData = result;
            this.buildHtmlTable(this.bookingReport, result);
            this.record = result.length;
            this.animateRecord(result.length);
          }
        })
    }
    else if (this.reportType.value == 'Import_Console_Report') {
      this.reportService.getConsoleReport(this.filterReportMode)
        .pipe(takeUntil(this.destroy$))
        .subscribe(res => {
          this.inviableLoading = true;
          if (res.status == StatusCode.success) {
            this.reportingData = res.body;
            this.buildHtmlTable(this.bookingReport, res.body);
            this.record = res.body.length;
            this.animateRecord(res.body.length);
          }
        })
    }
    else if (this.reportType.value == 'Export_Console_Report') {
      this.reportService.getExportConsoleReport(this.filterReportMode)
        .pipe(takeUntil(this.destroy$))
        .subscribe(res => {
          this.inviableLoading = true;
          if (res.status == StatusCode.success) {
            res.body.forEach(con => {
              let address = con["LOADING_ADDRESS"];
              let addressList = address ? address.split("-") : address;
              if (addressList) {
                con["LOADING_ADDRESS"] = addressList[1] ? addressList[1].trim() : "";
                con["INSPECTION_&_LOCK_SEAL_ADDRESS"] = addressList[2] ? addressList[2].trim() : "";
              }
            })

            this.reportingData = res.body;
            this.buildHtmlTable(this.bookingReport, res.body);
            this.record = res.body.length;
            this.animateRecord(res.body.length);
          }
        })
    }
    else if (this.reportType.value == 'Export_Laden_Daily_Report') {
      this.reportService.getExportLadenDailyReport(this.filterReportMode)
        .pipe(takeUntil(this.destroy$))
        .subscribe(res => {
          this.inviableLoading = true;
          if (res.status == StatusCode.success) {
            this.reportingData = res.body;
            this.buildHtmlTable(this.bookingReport, res.body);
            this.record = res.body.length;
            this.animateRecord(res.body.length);
          }
        });
    }
    else if (this.reportType.value == 'New_booking_Report') {
      this.bookingService.getNewbookingReport(this.filterReportMode)
        .pipe(takeUntil(this.destroy$))
        .subscribe(res => {
          this.inviableLoading = true
          if (res.status === StatusCode.success) {
            this.reportingData = res.body;
            this.buildHtmlTable(this.bookingReport, res.body);
            this.record = res.body.length;
            this.animateRecord(res.body.length);
          }
        })
    }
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

  // Set time to midnight
  resetTime(date: Date): Date {
    const normalizedDate = new Date(date);
    normalizedDate.setHours(0, 0, 0, 0);
    return normalizedDate;
  }

  onClick_export() {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Sheet1');

    // data for export
    const data = this.reportingData;
    const headers = Object.keys(data[0]);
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

    let kh_font = { name: 'Kh Battambang', size: 11 };
    if (this.reportType.value == 'Booking_Report') {
      // custom font with specific column
      worksheet.eachRow((row, rowIndex) => {
        if (rowIndex > 1) {
          // DROP_OFF_LADEN, DROP_OFF_EMPTY
          let columns = [10, 19, 20];
          columns.forEach((colIndex) => {
            const cell = row.getCell(colIndex);
            cell.font = kh_font;
          })
        }
      });
    }

    // generate EIR report format
    if (this.reportType.value == 'EIR_Report') {
      worksheet.eachRow((row, rowIndex) => {
        const cell_deposit = row.getCell(18);
        cell_deposit.alignment = { horizontal: 'center', vertical: 'middle' };

        if (rowIndex > 1) {
          let columns = [9, 10, 18, 20, 22];
          columns.forEach((colIndex) => {
            const cell = row.getCell(colIndex);
            if (colIndex == 9 || colIndex == 10) {
              cell.font = kh_font;
            }

            if (colIndex == 18) {
              cell.alignment = { horizontal: 'center', vertical: 'middle' };
              if (cell.value == "YES") {
                cell.font = { color: { argb: 'FFFF0000' } }; // Red
              }
            }

            if (colIndex == 20 || colIndex == 22) {
              cell.alignment = { horizontal: 'center', vertical: 'middle' };
              if (Number(cell.value) <= 1) {
                cell.font = { color: { argb: 'FFFF0000' } }; // Red
              }
            }
          })
        }
      });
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

  displayCustomer(customer: CustomerModel) {
    return customer ? (customer.name) : undefined
  }

  onSelectionCustomerChanged(event: MatAutocompleteSelectedEvent) {
    if (event.option.value) {
      let cus = event.option.value as CustomerModel;
      this.filterReportMode.customerID = cus.ID;
    }
  }

  onfilteredCustomers(name: String): CustomerModel[] { return this.customersList.filter(cust => (cust.name).toLowerCase().includes(name.toLowerCase()) == true) }

  /**
   *  load shipper , seller ,exporter , customer  
   */
  loadListCustomers(customerType) {
    this.customerService.getCustomerByType(customerType).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        if (customerType == Criterial.type_of_customer) {
          try {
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

  loadBusinessPartners() {
    this.buesinessPartnerService.getAllBusinessPartners().subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.businessPartnerList = res.body
        let pre = new BusinessPartnerModel()
        pre.ID = Criterial.allValue
        pre.name = Criterial.all
        this.businessPartnerList.unshift(pre)
        this.filteredbusinessPartner = this.filterForm.get("bizPartner").valueChanges.pipe(
          startWith(''),
          map(value => typeof value === 'string' ? value : value ? value.name : ''),
          map(name => name ? this.onfilteredBusinessPartner(name) : this.businessPartnerList.slice())
        )
        this.filterForm.get("bizPartner").setValue(this.businessPartnerList[0])
      }
    })
  }

  onfilteredBusinessPartner(val: string): BusinessPartnerModel[] {
    return this.businessPartnerList.filter(biz => biz.name.toLowerCase().includes(val.toLowerCase()))
  }

  displayFnBizPartner(business: BusinessPartnerModel) {
    if (business) {
      if (business.ID == Criterial.allValue) {
        return business.name;
      }
      else {
        return business.company ? business.name + ' - Company ' + business.company : business.name;
      }
    }
    else {
      return undefined
    }

  }

  onSelectionBizPartnerChanged(event) {
    if (event.option.value) {
      let biz = event.option.value
      this.filterReportMode.bizPartnerID = biz.ID
    }
  }

  onfilteredUserOperation(val: string): UserModel[] {
    return this.userOperationList.filter(us => (us.firstName.toLowerCase() + "" + us.lastName.toLowerCase()).includes(val.toLowerCase()))
  }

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
      let us = event.option.value;
      this.filterReportMode.userOperationID = us.ID;
    }
  }

  // get users list
  loadOperationUser() {
    const hasGroupDepartments = this.user.group.groupDepartment?.length > 0;
    this.filter.isDepartment = this.permission.isDepartment || hasGroupDepartments;
    this.filter.departmentList = hasGroupDepartments
      ? [this.user.group.departmentID, ...this.user.group.groupDepartment.map(gd => gd.departmentID)]
      : [this.user.group.departmentID];

    this.userService.getListOperationBooking(this.filter).subscribe(res => {
      if (res.status !== StatusCode.success || res.body.length === 0) return;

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

  getBookingStatusList() {
    this.predataService.getPreDefinedsByCriterial(Criterial.booking_status)
      .pipe(takeUntil(this.destroy$))
      .subscribe(res => {
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.bookingStatusList = res.body;
          const pre = new PreData();
          pre.ID = Criterial.allValue;
          pre.value = Criterial.all;
          this.bookingStatusList.unshift(pre);
          this.filterForm.get("bookingStatus").setValue(this.bookingStatusList[0].ID);
        }
      })
  }

  getBorderList() {
    this.predataService.getPreDefinedsByCriterial(Criterial.border)
      .pipe(takeUntil(this.destroy$))
      .subscribe(res => {
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.borderList = res.body;
          const pre = new PreData();
          pre.ID = Criterial.allValue;
          pre.value = Criterial.all;
          this.borderList.unshift(pre);
          this.filterForm.get("border").setValue(this.borderList[0].ID);
        }
      })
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

  onChangeDuration(value: number): void {
    this.durationFilter = value;
    this.onChangeFilterDate();
  }

  private formatDate(d: Date): string {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
  }

  onChangeFilterDate() {
    let fromDate = new Date(this.filterForm.get("fromDate").value);
    let toDate = new Date(this.filterForm.get("toDate").value);
    this.minFromDate = new Date(toDate.getFullYear(), toDate.getMonth() - this.durationFilter, toDate.getDate());
    this.maxFromDate = new Date(toDate.getFullYear(), toDate.getMonth(), toDate.getDate());
    this.minToDate = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
    this.maxToDate = new Date(fromDate.getFullYear(), fromDate.getMonth() + this.durationFilter, fromDate.getDate());
    this.rangeHint = `${this.formatDate(this.minFromDate)} \u2192 ${this.formatDate(this.maxToDate)}`;
  }

}
