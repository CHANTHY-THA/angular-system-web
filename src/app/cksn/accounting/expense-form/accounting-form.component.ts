import { Component, HostListener, OnInit, AfterViewInit } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable } from 'rxjs';
import { startWith, map } from 'rxjs/operators';
import { ServiceOperationModel } from 'src/app/model/service_operation.model';
import { Permission } from 'src/app/model/permission.model';
import { Pre_expenseModel } from 'src/app/model/expenst_list.model';
import { UserModel } from 'src/app/model/user.model';
import { Criterial } from 'src/app/services/predata/criterial';
import { SessionManagement } from 'src/app/utilities/session_management';
import { Service_Operation } from 'src/app/services/service_operation/operation.service';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { ExpenseOperationModulRequest } from 'src/app/model/expenst_operation.model';
import { ExpenseRequest } from 'src/app/services/expenseoperation/expense.service';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import { PredataService } from 'src/app/services/predata/predata.service';
import { PreData } from 'src/app/model/pre.data';
import { BookingService } from 'src/app/services/booking/booking.service';
import { BookingModel } from 'src/app/model/booking.model';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { ExpenseTemplateService } from 'src/app/services/expense_template/expense_template';
import { ExpenseTemplateModel } from 'src/app/model/expensetemplate.model';
import { PrintPageComponentService } from '../../print-page-component/print-page-component';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';
import swal from 'sweetalert2';
import { ContainerModel } from 'src/app/model/container.model';
import { Clipboard } from '@angular/cdk/clipboard';

@Component({
  selector: 'app-accounting-form',
  templateUrl: './accounting-form.component.html',
  styleUrls: ['./accounting-form.component.scss']
})
export class AccountingFormComponent implements OnInit, AfterViewInit {
  expenseTem = new ServiceOperationModel();
  expenseRequest = new ExpenseOperationModulRequest();
  dataSource: ServiceOperationModel[] = [];

  expenseDetailForm: FormGroup;
  serviceOperationList: Pre_expenseModel[];
  cksnfileList: BookingModel[];
  filterTempalte: Observable<Pre_expenseModel[]>;
  filtercksnfile: Observable<BookingModel[]>;
  expenseStatusList: PreData[];
  expenseStatus = "";
  expenseStatusID: number;
  expReject: string = Criterial.status_reject;

  expStatusDraftID = Criterial.expense_status_draft;
  expStatusRejectID = Criterial.expense_status_reject;
  expStatusSubmitID = Criterial.expense_status_submitted;
  expStatusVeryfyID = Criterial.expense_status_verified;
  expStatusApproveID = Criterial.expense_status_approved;
  expStatusCompleteID = Criterial.expense_status_completed;
  expenseRequestList: ExpenseOperationModulRequest[];

  userName = '';
  confirmedBy = '';
  confirmedDate = '';

  customer: any;
  shipper: any;
  clearancedate: any;
  submitdate: any;

  serviceops: any;
  Description = '';
  feedback = '';
  criterial = '';
  permissionLIst = [];
  historyRemark = '';
  bizPartner: string = "";
  truckNo: string = "";

  qty = 1;
  Cost = 0;
  totalExpense = 0;
  numOfExist = 0;

  isEdit = "0";
  isSave = true;
  isModify = true;
  isSaving = false;

  ExpenseCustomerList = [];
  bookingConList = new BookingModel();
  containerChangeLength = 0;
  filter: CriterialFilter;

  session: SessionManagement = new SessionManagement();
  permission: Permission;
  groupuser: string;
  user: string;
  groupID: number;
  userID: number;

  chosesop = true;
  savetemplate: string = '';
  istemplate = false;
  templateButton = false;
  isStatusReject = false;
  isSelectedStatus = true;

  minDate: Date;
  maxDate: Date;

  constructor(
    private readonly formBuilder: FormBuilder,
    public router: Router,
    private readonly matSnackbar: MatSnackBar,
    private readonly operationService: Service_Operation,
    private readonly predataService: PredataService,
    private readonly expensetemservice: ExpenseRequest,
    private readonly bookingService: BookingService,
    private readonly activateRoute: ActivatedRoute,
    private readonly _dateFormatPipe: DateFormatPipe,
    private readonly expenseservice: ExpenseRequest,
    private readonly expenseTemService: ExpenseTemplateService,
    private readonly printExpenseService: PrintPageComponentService,
    private readonly clipboard: Clipboard,
  ) { }

  ngOnInit(): void {
    let user = this.session.getLoginSession() as UserModel
    this.permission = user.group.groupPermission.find(res => res.pageID == Criterial.expenseRequestID);
    this.groupID = user.group.ID;
    this.userID = user.ID;
    this.expenseRequest.operationID = this.userID;
    this.expenseRequest.operation = user;

    if (this.permission && this.permission.isView) {
      this.onLoadData();
      this.onLoadPredata()
      this.loadServiceOperations()
      this.initForm()

    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }

    let per = this.permission
    if (per.isDraft && per.isSubmit && per.isVerify && per.isApprove && per.isComplete) {
      this.groupuser = Criterial.status_submit// Admin permission
      this.user = Criterial.status_draft
      this.permissionLIst.push(Criterial.status_draft, Criterial.status_submit, Criterial.status_verify, Criterial.status_approve, Criterial.status_complete, Criterial.status_reject)

    } else if (per.isDraft && per.isSubmit && per.isVerify && per.isApprove) {
      this.groupuser = Criterial.status_submit// Admin permission
      this.user = Criterial.status_draft
      this.permissionLIst.push(Criterial.status_draft, Criterial.status_submit, Criterial.status_verify, Criterial.status_approve, Criterial.status_reject)

    } else if (per.isDraft && per.isSubmit && per.isVerify) {
      this.groupuser = Criterial.status_submit// Admin permission
      this.user = Criterial.status_draft
      this.permissionLIst.push(Criterial.status_draft, Criterial.status_verify, Criterial.status_approve, Criterial.status_reject)

    } else if (per.isDraft && per.isSubmit) {
      this.groupuser = Criterial.status_submit// Admin permission
      this.user = Criterial.status_draft
      this.permissionLIst.push(Criterial.status_draft, Criterial.status_submit, Criterial.status_reject)

    } else if (this.permission.isDraft) {
      this.groupuser = Criterial.status_submit// Border or CS permission
      this.user = Criterial.status_draft
      this.permissionLIst.push(Criterial.status_draft, Criterial.status_submit)

    } else if (this.permission.isSubmit) { // Border permission
      this.groupuser = Criterial.status_submit
      this.user = Criterial.status_draft
      this.permissionLIst.push(Criterial.status_draft, Criterial.status_submit)

    } else if (this.permission.isApprove) { // Management permission
      this.groupuser = Criterial.status_approve
      this.user = Criterial.status_reject
      this.permissionLIst.push(this.user, Criterial.status_approve)

    } else if (this.permission.isComplete) { // Accounting permission
      this.groupuser = Criterial.status_complete
      this.permissionLIst.push(Criterial.status_complete)
    }

  }

  initForm() {
    let Name = new FormControl('', { validators: Validators.compose([Validators.required]) })
    let qty = new FormControl('', { validators: Validators.compose([Validators.required]) })
    let ckfile = new FormControl('', { validators: Validators.compose([Validators.required]) })
    this.expenseDetailForm = this.formBuilder.group(
      {
        serviceName: Name,
        memo: new FormControl(),
        description: new FormControl(),
        feedback: new FormControl(),
        consignee: new FormControl(),
        customer: new FormControl(),
        shipper: new FormControl(),
        commodity: new FormControl(),
        CKSNFile: ckfile,
        qty: qty,
        Cost: new FormControl(),
        sop: new FormControl(),
        submitDate: new FormControl(),
        clearanceDate: new FormControl(),
        isOtherExpense: new FormControl()
      }
    )
  }

  ngAfterViewInit(): void {
    this.expenseDetailForm.get("submitDate").disable()
  }

  // Sum total amount expense
  getTotalExpense() {
    this.totalExpense = 0;
    this.expenseRequest.expensetemplate.forEach(ele => {
      this.totalExpense = this.totalExpense + (Number(ele.Cost) * Number(ele.quantity));
      this.totalExpense = Number(this.totalExpense.toFixed(2));
    })
  }

  loadServiceOperations() {
    this.filter = new CriterialFilter()
    let fromDate = new Date()
    fromDate.setDate(fromDate.getDate() - 30) // start from the last 1 months
    this.filter.fromDate = this._dateFormatPipe.formatdate(fromDate, "yyyy-MM-dd")

    let toDate = new Date()
    toDate.setDate(toDate.getDate() + 1) // to the next day
    this.filter.toDate = this._dateFormatPipe.formatdate(toDate, "yyyy-MM-dd")

    this.bookingService.getBookingExpenseCKSNNo(this.filter).subscribe(res => {
      this.cksnfileList = [];
      if (res.status == StatusCode.success && res.body.length > 0) {
        for (let con in res.body) {
          res.body[con].container = res.body[con].container.filter(res => res.isActive == 1)
        }
        this.cksnfileList = res.body;
        this.filtercksnfile = this.expenseDetailForm.get('CKSNFile').valueChanges.pipe(
          startWith(''),
          map(value => typeof value === 'string' ? value : value ? value.name : ''),
          map(name => name ? this.onfiltercksnfile(name) : this.cksnfileList.slice())
        )
      }
    })

    this.operationService.getAllListserviceOperations().subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.serviceOperationList = res.body
        if (this.chosesop) {
          this.filterTempalte = this.expenseDetailForm.get('sop').valueChanges.pipe(
            startWith(''),
            map(value => typeof value === 'string' ? value : value ? value.name : ''),
            map(name => name ? this.onfilterserviceoperation(name) : this.serviceOperationList.slice())
          )
        } else {
          this.filterTempalte = this.expenseDetailForm.get('serviceName').valueChanges.pipe(
            startWith(''),
            map(value => typeof value === 'string' ? value : value ? value.name : ''),
            map(name => name ? this.onfilterserviceoperation(name) : this.serviceOperationList.slice())
          )
        }
      }
    })
  }

  onfiltercksnfile(val: string): BookingModel[] { return this.cksnfileList.filter(tem => tem.CKSNFile.toLowerCase().includes(val.toLowerCase())) }

  displayFnCKSNfile(cksnfile: BookingModel) { return cksnfile ? cksnfile.CKSNFile : undefined; }

  // ============================Service Operation=============================
  onfilterserviceoperation(val: string): Pre_expenseModel[] { return this.serviceOperationList.filter(tem => (tem.Kh_name + "" + tem.En_name).toLowerCase().includes(val.toLowerCase())) }

  displayFnServiceOps(serviceOps: Pre_expenseModel) { return serviceOps ? serviceOps.Kh_name + " " + serviceOps.En_name : undefined; }

  // ==============Service Operation==================
  onSelectionServiceChanged(event, row) {
    if (event.option.value) {
      this.expenseTem.serviceops = event.option.value
      this.expenseTem.expenseopsID = this.expenseTem.serviceops.ID
      row.isFlexible == null ? "" : row.isFlexible = true;

      let type = 'Container';
      let CKSNFile = this.expenseDetailForm.value.CKSNFile == undefined ? undefined : this.expenseDetailForm.value.CKSNFile.ID;

      if (row.Cost != undefined && row.serviceops != undefined) {
        if (row.serviceops.Type.toLocaleLowerCase().includes(type.toLocaleLowerCase()) && CKSNFile != undefined) {
          row.quantity = this.containerChangeLength > 0 ? this.containerChangeLength : 1;
        } else {
          row.quantity = 1;
        }

      } else if (this.serviceops != undefined) {
        if (this.serviceops.Type == null ? "" : this.serviceops.Type.toLocaleLowerCase().includes(type.toLocaleLowerCase())) {
          this.qty = this.containerChangeLength > 0 ? this.containerChangeLength : 1;
        } else {
          this.qty = 1;
        }
      }

      if (row.Cost == undefined) {
        this.Cost = this.expenseTem.serviceops.Cost
      } else {
        row.Cost = this.expenseTem.serviceops.Cost
        row.sopID = this.expenseTem.serviceops.ID
      }
    }
  }

  //on select the CKSNFile on expense
  onSelectionCKSNfileChanged(event) {
    if (event.option.value) {
      let data = event.option.value
      this.bookingConList = data as BookingModel
      this.containerChangeLength = 0
      let count = 0;
      let dateList = [];
      this.onGetExistCKSNfile(data.CKSNFile);
      this.onCheckSecondCost(data);

      let consignee = data.consignee == null ? "N/A" : data.consignee.name;
      if (this.expenseRequest.isSpecialtemp) {
        let subConsignee = data.subCustomer.filter(sub => sub.customerTypeID == Criterial.type_of_consignee);
        let subCon = ""
        let index = "- "
        subConsignee.forEach(sub => {
          subCon = subCon + index + sub.subcustom.name + "\n"
        })
        consignee = consignee == "N/A" ? subCon : index + consignee + "\n" + subCon
      }

      this.expenseDetailForm.value.CKSNFile = data;
      this.expenseDetailForm.get('consignee').setValue(consignee);
      data.customer == null ? this.expenseDetailForm.get("customer").setValue("N/A") : this.expenseDetailForm.get("customer").setValue(data.customer.name);
      data.shipperExporterSeller == null ? this.expenseDetailForm.get("shipper").setValue("N/A") : this.expenseDetailForm.get("shipper").setValue(data.shipperExporterSeller.name);
      data.commodity == null ? this.expenseDetailForm.get("commodity").setValue("N/A") : this.expenseDetailForm.get("commodity").setValue(data.commodity);
      this.expenseRequest.ckoperationID = data.operation.ID

      this.customer = data.customer == null ? "N/A" : data.customer.name;
      this.shipper = data.shipperExporterSeller == null ? "N/A" : data.shipperExporterSeller.name;
      this.userName = data.operation.lastName + " " + data.operation.firstName;

      let memo = "BL#";
      let container = "";
      let containerSize = "";
      let containerList = data.container ? data.container : [];
      containerList.forEach(con => con.isActive = 1);
      let mbl = data.mbl == null ? "N/A" + ', ' : data.mbl + ', ';
      let clearanceDate = this._dateFormatPipe.formatdate(this.expenseDetailForm.value.clearanceDate, "yyyy-MM-dd");

      // get container information
      this.onGetContainerInformation(containerList);

      containerList.forEach(con => {
        let conList = containerList.filter(cl => (cl.containerSize.toLowerCase() == con.containerSize.toLowerCase()) && con.isActive == 1);
        let clear = this._dateFormatPipe.formatdate(con.clearanceDate, "yyyy-MM-dd");
        if (conList.length > 1) {
          for (let i = 1; i < conList.length; i++) {
            conList[i].isActive = 0;
          }
        }

        // if expense have clearance date
        if ((clear == clearanceDate) && clearanceDate != null) {
          count++
          if (conList.length >= 1) {
            this.containerChangeLength++
            container += con.containerSize + "*" + conList.length + " / "
          }

          if (data.container.length > 0) {
            this.expenseRequest.expensetemplate.forEach(e => {
              // if type equal to Container
              if (e.Type == 2) {
                e.quantity = count
              } else {
                e.quantity = 1
              }
            });
            this.getTotalExpense()

          } else {
            this.expenseRequest.expensetemplate.forEach(e => {
              e.quantity = 1
            });
            this.getTotalExpense()
          }

          // if expense don't have clearance date!
        } else if (clearanceDate == null) {
          if (conList.length >= 1) {
            this.containerChangeLength++
            container += con.containerSize + "*" + conList.length + " / "
          }

          if (data.container.length > 0) {
            this.expenseRequest.expensetemplate.forEach(e => {
              if (e.Type == 2) {
                e.quantity = containerList.length
              } else {
                e.quantity = 1
              }
            });
            this.getTotalExpense()
          }
        }

        //Checking Min & Max Date on Container
        if (con.clearanceDate != null) {
          let newDate = new Date(con.clearanceDate)
          let myDate = this._dateFormatPipe.formatdate(newDate, 'yyyy-MM-dd')
          dateList.push(myDate)
        }
      });

      //============Get Min & Max(Month and Day) in container clearance date=============
      let DateMin = dateList[0];
      let DateMax = dateList[0];

      //get min & max date
      for (let i = 1; i < dateList.length; ++i) {
        if (dateList[i] > DateMax) {
          DateMax = dateList[i];
        }

        if (dateList[i] < DateMin) {
          DateMin = dateList[i];
        }
      }

      this.expenseDetailForm.get("clearanceDate").setValue(null);
      if (DateMin != undefined && DateMax != undefined) {
        let lastDateMin = new Date(DateMin)
        let lastDateMax = new Date(DateMax)

        const currentminDate = new Date(DateMin).getFullYear();
        const currentmaxDate = new Date(DateMax).getFullYear();
        this.minDate = new Date(currentminDate, lastDateMin.getMonth(), lastDateMin.getDate());
        this.maxDate = new Date(currentmaxDate, lastDateMax.getMonth(), lastDateMax.getDate());

        //if clearance in booking is the same date will selected in expense
        if (lastDateMax.toDateString() == lastDateMin.toDateString()) {
          this.expenseDetailForm.get("clearanceDate").setValue(lastDateMax);
        }
      }

      //============Get Memo for expense=============
      containerSize = container.slice(0, -3)
      container = container + " Container# "
      containerList.forEach(name => {
        let clear = this._dateFormatPipe.formatdate(name.clearanceDate, "yyyy-MM-dd");

        if (clear == clearanceDate) {
          container += name.containerNo.trim()
          containerList.indexOf(name) < containerList.length - 1 ? container += ", " : '';

        } else if (clearanceDate == null) {
          container += name.containerNo.trim()
          containerList.indexOf(name) < containerList.length - 1 ? container += ", " : '';
        }
      });

      memo = memo + mbl + container
      containerList.length > 0 && this.containerChangeLength > 0 ? this.expenseDetailForm.get('memo').setValue(memo) : this.expenseDetailForm.get('memo').setValue("N/A");
      // console.log(memo);
      this.expenseRequest.containerSize = containerSize

      /**Get gennerate quality number by length of container */
      if (data.container.length == 0 || this.containerChangeLength == 0) {
        this.expenseRequest.expensetemplate.forEach(e => {
          e.quantity = 1
        });
        this.getTotalExpense()
      }
    }
  }

  // check is have second cost item
  onCheckSecondCost(booking: BookingModel) {
    let container = booking.container;
    this.expenseRequest.expensetemplate.forEach(item => {
      if (item.isSecondCost) {
        if (container.length > 1) {
          item.Cost = item.secondCost;
        }
      }
    })
  }

  // On click change clearance date
  onDateChange(event: any) {
    let memo = "BL#";
    let container = "";
    let containerSize = "";
    let qty = 0;
    this.containerChangeLength = 0;
    let containerList = this.bookingConList.container ? this.bookingConList.container : [];
    containerList.forEach(con => con.isActive = 1);
    let mbl = this.bookingConList.mbl == null ? "N/A" + ', ' : this.bookingConList.mbl + ', ';
    let clearanceDate = new Date(event.value);
    // get container information
    // this.onGetContainerInformation(containerList);

    containerList.forEach(con => {
      let conList = containerList.filter(cl => (cl.containerSize.toLowerCase() == con.containerSize.toLowerCase()) && con.isActive == 1);
      let conlength = 0;

      for (let c of containerList) {
        let clear = new Date(c.clearanceDate)
        if (clear.toDateString() == clearanceDate.toDateString() && (c.containerSize.toLowerCase() == con.containerSize.toLowerCase())) {
          conlength++
        }
      };

      if (conList.length > 1) {
        for (let i = 1; i < conList.length; i++) {
          conList[i].isActive = 0;
        }
      }

      if (conlength >= 1 && conList.length >= 1) {
        this.containerChangeLength++
        container += con.containerSize + "*" + conlength + " / "
      }
    });

    containerSize = container.slice(0, -3);
    container = container + " Container# ";
    containerList.forEach(name => {
      let clearance = new Date(name.clearanceDate)
      if (clearance.toDateString() == clearanceDate.toDateString()) {
        qty++;
        container += name.containerNo.trim();
        container += ", ";
      }
    });

    container = container.slice(0, -2);
    memo = memo + mbl + container;
    containerList.length > 0 && this.containerChangeLength > 0 ? this.expenseDetailForm.get('memo').setValue(memo) : this.expenseDetailForm.get('memo').setValue("N/A");
    this.expenseRequest.containerSize = containerSize;

    //generate qty of expense by container length
    if (qty > 0) {
      // let type = 'Container';
      this.expenseRequest.expensetemplate.forEach(e => {
        // if service expense type if Container
        if (e.Type == 2) {
          e.quantity = qty

        } else {
          e.quantity = 1
        }
      });
      this.getTotalExpense();

    } else {
      this.expenseRequest.expensetemplate.forEach(e => {
        e.quantity = 1
      });
      this.getTotalExpense();
    }
  }

  onClick_AddExpTem() {
    let ex = new ServiceOperationModel()
    ex.expenseopsID = this.expenseTem.expenseopsID
    ex.Description = this.expenseDetailForm.value.description
    ex.serviceops = this.expenseTem.serviceops
    ex.sopID = this.expenseTem.serviceops.ID
    ex.Cost = this.Cost
    ex.quantity = this.qty
    ex.isActive = 1
    ex.isFlexible = true;

    let status = this.onExpenseServiceValidation(ex);
    if (status) {
      this.expenseRequest.expensetemplate.push(ex)
      this.getTotalExpense()
      this.matSnackbar.open("Success", "success", {
        duration: 4000,
      });

      // ============Clear input data==============
      this.Description = ""
      this.qty = 1
      this.Cost = 0
    }

  }

  onExpenseServiceValidation(service: ServiceOperationModel) {
    let status = true;
    let isExistingData = this.expenseRequest.expensetemplate.filter(fd => fd.serviceops.ID == service.serviceops.ID)

    if (isExistingData.length > 0) {
      status = false;
      this.matSnackbar.open("Data is existing!", "Invalid", {
        duration: 4000,
      });
    }

    if (this.expenseDetailForm.value.qty > 0 && this.expenseDetailForm.value.qty % 1 != 0) {
      status = false;
      this.matSnackbar.open("Quantity muster be integer not float number", "Invalid", {
        duration: 4000,
      });
    }

    return status;
  }

  /**On Delete Item In Expense Request */
  onClick_deleteexpense(expense) {
    let indexArray = this.expenseRequest.expensetemplate.indexOf(expense)
    if (this.expenseRequest.expensetemplate[indexArray].ID == undefined) {
      this.expenseRequest.expensetemplate.splice(indexArray, 1)
      this.getTotalExpense()
      this.matSnackbar.open("Deleted", "success", {
        duration: 4000,
      });
    }
    else {
      this.expenseRequest.expensetemplate[indexArray].isActive = 0
      this.expenseRequest.expensetemplate = this.expenseRequest.expensetemplate.filter(res => res.isActive == 1)
      this.matSnackbar.open("Deleted", "success", {
        duration: 3000,
      });
      this.getTotalExpense()
    }

  }

  rowSelectect = new ServiceOperationModel()
  onEditEven(row: ServiceOperationModel) {
    let isExist = this.expenseRequest.expensetemplate.filter(ex => ex.sopID == row.sopID)

    if (isExist.length == 1) {
      if (this.isSave) {
        this.isSave = false
        this.chosesop = false
        this.loadServiceOperations()

        if (this.rowSelectect == undefined) {
          this.rowSelectect = row
        }

        if (this.rowSelectect == row) {
          this.rowSelectect.editing = true
        }
        else {
          this.rowSelectect.editing = false
          row.editing = true
          this.rowSelectect = row
        }
      }
    }

  }

  onEnter(row: ServiceOperationModel) {
    let isExist = this.expenseRequest.expensetemplate.filter(ex => ex.sopID == this.rowSelectect.sopID)

    if (isExist.length == 1) {
      if (row.serviceops.ID ? row.serviceops : this.rowSelectect.serviceops.ID != undefined && row.quantity && row.Cost != 0) {
        if (row.quantity % 1 == 0) {
          this.isSave = true
          this.chosesop = true
          this.loadServiceOperations()
          if (this.rowSelectect == undefined) {
            this.rowSelectect = row
          }
          if (this.rowSelectect == row) {
            this.rowSelectect.editing = true
            row.editing = false
            row.quantity == '' ? row.quantity = null : undefined;
            if (row.Cost == 0) {
              row.Cost = 0
            }
            this.rowSelectect = row
          }
          else {
            this.rowSelectect.editing = false
          }

          this.getTotalExpense()

        } else {
          this.matSnackbar.open("Quantity muster be integer not float number", "Invalid", {
            duration: 4000,
          });
        }

      }

    } else if (isExist.length > 1) {
      this.matSnackbar.open("Data is existing!", "Invalid", {
        duration: 4000,
      });
    }

  }

  onCellClick(row: ServiceOperationModel) {
    let isExist = this.expenseRequest.expensetemplate.filter(ex => ex.sopID == this.rowSelectect.sopID)

    if (isExist.length == 1) {
      if (this.serviceops != undefined) {
        this.chosesop = true
        this.loadServiceOperations()
      }

      this.expenseRequest.expensetemplate.filter(el => {
        if (el.sopID != row.sopID && this.rowSelectect.serviceops.ID != undefined && this.rowSelectect.quantity % 1 == 0) {
          this.isSave = true
          el.editing = false
          el.quantity == '' ? el.quantity = null : undefined;

        }
        else if (this.rowSelectect.quantity != undefined && this.rowSelectect.quantity % 1 != 0) {
          this.isSave = false
          this.matSnackbar.open("Quantity muster be integer not float number", "Invalid", {
            duration: 4000,
          });
        }
      })

      this.getTotalExpense()

    } else if (isExist.length > 1) {
      this.matSnackbar.open("Data is existing!", "Invalid", {
        duration: 4000,
      });
    }
  }

  // Save expense request
  onClick_save() {
    this.getExpenseStatus();
    this.getTotalExpense();

    let user = this.session.getLoginSession() as UserModel;
    let expense = new ExpenseOperationModulRequest();
    let bookingID: number;
    let pre = this.expenseDetailForm.value;
    let newDate = this._dateFormatPipe.formatdate(new Date(), 'yyyy-MM-dd hh:mm aa');
    let existList = [];

    pre.CKSNFile == undefined ? undefined : bookingID = pre.CKSNFile.ID;
    expense.CKSNFile = pre.CKSNFile == undefined ? '' : pre.CKSNFile.CKSNFile;
    expense.ID = this.expenseRequest.ID
    expense.bookingID = bookingID
    expense.memo = pre.memo
    expense.operationID = this.expenseRequest.operationID
    expense.officeID = this.expenseRequest.operation.office.ID
    expense.ckoperationID = this.expenseRequest.ckoperationID
    expense.expenseStatusID = this.expenseRequest.expenseStatusID
    expense.EXFile = this.expenseRequest.EXFile
    expense.savetemplate = this.savetemplate
    expense.istemplate = this.istemplate
    expense.isOtherExpense = pre.isOtherExpense
    expense.isActive = 1
    expense.feedback = this.historyRemark == '' ? this.expenseRequest.feedback : this.expenseRequest.feedback + "\n" + this.historyRemark;
    expense.numOfReject = this.expenseRequest.numOfReject
    expense.amount = this.totalExpense
    expense.containerSize = this.expenseRequest.containerSize
    expense.isCustomer = this.expenseRequest.isCustomer
    expense.isShipper = this.expenseRequest.isShipper
    expense.isClearance = this.expenseRequest.isClearance
    expense.isSpecialtemp = this.expenseRequest.isSpecialtemp
    expense.isCommodity = this.expenseRequest.isCommodity
    expense.isSaveZeronum = this.expenseRequest.isSaveZeronum
    expense.clearanceDate = this._dateFormatPipe.formatdate(pre.clearanceDate, 'yyyy-MM-dd hh:mm aa');
    expense.modify_date = newDate // the last modify date
    expense.lastmodify_by = user.lastName.toUpperCase() + " " + user.firstName[0].toUpperCase() + user.firstName.substr(1).toLowerCase();

    //save expense item with zero number follow template condition
    if (expense.isSaveZeronum) {
      expense.expensetemplate = this.expenseRequest.expensetemplate;
    } else {
      expense.expensetemplate = this.expenseRequest.expensetemplate.filter(ex => ex.Cost > 0 && ex.quantity != null && ex.quantity > 0);
    }

    if (this.isEdit == '1') {
      expense.isEdit = true;
    }

    if (expense.expenseStatusID == Criterial.expense_status_submitted) {
      expense.submitDate = newDate;
    }

    if (expense.expenseStatusID == Criterial.expense_status_approved) {
      expense.approveID = user.ID;
      expense.approve_date = newDate;
    }

    if (expense.expenseStatusID == Criterial.expense_status_completed) {
      expense.complete_date = newDate;
    }

    let filter = new CriterialFilter();
    filter.CKSNFile = expense.CKSNFile == undefined ? undefined : expense.CKSNFile.toUpperCase().trim();
    filter.isViewAll = true
    this.expenseservice.getExpenseRequestByCKSNNo(filter).subscribe(res => {
      existList = res.body.filter(e => (e.CKSNFile == expense.CKSNFile) && (e.bookingID == expense.bookingID && e.bookingID != null))
      if (existList.length == 1 && this.isEdit == '0') {
        this.numOfExist = existList.length + 1;
      } else {
        this.numOfExist = existList.length;
      }

      expense.numOfExist = this.numOfExist;

      // console.log(expense);

      if (this.expenseStatus == Criterial.status_submit) {
        swal({
          title: "Are you sure to submit?",
          text: "You won't be able to revert this!",
          type: 'warning',
          showCancelButton: true,
          confirmButtonClass: 'btn btn-info',
          cancelButtonClass: 'btn btn-default',
          confirmButtonText: 'Yes',
          buttonsStyling: false
        }).then((result) => {
          if (result.value) {
            let status = this.onValidationExpense(expense);
            if (status) {
              this.isSaving = true;
              this.expensetemservice.saveExpenseOperation(expense).subscribe(res => {
                this.isSaving = false;
                if (res.status == StatusCode.success) {
                  this.onClickUpdateNumOfExist(existList)
                  this.matSnackbar.open(res.status, res.status, {
                    duration: 3000,
                  });
                  this.router.navigate(["/expense-request"]);
                }
                else {
                  this.matSnackbar.open(res.body[0].toString(), res.status, { duration: 4000 });
                }
              })
            }
          }
        })

      } else {
        let status = this.onValidationExpense(expense);
        if (status) {
          this.isSaving = true;
          this.expensetemservice.saveExpenseOperation(expense).subscribe(res => {
            this.isSaving = false;
            if (res.status == StatusCode.success) {
              this.onClickUpdateNumOfExist(existList)
              this.matSnackbar.open(res.status, res.status, {
                duration: 3000,
              });
              this.router.navigate(["/expense-request"]);

              // If Completed status download as PDF
              if (expense.expenseStatusID == Criterial.expense_status_completed) {
                this.expenseRequest.isDownload = true;
                this.printExpenseService.onPrintExpense(this.expenseRequest, 1);
              }
            }
            else {
              this.matSnackbar.open(res.body[0].toString(), res.status, { duration: 4000 });
            }
          })
        }
      }
    })
  }

  // update existing CKSNFile with length
  onClickUpdateNumOfExist(expenseExistList) {
    expenseExistList.forEach(ex => {
      let expense = { 'ID': ex.ID, 'numOfExist': this.numOfExist }
      this.expenseservice.updateNumOfexist(expense).subscribe(res => {
        // console.log(res.body);
      })
    });
  }

  /**Get status for expense request */
  getExpenseStatus() {
    let num = 0;
    if (this.expenseStatus == Criterial.status_draft) {
      this.expenseRequest.expenseStatusID = Criterial.expense_status_draft

    } else if (this.expenseStatus == Criterial.status_reject) {
      this.expenseRequest.expenseStatusID = Criterial.expense_status_reject
      num++
      this.expenseRequest.numOfReject += num;
    }
    else if (this.expenseStatus == Criterial.status_submit && this.expenseDetailForm.value.isOtherExpense) {
      this.expenseRequest.expenseStatusID = Criterial.expense_status_verified
    }
    else if (this.expenseStatus == Criterial.status_submit) {
      this.expenseRequest.expenseStatusID = Criterial.expense_status_submitted
    }
    else if (this.expenseStatus == Criterial.status_verify) {
      this.expenseRequest.expenseStatusID = Criterial.expense_status_verified
    }
    else if (this.expenseStatus == Criterial.status_approve) {
      this.expenseRequest.expenseStatusID = Criterial.expense_status_approved
    }
    else if (this.expenseStatus == Criterial.status_complete) {
      this.expenseRequest.expenseStatusID = Criterial.expense_status_completed
    }
  }

  //get existing file on expense request
  onGetExistCKSNfile(cksnfile) {
    this.expensetemservice.getExistingExpenseBycksnfile(cksnfile).subscribe(res => {
      this.expenseRequestList = res.body;
    })
  }

  /**on Validation expense request */
  onValidationExpense(expense: ExpenseOperationModulRequest) {
    this.onLoadPredata();
    let status = true;
    let isExistingCKfile = this.expenseRequestList == undefined ? [] : this.expenseRequestList.filter(ex => ex.CKSNFile.toLocaleLowerCase() == expense.CKSNFile.toLocaleLowerCase());
    let pre = this.expenseDetailForm.value.CKSNFile;
    let ex = this.expenseDetailForm.value;

    if (this.rowSelectect.editing) {
      status = false;
      this.matSnackbar.open("Please 'Enter' or 'Click other Item' to save", "Invalid", {
        duration: 4000,
      });
    }

    if (expense.bookingID != undefined) {
      let isMultiple = false;
      this.ExpenseCustomerList.forEach(res => {
        if (pre.customer.ID == res.code || pre.customer.name.toLocaleLowerCase() == res.name.toLocaleLowerCase()) {
          isMultiple = true;
        }
      })

      if (isMultiple == false) {
        if ((isExistingCKfile.length > 0 && this.isEdit == '0') || (isExistingCKfile.length > 1 && this.isEdit == '1')) {
          status = false;
          this.matSnackbar.open("CKSNFile is existing, Pleas try again", "Invalid", {
            duration: 4000,
          });
        }
      }
    }

    if ((expense.expenseStatusID != Criterial.expense_status_draft) && expense.savetemplate == '') {
      status = false;
      this.matSnackbar.open("Title can't be empty!", "Invalid", {
        duration: 4000,
      });
    }

    if ((expense.expenseStatusID != Criterial.expense_status_draft &&
      expense.expenseStatusID != Criterial.expense_status_reject) &&
      expense.clearanceDate == undefined && (!expense.isSpecialtemp && !expense.isClearance)) {
      status = false;
      this.matSnackbar.open("Clearance Date can't be empty!", "Invalid", {
        duration: 4000,
      });
    }

    if (this.expenseStatus == Criterial.status_template) {
      if (expense.savetemplate == '') {
        status = false;
        this.matSnackbar.open("Title can't be empty", "Invalid", {
          duration: 4000,
        })
      } else {
        status = true;
      }
    }

    if (expense.CKSNFile == undefined && (this.expenseStatus != Criterial.status_template) && !ex.isOtherExpense) {
      status = false;
      this.matSnackbar.open("Sorry We can't add empty cksnfile try again", "Invalid", {
        duration: 4000,
      })
    } else if (expense.bookingID == undefined && (this.expenseStatus != Criterial.status_template) && !ex.isOtherExpense) {
      status = false;
      this.matSnackbar.open("CKSNFile is doesn't match,Pleas try again", "Invalid", {
        duration: 4000,
      });
    } else if ((this.expenseDetailForm.value.memo == null || this.expenseDetailForm.value.memo == '') && (this.expenseStatus != Criterial.status_template) && !ex.isOtherExpense) {
      status = false;
      this.matSnackbar.open("Memo can't be null", "Invalid", {
        duration: 4000,
      });
    }

    if (this.isStatusReject && expense.expenseStatusID == Criterial.expense_status_reject) {
      status = false;
      this.matSnackbar.open("Status is Rejected, You can't reject again", "Invalid", {
        duration: 4000,
      });
    }

    return status;
  }

  // on load data
  onLoadData() {
    const id = this.activateRoute.snapshot.paramMap.get('id');
    const template = this.activateRoute.snapshot.queryParamMap.get('template');
    const isTemplate = template === 'true';

    if (id && !isTemplate) {
      this.isEdit = "1";
      this.isSaving = true;
      this.expensetemservice.getExpenseByID(Number.parseInt(id)).subscribe(res => {
        // console.log(res.body[0]);
        this.isSaving = false;
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.expenseRequest = res.body[0] as ExpenseOperationModulRequest;
          this.feedback = res.body[0].feedback
          this.savetemplate = res.body[0].savetemplate
          this.istemplate = res.body[0].istemplate
          this.expenseStatusID = res.body[0].expenseStatusID;
          this.expenseDetailForm.get('CKSNFile').setValue(this.expenseRequest.booking)
          this.expenseDetailForm.get('memo').setValue(this.expenseRequest.memo)
          this.expenseDetailForm.get('submitDate').setValue(this._dateFormatPipe.formatdate(this.expenseRequest.submitDate, 'dd-MMM-yyyy'))
          this.expenseDetailForm.get('clearanceDate').setValue(this.expenseRequest.clearanceDate)
          this.expenseDetailForm.get('isOtherExpense').setValue(this.expenseRequest.isOtherExpense)
          this.expenseDetailForm.get('submitDate').disable();
          this.expenseStatusID == Criterial.expense_status_reject ? this.isStatusReject = true : false;

          if (this.expenseRequest.booking != undefined) {
            if (this.expenseRequest.booking.consignee == undefined) {
              this.expenseDetailForm.get('consignee').setValue('N/A')
            } else {
              let consignee = this.expenseRequest.booking.consignee == null ? "N/A" : this.expenseRequest.booking.consignee.name
              if (this.expenseRequest.isSpecialtemp) {
                let subConsignee = this.expenseRequest.booking.subCustomer.filter(sub => sub.customerTypeID == Criterial.type_of_consignee);
                let subCon = ""
                let index = "- "
                subConsignee.forEach(sub => {
                  subCon = subCon + index + sub.subcustom.name + "\n"
                })
                consignee = consignee == "N/A" ? subCon : index + consignee + "\n" + subCon;
              }
              this.expenseDetailForm.get('consignee').setValue(consignee)
            }
          }

          this.expenseDetailForm.get("customer").setValue(this.expenseRequest.booking == null ? "N/A" : this.expenseRequest.booking.customer.name)
          this.expenseDetailForm.get("shipper").setValue(this.expenseRequest.booking == null ? "N/A" : this.expenseRequest.booking.shipperExporterSeller == null ? "N/A" : this.expenseRequest.booking.shipperExporterSeller.name)
          this.expenseDetailForm.get("commodity").setValue(this.expenseRequest.booking == null ? "N/A" : this.expenseRequest.booking.commodity == null ? "N/A" : this.expenseRequest.booking.commodity)
          this.customer = this.expenseRequest.booking == null ? "N/A" : this.expenseRequest.booking.customer.name;
          this.shipper = this.expenseRequest.booking == null ? "N/A" : this.expenseRequest.booking.shipperExporterSeller == null ? "N/A" : this.expenseRequest.booking.shipperExporterSeller.name;

          this.getTotalExpense();
          this.onGetExistCKSNfile(this.expenseRequest.CKSNFile);
          this.onLoadingStatus(res.body[0]);
          this.bookingConList = res.body[0].booking as BookingModel;
          this.userName = this.expenseRequest.ckoperation == undefined ? '' : this.expenseRequest.ckoperation.lastName + " " + this.expenseRequest.ckoperation.firstName;
          this.confirmedBy = this.expenseRequest.approveby == undefined ? undefined : this.expenseRequest.approveby.lastName + " " + this.expenseRequest.approveby.firstName;
          this.confirmedDate = this._dateFormatPipe.formatdate(this.expenseRequest.approve_date, 'dd-MMM-yyyy')
          this.expenseRequest.clearanceDate == undefined ? this.clearancedate = 'N/A' : this.clearancedate = this._dateFormatPipe.formatdate(res.body[0].clearanceDate, 'dd-MMM-yyyy');
          this.expenseRequest.submitDate == undefined ? this.submitdate = 'N/A' : this.submitdate = this._dateFormatPipe.formatdate(res.body[0].submitDate, 'dd-MMM-yyyy');
          let clearanceDate = this._dateFormatPipe.formatdate(this.expenseRequest.clearanceDate, 'dd-MM-yyyy')

          if (this.expenseRequest.bookingID != undefined) {
            // get container information
            this.onGetContainerInformation(this.expenseRequest.booking.container);
            let dateList = [];
            this.expenseRequest.booking.container.forEach(con => {
              let clear = this._dateFormatPipe.formatdate(con.clearanceDate, 'dd-MM-yyyy')
              if (clearanceDate == clear) {
                this.containerChangeLength++
              }
              //Checking Min & Max Date on Container
              let newDate = new Date(con.clearanceDate)
              let myDate = this._dateFormatPipe.formatdate(newDate, 'yyyy-MM-dd')
              dateList.push(myDate)
            })

            if (clearanceDate == null) {
              this.containerChangeLength = this.expenseRequest.booking.container.length;
            }

            //===============Get Min and Max(Month & Day) on clearance date container========
            let DateMax = dateList[0];
            let DateMin = dateList[0];
            //date
            for (let i = 1; i < dateList.length; ++i) {
              if (dateList[i] > DateMax) {
                DateMax = dateList[i];
              }

              if (dateList[i] < DateMin) {
                DateMin = dateList[i];
              }
            }

            if (DateMin != undefined && DateMax != undefined) {
              let lastDateMax = new Date(DateMax)
              let lastDateMin = new Date(DateMin)

              const currentminDate = new Date(DateMin).getFullYear();
              const currentmaxDate = new Date(DateMax).getFullYear();
              this.minDate = new Date(currentminDate, lastDateMin.getMonth(), lastDateMin.getDate());
              this.maxDate = new Date(currentmaxDate, lastDateMax.getMonth(), lastDateMax.getDate());
            }
          }
        }
      });

    } else if (isTemplate) {
      this.isSaving = true;
      this.expenseTemService.getTemplateByID(Number.parseInt(id)).subscribe(res => {
        this.isSaving = false;
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.expenseStatusID = this.expenseRequest.expenseStatusID;
          let extemplate = res.body[0] as ExpenseTemplateModel;
          this.expenseRequest.expensetemplate = extemplate.servicetemplate;
          this.savetemplate = extemplate.title;
          this.expenseRequest.isCustomer = extemplate.isCustomer;
          this.expenseRequest.isShipper = extemplate.isShipper;
          this.expenseRequest.isClearance = extemplate.isClearance;
          this.expenseRequest.isSpecialtemp = extemplate.isSpecialtemp;
          this.expenseRequest.isCommodity = extemplate.isCommodity;
          this.expenseRequest.isSaveZeronum = extemplate.isSaveZeronum;

          // loop to generate expense list
          this.expenseRequest.expensetemplate.forEach(tem => {
            delete tem.expenseopsID // Remove expenseopsID from temp
            delete tem.templateID // Remove template ID from temp
            delete tem.ID // Remove ID from temp
          });

          this.templateButton = true;
          this.getTotalExpense();
        }
      });
    }
  }

  // compair status for display
  onLoadingStatus(data) {
    let exStatus = data.expenseStatus.value.toLocaleLowerCase()
    if (exStatus == Criterial.status_draft.toLocaleLowerCase()) {
      if (data.istemplate) {
        this.expenseStatus = Criterial.status_template
      } else {
        this.expenseStatus = Criterial.status_draft
      }

    } else if (exStatus == Criterial.status_reject.toLocaleLowerCase()) {
      this.expenseStatus = Criterial.status_reject

    } else if (exStatus == Criterial.status_submitted.toLocaleLowerCase()) {
      this.expenseStatus = Criterial.status_submit

    } else if (exStatus == Criterial.status_verified.toLocaleLowerCase()) {
      this.expenseStatus = Criterial.status_verify

    } else if (exStatus == Criterial.status_approved.toLocaleLowerCase()) {
      this.expenseStatus = Criterial.status_approve

    } else if (exStatus == Criterial.status_completed.toLocaleLowerCase()) {
      this.expenseStatus = Criterial.status_complete
    }

  }

  onLoadPredata() {
    this.predataService.getPreDefinedsByCriterial(Criterial.expense_status).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.expenseStatusList = res.body
        if (!this.expenseRequest.expenseStatusID) {
          this.expenseRequest.expenseStatusID = Criterial.expense_status_draft
        }
      }
    })

    this.expenseservice.getAllExpenseCustomers().subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.ExpenseCustomerList = res.body
      }
    })
  }

  onClick_SelectStatus(statusSelected) {
    this.isSelectedStatus = false;
    this.expenseStatus = statusSelected
    this.getExpenseStatus()
  }

  onClick_BtnStatus(status: string) {
    if (this.isSelectedStatus) {
      this.expenseStatus = status;
    }

    this.onClick_save();
  }

  onSearchfile() {
    let filter = new CriterialFilter()
    filter.isViewAll = this.permission.isViewAll
    filter.operationID = this.userID
    if (this.expenseDetailForm.value.CKSNFile.ID == undefined) {
      filter.CKSNFile = this.expenseDetailForm.value.CKSNFile
    } else {
      filter.CKSNFile = this.expenseDetailForm.value.CKSNFile.CKSNFile
    }

    this.bookingService.getBookingByCKSNNoExpense(filter)
      .subscribe(res => {
        if (res.status == StatusCode.success && res.body.length > 0) {
          let existing = this.cksnfileList.filter(ex => ex.ID == res.body[0].ID)

          if (existing.length == 0) {
            this.cksnfileList.unshift(res.body[0])

          } else {
            let indexArray = this.cksnfileList.indexOf(existing[0])
            this.cksnfileList.splice(indexArray, 1)
            this.cksnfileList.unshift(res.body[0])
          }

          this.filtercksnfile = this.expenseDetailForm.get('CKSNFile').valueChanges.pipe(
            startWith(''),
            map(value => typeof value === 'string' ? value : value ? value.name : ''),
            map(name => name ? this.onfiltercksnfile(name) : this.cksnfileList.slice())
          )
        }
      });
  }

  @HostListener('document:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent): void {
    // Check if Ctrl + P is pressed
    if (event.ctrlKey && (event.key === 'p' || event.key === 'P')) {
      this.onClickPrint(); // Call your function when Ctrl + P is pressed
      event.preventDefault(); // Prevent the default browser behavior for Ctrl + P (printing)
    } else if (event.key === "Escape") {
      this.router.navigate(["./expense-request"]);
    }
  }

  // print expense 
  onClickPrint() {
    this.printExpenseService.onPrintExpense(this.expenseRequest, 1);
  }

  // download expense
  onClickDownload() {
    this.expenseRequest.isDownload = true;
    this.printExpenseService.onPrintExpense(this.expenseRequest, 1);
  }

  // get container information
  onGetContainerInformation(container: ContainerModel[]) {
    this.bizPartner = "";
    this.truckNo = "";
    let biz_partner = "";
    let truck_no = "";
    let truck_number = 0;
    let bizPartnerList = [];
    let clearanceDate = new Date(this.expenseDetailForm.value.clearanceDate);
    container.forEach(con => con.isActive = 1);

    container.forEach(con => {
      let clearance = new Date(con.clearanceDate);
      bizPartnerList = container.filter(item => item.bizpartner && con.bizpartner && item.bizpartner.name == con.bizpartner.name && con.isActive == 1);
      // check clearance date
      if (clearance.toDateString() == clearanceDate.toDateString() && clearanceDate != null) {
        bizPartnerList.forEach(c => c.isActive = 0);
        // check biz partner
        if (bizPartnerList.length > 0) {
          biz_partner += con.bizpartner.name + "*" + bizPartnerList.length + " / ";
        }

        if (con.truck && con.truck.plateNo) {
          truck_number += 1;
          truck_no += con.truck.plateNo + " / ";
        }
      }
    })

    this.bizPartner = biz_partner.slice(0, -3);
    let truck = truck_number > 0 ? "Truck*" + truck_number + " / " : "";
    this.truckNo = truck ? truck + truck_no.slice(0, -3) : truck_no.slice(0, -3);
  }

  // copy text
  copyText(text: string) {
    if (text) {
      this.clipboard.copy(text);
      this.matSnackbar.open("Copied", "Success", { duration: 3000 });
    }
  }

}