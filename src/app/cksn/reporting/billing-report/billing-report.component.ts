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
import { BillingService } from 'src/app/services/billing/billing.service';
import { DecimalPipe } from '@angular/common';
import * as ExcelJS from 'exceljs';
import * as FileSaver from 'file-saver';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';

export class FilterReportModel {
  customerID: number
  fromDate: Date
  toDate: Date
  selectionDate: String
  userOperationID: number
  billingStatusID: number
  billingTypeID: number
  CKSNFile: String
  invoiceNumber: String
  invoiceType: number
}

export interface DateFilter {
  value: String
  label: String
}

export interface BillingType {
  value: String
  label: String
}

@Component({
  selector: 'app-billing-report',
  templateUrl: './billing-report.component.html',
  styleUrls: ['./billing-report.component.scss']
})
export class BillingReportComponent implements OnInit, AfterViewInit, OnDestroy {
  userOperationList: UserModel[]
  filteredUserOperation: Observable<UserModel[]>

  customersList: CustomerModel[]
  filteredCustomer: Observable<CustomerModel[]>

  billingStatusList: PreData[] = []
  reportingData: any[] = []
  billingTypeList: PreData[] = []
  serviceKHRList: PreData[] = []
  soaPrepareReport: PreData;

  filterReportMode = new FilterReportModel()
  session: SessionManagement = new SessionManagement()
  permission: Permission
  filter: CriterialFilter;
  user: UserModel;
  durationFilter = 3;

  readonly durationList = [
    { label: '3 Months', value: 3 },
    { label: '6 Months', value: 6 },
    // { label: '1 Year', value: 12 },
  ];

  rangeHint = '';
  badgePop = false;
  private recordTimer: any;
  private tooltipEl: HTMLDivElement | null = null;
  private tooltipTimer: any;

  dateFilter: DateFilter[] = [
    { label: "Create Date", value: "create_date" },
    { label: "Billing Date", value: "billing_date" },
    { label: "Submit Date", value: "submit_date" },
    { label: "Approve Date", value: "approve_date" },
    { label: "Complete Date", value: "complete_date" },
    { label: "Pickup Date", value: "pick_date" },
    { label: "Clearance Date", value: "clearance" },
  ]

  reportTypeList: BillingType[] = [
    { label: "Sale Invoice Report", value: "ar_control_report" },
    { label: "Statement of Accounting Report", value: "soa_report" },
    { label: "Invoicing Posting Report", value: "invoice_posting" },
    { label: "Invoicing Status Report", value: "invoice_status" },
    { label: "Billing Report", value: "billing_report" },
  ]

  exportTypes = [
    { label: "Excel", value: "excel" },
    { label: "Pdf", value: "pdf" }
  ];

  KPITypeList = [
    { label: "All", value: "all_kpi" },
    { label: "Fail KPI", value: "fail_kpi" },
    { label: "Pass KPI", value: "pass_kpi" },
    { label: "Not Billing", value: "not_billing" },
  ]

  invoiceTypeList = [
    { label: "All", value: 0 },
    { label: "Non-Tax", value: 1 },
    { label: "Tax", value: 2 },
  ]

  reportType: any;
  exportType: any;
  fileNameReport: any;
  kpi_type: any;
  inviableLoading = true;
  checkedInvoice = false;
  checkedFile = false;
  record = 0;
  isAdd = false;
  minFromDate: Date;
  maxFromDate: Date;
  minToDate: Date;
  maxToDate: Date;

  filterForm = new FormGroup({
    customer: new FormControl(),
    fromDate: new FormControl(),
    toDate: new FormControl(),
    userOperation: new FormControl(),
    billingStatus: new FormControl(),
    selectionDate: new FormControl(),
    invoiceNumber: new FormControl(),
    CKSNFile: new FormControl(),
    selectionReport: new FormControl(),
    billingType: new FormControl(),
    exportType: new FormControl(),
    KPIType: new FormControl(),
    invoiceType: new FormControl()
  });

  @ViewChild('billingReport', { static: true }) billingReport: ElementRef;

  constructor(
    private readonly datePip: DateFormatPipe,
    private readonly userService: UserService,
    private readonly customerService: CustomerService,
    private readonly predataService: PredataService,
    private readonly billingService: BillingService,
    private readonly render: Renderer2,
    private readonly decimalPipe: DecimalPipe
  ) { }

  ngOnInit(): void {
    this.user = this.session.getLoginSession() as UserModel;
    this.permission = this.user.group.groupPermission.find(res => res.pageID == Criterial.billingReport);

     if (this.permission && this.permission.isView) {
      this.initFilter();
      this.loadUser();
      this.loadListCustomers(Criterial.type_of_customer);
      this.getBillingStatusList();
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
    fromDate.setDate(fromDate.getDate() - 30) // 1 months
    this.filterForm.get("fromDate").setValue(fromDate)
    this.filterForm.get("toDate").setValue(new Date().toISOString())
    this.filterForm.get("selectionDate").setValue(this.dateFilter[0].value)
    this.filterForm.get("selectionReport").setValue(this.reportTypeList[0])
    this.filterForm.get("exportType").setValue(this.exportTypes[0].value)
    this.filterForm.get("KPIType").setValue(this.KPITypeList[0].value)
    this.filterForm.get("invoiceType").setValue(this.invoiceTypeList[0].value)
    this.reportType = this.reportTypeList[0]
    this.exportType = this.exportTypes[0].value
    this.fileNameReport = this.reportTypeList[0].label
    this.onChangeFilterDate();
  }

  displayCustomer(customer: CustomerModel) { return customer ? (customer.name) : undefined }
  onSelectionCustomerChanged(event: MatAutocompleteSelectedEvent) {
    if (event.option.value) {
      let cust = event.option.value as CustomerModel
      this.filterReportMode.customerID = cust.ID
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
      this.filterReportMode.userOperationID = us.ID
    }
  }

  // get user list
  loadUser() {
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

  // get billing status list
  getBillingStatusList() {
    this.predataService.getPreDefinedsByCriterial(Criterial.billing_status).subscribe(res => {
      // console.log(res.body);
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.billingStatusList = res.body
        let pre = new PreData()
        pre.ID = Criterial.allValue
        pre.value = Criterial.all
        this.billingStatusList.unshift(pre)
        this.filterForm.get("billingStatus").setValue(this.billingStatusList[0].ID)
      }
    })
  }

  // get billing type list
  onLoadPreData() {
    let user = this.session.getLoginSession() as UserModel;
    let group_name = user.group.group;
    let group_tax = "Accounting TAX";
    this.predataService.getPreDefinedsByCriterial(Criterial.billType).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.billingTypeList = res.body;
        // if user group Accounting Tax
        if (group_name.toLowerCase().includes(group_tax.toLowerCase())) {
          this.billingTypeList = this.billingTypeList.filter(item => item.type != "DE" && item.type != "CRN");
        } else {
          let type = new PreData();
          type.ID = Criterial.allValue;
          type.value = Criterial.all;
          this.billingTypeList.unshift(type);
        }
        this.filterForm.get("billingType").setValue(this.billingTypeList[0].ID);
      }
    })

    this.predataService.getPreDefinedsByCriterial(Criterial.bill_service_KHR).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.serviceKHRList = res.body;
      }
    })

    this.predataService.getPreDefinedsByCriterial(Criterial.soa_prepare_report).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.soaPrepareReport = res.body[0];
      }
    })
  }

  //Get Report By InvoiceNumber
  onCheckedInvoiceNumber($event) {
    this.checkedInvoice = $event
  }

  //Get Report By Booking File Number
  onCheckedFile($event) {
    this.checkedFile = $event
  }

  //Select Report Type
  reportSelection($event) {
    this.reportType = $event.value
    this.fileNameReport = $event.value.label
  }

  // change kpi type
  kpiSelection($event) {
    this.kpi_type = $event.value;
  }

  // select export type change
  exportTypeSelection($event) {
    this.exportType = $event.value;
  }

  //On click filter for getting the report
  onClick_filter() {
    this.inviableLoading = false;
    this.record = 0;
    this.filterReportMode.fromDate = this.datePip.transform(this.filterForm.get("fromDate").value)
    this.filterReportMode.toDate = this.datePip.transform(this.filterForm.get("toDate").value)
    this.filterReportMode.billingStatusID = this.filterForm.get("billingStatus").value;
    this.filterReportMode.billingTypeID = this.filterForm.get("billingType").value;
    this.filterReportMode.invoiceType = this.filterForm.get("invoiceType").value;

    let userOperation = this.filterForm.get("userOperation").value as UserModel;
    this.filterReportMode.userOperationID = userOperation.ID;

    let cus = this.filterForm.get("customer").value as CustomerModel;
    this.filterReportMode.customerID = cus.ID

    if (this.checkedInvoice) {
      this.filterReportMode.selectionDate = 'invoiceNumber'
      this.filterReportMode.billingStatusID = Criterial.allValue

    } else if (this.checkedFile) {
      this.filterReportMode.selectionDate = 'cksnfile'
      this.filterReportMode.billingStatusID = Criterial.allValue

    } else {
      let billingStatusID = this.filterForm.get("billingStatus").value
      this.filterReportMode.billingStatusID = billingStatusID

      let selectionDate = this.filterForm.get("selectionDate").value;
      this.filterReportMode.selectionDate = selectionDate;
    }

    let invoiceNumber = this.filterForm.get('invoiceNumber').value;
    this.filterReportMode.invoiceNumber = invoiceNumber != null ? invoiceNumber.toUpperCase().trim() : null;

    let cksnfile = this.filterForm.get('CKSNFile').value;
    this.filterReportMode.CKSNFile = cksnfile != null ? cksnfile.toUpperCase().trim() : null;

    if (this.reportType.value == 'ar_control_report') {
      this.billingService.getBillingARControlReport(this.filterReportMode).subscribe(res => {
        // format number
        res.body.forEach(bl => {
          // check if billing type is NON-TAX
          if (bl.TYPE_CODE == 2) {
            bl.CUSTOMER_DEPOSIT = 0;
            bl.BALANCE_DUE = Number(bl.GRAND_TOTAL) - Number(bl.CUSTOMER_DEPOSIT);
          }
          bl.BEFORE_VAT = bl.BEFORE_VAT ? this.decimalPipe.transform(bl.BEFORE_VAT, '1.2-2') : 0;
          bl.GRAND_TOTAL = bl.GRAND_TOTAL ? this.decimalPipe.transform(bl.GRAND_TOTAL, '1.2-2') : 0;
          bl.CUSTOMER_DEPOSIT = bl.CUSTOMER_DEPOSIT ? this.decimalPipe.transform(bl.CUSTOMER_DEPOSIT, '1.2-2') : 0;
          bl.BALANCE_DUE = bl.BALANCE_DUE ? this.decimalPipe.transform(bl.BALANCE_DUE, '1.2-2') : 0;
        });
        // remove column type code
        res.body.forEach(bill => {
          delete bill.TYPE_CODE;
        })
        this.reportingData = res.body;
        this.buildHtmlTable(this.billingReport, res.body);
        this.inviableLoading = true;
        this.animateRecord(res.body.length);
      });
    } else if (this.reportType.value == 'invoice_posting') {
      this.billingService.getBillingInvoicePostingReport(this.filterReportMode).subscribe(res => {
        let result = [];
        res.body.forEach(bl => {
          // format number
          bl.LineUnitPrice = bl.LineUnitPrice ? this.decimalPipe.transform(bl.LineUnitPrice, '1.2-3') : "0.00";
          bl.LineAmount = bl.LineAmount ? this.decimalPipe.transform(bl.LineAmount, '1.2-2') : "0.00";
          bl.KHR_Remark = bl.KHR_Remark ? Number(bl.KHR_Remark).toLocaleString('en-US') : bl.KHR_Remark;
          // check billing type
          bl.Location = (bl.TaxCode == "DE" || bl.TaxCode == "CRN") ? "CONSOLE" : "TAX";
          bl.Status = bl.CompletedNumber > 0 ? bl.Status + " " + bl.CompletedNumber : bl.Status;
          // KHR remark
          let description = bl.Description ? " (" + bl.Description + ")" : "";
          let remarkAmount = "KHR " + bl.KHR_Remark + " @" + bl.ExchangeRate_remark;
          bl.LineDesc = bl.ServiceItem + description;
          // condition service item show KHR
          if (bl.IsRemark) {
            let isValid = this.serviceKHRList.filter(service => service.value.toLowerCase().trim() == bl.ServiceItem.toLowerCase().trim());
            if (isValid.length > 0) {
              bl.LineDesc = bl.LineDesc + " " + remarkAmount;
            }
          }

          // calculate duration (Term)
          if (bl.TxnDate != null && bl.DueDate != null) {
            let billing_date = this.resetTime(bl.TxnDate).getTime();
            let due_date = this.resetTime(bl.DueDate).getTime();
            let timeDiff = due_date - billing_date;
            let durations = Math.floor(timeDiff / (1000 * 60 * 60 * 24));
            bl.SalesTerm = "NET " + durations;
          }

          // check billing type if CKS or CN
          if (bl.TYPE_CODE == 2) {
            bl.LineTaxCode = bl.VatAmount > 0 ? "VAT " + bl.LineTaxCode + "%" : "VAT 0%";
          } else {
            bl.LineTaxCode = "VAT 0%";
          }

          // check customer 
          if (bl.Customer == null) {
            bl.Customer = bl.Booking_Customer;
          }

          // get header of report
          let header: any = {};
          let columnSet = [];
          for (var i = 0; i < res.body.length; i++) {
            var rowHash = res.body[i];
            for (var key in rowHash) {
              if (columnSet.indexOf(key) == -1) {
                columnSet.push(key);
                header[key] = '';
              }
            }
          }

          // filter billing and add deposit invoice
          let billing = res.body.filter(bill => (bill.RefNumber == bl.RefNumber) && (bill.Class == bl.Class) && (bill.ACTIVE == 1));
          if (billing.length > 0) {
            billing.forEach(b => b.ACTIVE = 0);
            result.push(...billing);
            // customs deposit and set value to deposit row
            let deposit = billing[billing.length - 1];

            if (deposit.TxnDate != null && deposit.DueDate != null) {
              let billing_date = this.resetTime(deposit.TxnDate).getTime();
              let due_date = this.resetTime(deposit.DueDate).getTime();
              let timeDiff = due_date - billing_date;
              let durations = Math.floor(timeDiff / (1000 * 60 * 60 * 24));
              header.SalesTerm = "NET " + durations;
            }

            header.No = "";
            header.RefNumber = deposit.RefNumber;
            header.Customer = deposit.Customer;
            header.TxnDate = deposit.TxnDate;
            header.DueDate = deposit.DueDate;
            header.Location = (deposit.TaxCode == "DE" || deposit.TaxCode == "CRN") ? "CONSOLE" : "TAX";
            header.Class = deposit.Class;
            header.Msg = deposit.Msg;
            header.LineItem = "20-4001";
            header.LineDesc = "CUSTOMER DEPOSIT";
            header.LineQty = 1;
            header.LineUnitPrice = this.decimalPipe.transform(-deposit.DEPOSIT, '1.2-2');
            header.LineAmount = this.decimalPipe.transform((-deposit.DEPOSIT * header.LineQty), '1.2-2');
            header.LineClass = deposit.LineClass;
            header.LineTaxCode = deposit.LineTaxCode == 0 ? "VAT " + deposit.LineTaxCode + "%" : deposit.LineTaxCode;
            header.Operation = deposit.Operation;
            header.User = deposit.User;
            header.Status = deposit.Status;
            header.CreatedDate = deposit.CreatedDate;
            header.LastModify = deposit.LastModify;
            // push the last row of Invoice number (deposit only)
            if (deposit.TYPE_CODE == 1 && header.LineUnitPrice != 0) {
              result.push(header);
            }
          }
        });

        // remove columns not use
        result.forEach(bl => {
          delete bl.ACTIVE;
          delete bl.DEPOSIT;
          delete bl.TYPE_CODE;
          delete bl.Booking_Customer;
          delete bl.ExchangeRate_remark;
          delete bl.KHR_Remark;
          delete bl.Memo;
          delete bl.IsRemark;
          delete bl.TaxCode;
          delete bl.Description;
          delete bl.ServiceItem;
          delete bl.CompletedNumber;
          delete bl.MAIN_SERVICE;
          delete bl.VatAmount;
        });

        this.reportingData = result;
        this.buildHtmlTable(this.billingReport, result);
        this.inviableLoading = true;
        this.animateRecord(result.length);
      });

    } else if (this.reportType.value == 'invoice_status') {
      this.billingService.getBillingInvoiceStatusReport(this.filterReportMode).subscribe(res => {
        this.reportingData = res.body;
        this.buildHtmlTable(this.billingReport, res.body);
        this.inviableLoading = true;
        this.animateRecord(res.body.length);
      });

    } else if (this.reportType.value == "billing_report") {
      this.billingService.getBillingReport(this.filterReportMode).subscribe(res => {
        let result = [];
        res.body.forEach(async bl => {
          // filter booking file
          let billingFilterList = res.body.filter(bill => (bill.FILE_NO == bl.FILE_NO) && (bill.ACTIVE == 1));
          if (billingFilterList.length > 0) {
            let billing = billingFilterList[0];
            let total_container = 0;
            let invoice_number = billing.INVOICE_NUMBER ? billing.INVOICE_NUMBER + " /" : "";
            // filter billing
            let containerList: any[] = billingFilterList.filter(bl => bl.CONTAINER != null && bl.INVOICE_NUMBER == billing.INVOICE_NUMBER);
            total_container = containerList.length;
            let first_index = billingFilterList[0];
            billingFilterList.forEach(bl => {
              bl.ACTIVE = 0;
              if (bl.INVOICE_NUMBER != first_index.INVOICE_NUMBER) {
                invoice_number = bl.INVOICE_NUMBER ? invoice_number + bl.INVOICE_NUMBER + " /" : invoice_number;
                first_index = bl;
              }
            });

            // fine max and min date
            let pickup_date: any = "";
            let delivery_date: any = "";
            let clearance_date: any = "";
            let billing_date: any = "";
            let pickup_date_list = containerList.filter(con => con.PICKUP_DATE != null);
            let delivery_date_list = containerList.filter(con => con.DELIVERY_DATE != null);
            let clearance_date_list = containerList.filter(con => con.CLEARANCE_DATE != null);
            let billingList = billingFilterList.filter(bl => bl.BILLING_DATE != null);

            if (pickup_date_list.length > 0) {
              pickup_date = new Date(Math.max(...pickup_date_list.map(item => new Date(item.PICKUP_DATE).getTime())));
            }

            if (delivery_date_list.length > 0) {
              delivery_date = new Date(Math.max(...delivery_date_list.map(item => new Date(item.DELIVERY_DATE).getTime())));
            }

            if (clearance_date_list.length > 0) {
              clearance_date = new Date(Math.max(...clearance_date_list.map(item => new Date(item.CLEARANCE_DATE).getTime())));
            }

            if (billingList.length > 0) {
              billing_date = new Date(Math.min(...billingList.map(item => new Date(item.BILLING_DATE).getTime())));
            }
            // format date
            billing.PICKUP_DATE = pickup_date ? this.datePip.formatdate(pickup_date, "dd-MMM-yyyy") : "";
            billing.DELIVERY_DATE = delivery_date ? this.datePip.formatdate(delivery_date, "dd-MMM-yyyy") : "";
            billing.CLEARANCE_DATE = clearance_date ? this.datePip.formatdate(clearance_date, "dd-MMM-yyyy") : "";
            billing.BILLING_DATE = billing_date ? this.datePip.formatdate(billing_date, "dd-MMM-yyyy") : "";
            invoice_number = invoice_number.slice(0, -2);
            billing.INVOICE_NUMBER = (invoice_number != null && invoice_number != "null") ? invoice_number : "";
            billing["COUNT_CONTR#"] = total_container;

            // check is booking not billing
            if (billing.BILLING_STATUS == null || billing.BILLING_STATUS == "") {
              billing.BILLING_STATUS = "NOT BILLING";
            }

            // reset billing status
            // let isBilling = billingFilterList.filter(bl => bl.TYPE == "DE" || bl.TYPE == "CKS");
            // if (billing.TYPE != "DE" && billing.TYPE != "CKS" && isBilling.length == 0) {
            //   billing.BILLING_STATUS = "NOT BILLING";
            // }

            // check billing date and delivery date is NOT NULL
            if (billing.BILLING_DATE && billing.DELIVERY_DATE) {
              let date1 = new Date(billing.BILLING_DATE);
              let date2 = new Date(billing.DELIVERY_DATE);
              // checking shipping mode booking (Export extend 2 day)
              if (billing.MODE) {
                if (billing.MODE.toUpperCase() == "EXPORT") {
                  date2.setDate(date2.getDate() + 2) // to the next 2 day
                  let billing_date = this.resetTime(date1).getTime();
                  let delivery_date = this.resetTime(date2).getTime();
                  // Calculate duration
                  let timeDiff = billing_date - delivery_date;
                  // Display the result
                  billing.DURATION_BILLING = Math.floor(timeDiff / (1000 * 60 * 60 * 24));
                } else {
                  // SN File (extend 3 day)
                  if (billing.FILE_TYPE == Criterial.booking_file_type_tax) {
                    date2.setDate(date2.getDate() + 3) // to the next 3 day
                    let billing_date = this.resetTime(date1).getTime();
                    let delivery_date = this.resetTime(date2).getTime();
                    // Calculate duration
                    let timeDiff = billing_date - delivery_date;
                    // Display the result
                    billing.DURATION_BILLING = Math.floor(timeDiff / (1000 * 60 * 60 * 24));
                  }
                  // CK File (extend 1 day)
                  if (billing.FILE_TYPE == Criterial.booking_file_type_non_tax) {
                    date2.setDate(date2.getDate() + 1) // to the next 1 day
                    let billing_date = this.resetTime(date1).getTime();
                    let delivery_date = this.resetTime(date2).getTime();
                    // Calculate duration
                    let timeDiff = billing_date - delivery_date;
                    // Display the result
                    billing.DURATION_BILLING = Math.floor(timeDiff / (1000 * 60 * 60 * 24));
                  }
                }
              }
            }
            // push billing to result
            result.push(billing);
          }
        });

        // check KPI and remove columns not use
        let row_number = 0;
        result.forEach(bl => {
          row_number += 1;
          bl.NO = row_number;
          delete bl.FILE_TYPE;
          delete bl.MODE;
          delete bl.ACTIVE;
          delete bl.TYPE;
          delete bl.CONTAINER;
          // check KPI user
          if (bl.BILLING_DATE && bl.DELIVERY_DATE) {
            bl.KPI = bl.DURATION_BILLING > 0 ? "Fail" : "Pass";
          }
        })

        // check filter KPI
        if (this.kpi_type == "fail_kpi") {
          result = result.filter(bl => bl.KPI == "Fail");
        } else if (this.kpi_type == "pass_kpi") {
          result = result.filter(bl => bl.KPI == "Pass");
        } else if (this.kpi_type == "not_billing") {
          result = result.filter(bl => bl.BILLING_STATUS == "NOT BILLING");
        }

        this.reportingData = result;
        this.buildHtmlTable(this.billingReport, result);
        this.inviableLoading = true;
        this.animateRecord(result.length);
      });
    } else if (this.reportType.value == "soa_report") {
      this.billingService.getBillingSOAReport(this.filterReportMode).subscribe(res => {
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.isAdd = true;
          let totalAmount = 0;
          let header: any = {};
          let firstAmount = res.body[0].TOTAL_AMOUNT;
          let invoiceType = this.filterForm.get("invoiceType").value;

          res.body.forEach((bl, index) => {
            let invoice_date = bl.INVOICE_DATE ? this.datePip.formatdate(bl.INVOICE_DATE, "MMM-yy") : "N/A";
            if (index != 0) {
              bl.OUTSTANDING_BALANCE = Number(bl.TOTAL_AMOUNT + firstAmount);
              firstAmount = bl.OUTSTANDING_BALANCE;

            } else {
              bl.OUTSTANDING_BALANCE = firstAmount;
            }

            if (bl.TYPE_CODE == "CKS") {
              bl.DESCRIPTION = "Payment clearance trucking fee for " + invoice_date;

            } else if (bl.TYPE_CODE == "DI") {
              bl.DESCRIPTION = "Payment on behalf for " + invoice_date;
            }

            bl.INVOICE_NO = bl.INVOICE_NO ? bl.INVOICE_NO : "N/A";
            bl.TOTAL_AMOUNT = Number(bl.TOTAL_AMOUNT).toFixed(2);
            bl.OUTSTANDING_BALANCE = Number(bl.OUTSTANDING_BALANCE).toFixed(2);
            totalAmount = totalAmount + Number(bl.TOTAL_AMOUNT);
          })

          // remove column type code
          res.body.forEach(bl => {
            delete bl.TYPE_CODE;
            // remove column for tax invoice
            if (invoiceType == 2) {
              delete bl.NO;
              delete bl.COMMODITY;
              delete bl["CONTAINER#"];
            } else {
              delete bl.DESCRIPTION;
            }
          })

          let columnSet = [];
          for (var i = 0; i < res.body.length; i++) {
            var rowHash = res.body[i];
            for (var key in rowHash) {
              if (columnSet.indexOf(key) == -1) {
                columnSet.push(key);
                header[key] = '';
              }
            }
          }

          if (header.INVOICE_DATE != undefined) {
            if (invoiceType == 2) {
              header.INVOICE_DATE = 'សរុបរួម';
            } else {
              header["CONTAINER#"] = "TOTAL DUE AMOUNT:";
            }
          }

          if (header.TOTAL_AMOUNT != undefined) {
            header.TOTAL_AMOUNT = Number(totalAmount).toFixed(2);
          }

          // add header
          if (this.isAdd) {
            this.isAdd = false;
            res.body.push(header);
          }
        }

        this.reportingData = res.body;
        this.buildHtmlTable(this.billingReport, res.body);
        this.inviableLoading = true;
        this.animateRecord(this.reportingData.length);
      });
    }
  }

  // Set time to midnight
  resetTime(date: Date): Date {
    const normalizedDate = new Date(date);
    normalizedDate.setHours(0, 0, 0, 0);
    return normalizedDate;
  }

  //On export report as excel
  async onClick_export() {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Sheet1');
    // data for export
    const data = this.reportingData;
    const headerKh = ["ថ្ងៃខែវិក្កយប័ត្រ", "វិក្កយប័ត្រ", "បរិយាយសេវាកម្ម", "តំលៃ", "OUTSTANDING BALANCE", "ចំណាំ"];
    const headers = Object.keys(data[0]);
    let invoice_type = this.filterForm.get("invoiceType").value;
    let customer: CustomerModel = this.filterForm.get("customer").value;
    let prepareDate = new Date();

    // custom font with specific column
    if (this.reportType.value == 'soa_report') {
      let title = "ACCOUNT STATEMENT ";
      const imageBase64 = await this.getBase64ImageFromURL("../../assets/img/CKSN.png");
      let columnNum = 6;

      // if file type is Tax Invoice
      if (invoice_type == 2) {
        // insert row
        columnNum = 11;
        worksheet.spliceRows(9, 0, []);
        worksheet.mergeCells('A3:F3');
        // Add image to workbook
        const imageId = workbook.addImage({
          base64: imageBase64, // Base64 Image Data
          extension: "png", // Change to jpg if necessary
        });

        // Position image at the top
        worksheet.addImage(imageId, {
          tl: { col: 0, row: 0 }, // Top-left position
          ext: { width: 140, height: 85 }, // Image size
        });

        const headerCell = worksheet.getCell("A3");
        headerCell.value = title;
        headerCell.alignment = { horizontal: "center", vertical: "middle" };
        headerCell.font = { bold: true, size: 16 };

        const customer_nam_left = worksheet.getCell("A6");
        const address_left = worksheet.getCell("A7");
        const attention_left = worksheet.getCell("A8");

        if (customer) {
          customer_nam_left.value = "CUSTOMER NAME: " + customer.name;
          address_left.value = "ADDRESS: " + customer.address1;
          attention_left.value = "ATTENTION: " + customer.contactName;
        }

        const prepare_date = worksheet.getCell("E6");
        const prepare_by = worksheet.getCell("E7");
        const contact = worksheet.getCell("E8");

        prepare_date.value = "PREPARE DATE:";
        prepare_by.value = "PREPARE BY:";
        contact.value = "CONTACT #:";

        prepare_date.alignment = { horizontal: "right", vertical: "middle" };
        prepare_date.font = { underline: true };
        prepare_by.alignment = { horizontal: "right", vertical: "middle" };
        prepare_by.font = { underline: true };
        contact.alignment = { horizontal: "right", vertical: "middle" };
        contact.font = { underline: true };

        const date = worksheet.getCell("F6");
        const prepare = worksheet.getCell("F7");
        const phone = worksheet.getCell("F8");

        date.value = prepareDate;
        prepare.value = this.soaPrepareReport.value;
        phone.value = this.soaPrepareReport.description;

        date.alignment = { horizontal: "center", vertical: "middle" };
        date.font = { size: 11, underline: true };
        date.numFmt = 'DD-MMM-YY';
        prepare.alignment = { horizontal: "center", vertical: "middle" };
        phone.alignment = { horizontal: "center", vertical: "middle" };

        // add khmer header
        worksheet.addRow(headerKh);
        const headerRowKh = worksheet.getRow(10);
        // Apply custom formatting to the headers
        headerRowKh.eachCell((cell, cellIndex) => {
          if (cellIndex != 5) {
            cell.font = { name: 'Khmer OS Battambang', bold: true, size: 11 };
            cell.alignment = { horizontal: 'center', vertical: 'middle' };
          } else {
            cell.font = { name: 'Calibri', bold: true, size: 11 };
            cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
          }
          cell.border = {
            top: { style: "thin" },
            left: { style: "thin" },
            bottom: { style: "thin" },
            right: { style: "thin" },
          };
        });

        worksheet.addRow(headers);
        const headerRow = worksheet.getRow(11);
        headerRow.eachCell((cell) => {
          if (typeof cell.value === 'string') {
            cell.value = cell.value.replace(/_/g, ' '); // Replace underscores with spaces
          }
          cell.font = { name: 'Calibri', bold: true, size: 11 };
          cell.alignment = { horizontal: 'center', vertical: 'middle' };
          cell.border = {
            top: { style: "thin" },
            left: { style: "thin" },
            bottom: { style: "thin" },
            right: { style: "thin" },
          };
        });

        headerRow.commit(); // Save changes to the row

      } else {
        // add header
        worksheet.spliceRows(5, 0, []);
        worksheet.mergeCells('A1:H1');
        const headerCell = worksheet.getCell("A1");
        headerCell.value = title;
        headerCell.alignment = { horizontal: "center", vertical: "middle" };
        headerCell.font = { bold: true, size: 16 };

        const customer_nam_left = worksheet.getCell("A2");
        const address_left = worksheet.getCell("A3");
        const attention_left = worksheet.getCell("A4");

        customer_nam_left.value = "CUSTOMER NAME:";
        address_left.value = "ADDRESS:";
        attention_left.value = "ATTENTION:";

        const customer_nam = worksheet.getCell("B2");
        const address = worksheet.getCell("B3");
        const attention = worksheet.getCell("B4");

        if (customer) {
          customer_nam.value = customer.name;
          address.value = "" + customer.address1;
          attention.value = "" + customer.contactName;
        }

        const prepare_date = worksheet.getCell("G2");
        const prepare_by = worksheet.getCell("G3");
        const contact = worksheet.getCell("G4");

        prepare_date.value = "PREPARE DATE:";
        prepare_by.value = "PREPARE BY:";
        contact.value = "CONTACT #:";

        prepare_date.alignment = { horizontal: "right", vertical: "middle" };
        prepare_date.font = { underline: true };
        prepare_by.alignment = { horizontal: "right", vertical: "middle" };
        prepare_by.font = { underline: true };
        contact.alignment = { horizontal: "right", vertical: "middle" };
        contact.font = { underline: true };

        const date = worksheet.getCell("H2");
        const prepare = worksheet.getCell("H3");
        const phone = worksheet.getCell("H4");

        date.value = prepareDate;
        prepare.value = this.soaPrepareReport.value;
        phone.value = this.soaPrepareReport.description;

        date.alignment = { horizontal: "center", vertical: "middle" };
        date.font = { size: 11, underline: true };
        date.numFmt = 'DD-MMM-YY';
        prepare.alignment = { horizontal: "center", vertical: "middle" };
        phone.alignment = { horizontal: "center", vertical: "middle" };

        // add header
        worksheet.addRow(headers);
        const headerRow = worksheet.getRow(6);
        headerRow.eachCell((cell) => {
          if (typeof cell.value === 'string') {
            cell.value = cell.value.replace(/_/g, ' '); // Replace underscores with spaces
          }
          cell.font = { name: 'Calibri', bold: true, size: 11 };
          cell.alignment = { horizontal: 'center', vertical: 'middle' };
          cell.border = {
            top: { style: "thin" },
            left: { style: "thin" },
            bottom: { style: "thin" },
            right: { style: "thin" },
          };
        });

        headerRow.commit(); // Save changes to the row
      }

      // Add each object as a row
      data.forEach((item) => {
        const row = worksheet.addRow(Object.values(item));
        row.eachCell((cell, cellIndex) => {
          cell.font = { name: 'Calibri', size: 11 };
          cell.border = {
            top: { style: "thin" },
            left: { style: "thin" },
            bottom: { style: "thin" },
            right: { style: "thin" },
          };

          if (cellIndex != 3) {
            cell.alignment = { horizontal: 'center', vertical: 'middle' };
          } else {
            cell.alignment = { horizontal: 'left', vertical: 'middle' };
          }
          if (invoice_type == 1 && cellIndex == 1 && cell.value !== null && cell.value !== undefined && cell.value !== '') {
            cell.value = Number(cell.value);
            cell.numFmt = "0";
          }
        });
      });

      let data_length = worksheet.rowCount;
      worksheet.eachRow((row, rowIndex) => {
        if (rowIndex == data_length) {
          if (invoice_type == 2) {
            worksheet.mergeCells('A' + rowIndex, 'B' + rowIndex);
            const totalCell = row.getCell(2);
            totalCell.font = { name: 'Khmer OS Battambang', bold: true, size: 11 };
            totalCell.alignment = { horizontal: 'center', vertical: 'middle' };
            const grandTotalCell = row.getCell(4);
            grandTotalCell.value = Number(grandTotalCell.value);
            grandTotalCell.font = { name: 'Calibri', bold: true, size: 12 };
            grandTotalCell.alignment = { horizontal: 'right', vertical: 'middle' };
            grandTotalCell.numFmt = '_($* #,##0.00_);_($* (#,##0.00);_($* "-"??_);_(@_)';
          } else {
            // format grand total
            const totalCell = row.getCell(5);
            totalCell.font = { name: 'Calibri', bold: true, size: 11 };
            totalCell.alignment = { horizontal: 'right', vertical: 'middle' };

            const grandTotalCell = row.getCell(6);
            grandTotalCell.value = Number(grandTotalCell.value);
            grandTotalCell.font = { name: 'Calibri', bold: true, size: 12 };
            grandTotalCell.alignment = { horizontal: 'right', vertical: 'middle' };
            grandTotalCell.numFmt = '_($* #,##0.00_);_($* (#,##0.00);_($* "-"??_);_(@_)';
          }
        }

        // format number
        if (rowIndex > columnNum) {
          let columns = invoice_type == 2 ? [4, 5] : [6, 7];
          columns.forEach((colIndex) => {
            const cell = row.getCell(colIndex);
            if (cell.value !== null && cell.value !== undefined && cell.value !== '') {
              cell.value = Number(cell.value);
              cell.alignment = { horizontal: 'right', vertical: 'middle' };
              cell.numFmt = '_($* #,##0.00_);_($* (#,##0.00);_($* "-"??_);_(@_)';
            }
          })

          // format date
          if (rowIndex != data_length) {
            let column_date = invoice_type == 2 ? [1] : [2];
            column_date.forEach(colIndex => {
              const cell = row.getCell(colIndex);
              if (cell.value !== null && cell.value !== undefined && cell.value !== '') {
                cell.numFmt = 'DD-MMM-YY';
              }
            });
          }
        }
      });

      // add footer
      worksheet.addRow([]);
      let totalRow = worksheet.rowCount;
      const notes = worksheet.getCell(`A${totalRow + 1}`);
      const above_rate = worksheet.getCell(`A${totalRow + 2}`);
      const account_info = worksheet.getCell(`A${totalRow + 3}`);
      const account_name = worksheet.getCell(`B${totalRow + 4}`);
      const account_number = worksheet.getCell(`B${totalRow + 5}`);
      const bank_name = worksheet.getCell(`B${totalRow + 6}`);
      const swift_code = worksheet.getCell(`B${totalRow + 7}`);
      const bank_address = worksheet.getCell(`B${totalRow + 8}`);

      // bank info
      let acc_name = invoice_type == 1 ? "DAN SUNDYKESSARO" : "CKSN INTERNATIONAL TRANSPORT CO LTD";
      let acc_number = invoice_type == 1 ? "004179354" : "1-01-0127-00000230-3";
      let bk_name = invoice_type == 1 ? "ABA BANK" : "CIMB Bank PLC";
      let s_code = invoice_type == 1 ? "ABAAKHPP" : "CIBBKHPP";
      let bk_address = invoice_type == 1 ? "No. 148, Preah Sihanouk Blvd, Phnom Penh, Cambodia" : "150F2DE0E1, St. 289, S/K. Boeng Kok I, Khan Toul Kork, Phnom Penh, Cambodia";

      notes.value = "NOTES:";
      notes.font = { italic: true };
      above_rate.value = "(1) ABOVE RATE IS IN USED:";
      account_info.value = "(2) PLEASE MAKE YOUR PAYMENT TO THE FOLLOWING ACCOUNT NAME & ACCOUNT#:";
      account_name.value = "ACCOUNT NAME: " + acc_name;
      account_number.value = "ACCOUNT NUMBER: " + acc_number;
      bank_name.value = "BANK NAME: " + bk_name;
      swift_code.value = "SWIFT CODE: " + s_code;
      bank_address.value = "BANK ADDRESS: " + bk_address;

      // merge cell E1 and E2
      if (invoice_type == 2) {
        worksheet.mergeCells('E10:E11');
      }

    } else if (this.reportType.value == 'invoice_posting') {
      worksheet.addRow(headers);
      worksheet.getRow(1).eachCell((cell) => {
        cell.font = { name: 'Calibri', bold: true, size: 12 };
      });

      // Add each object as a row
      data.forEach((item) => {
        const row = worksheet.addRow(Object.values(item));
        row.eachCell((cell) => {
          cell.font = { name: 'Calibri', size: 12 };
        });
      });

      // format number
      worksheet.eachRow((row, rowIndex) => {
        if (rowIndex > 1) {
          let columns = [13, 14];
          columns.forEach((colIndex) => {
            const cell = row.getCell(colIndex);
            if (cell.value !== null && cell.value !== undefined && cell.value !== '') {
              cell.value = parseFloat(cell.value.toLocaleString().replace(/,/g, ''));
              cell.value = Number(cell.value);
              cell.alignment = { horizontal: 'right', vertical: 'middle' };
            }
          })

          // format date
          let column_date = [1];
          column_date.forEach(colIndex => {
            const cell = row.getCell(colIndex);
            if (cell.value !== null && cell.value !== undefined && cell.value !== '') {
              cell.value = Number(cell.value);
              cell.numFmt = '0';
            }
          });
        }
      });

    } else {
      worksheet.addRow(headers);
      worksheet.getRow(1).eachCell((cell) => {
        cell.font = { name: 'Calibri', bold: true, size: 12 };
      });

      // Add each object as a row
      data.forEach((item) => {
        const row = worksheet.addRow(Object.values(item));
        row.eachCell((cell) => {
          cell.font = { name: 'Calibri', size: 12 };
        });
      });
    }

    // Adjust column widths
    worksheet.columns.forEach((column, index) => {
      column.width = headers[index].length < 10 ? 15 : headers[index].length + 5;

      // if (invoice_type == 1) {
      //   column.width = headers[index].length < 10 ? 15 : headers[index].length + 5;
      // } else {
      //   column.width = headerKh[index].length < 10 ? 15 : headerKh[index].length + 10;
      // }
    });

    // Save to Excel file
    let fileName = this.fileNameReport + " " + this.datePip.formatdate(new Date(), "dd-MMM-yyyy");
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
  onChangeDuration(value: number): void {
    this.durationFilter = value;
    this.onChangeFilterDate();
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

  // Convert Image URL to Base64
  async getBase64ImageFromURL(url: string): Promise<string> {
    const response = await fetch(url);
    const blob = await response.blob();
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.readAsDataURL(blob);
      reader.onloadend = () => {
        const base64data = reader.result as string;
        resolve(base64data.split(",")[1]); // Remove metadata
      };
    });
  }

}
