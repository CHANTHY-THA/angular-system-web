import { Component, HostListener, OnInit } from '@angular/core';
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
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import { BookingModel } from 'src/app/model/booking.model';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { ExpenseTemplateModel } from 'src/app/model/expensetemplate.model';
import { ExpenseTemplateService } from 'src/app/services/expense_template/expense_template';
import { PrintPageComponentService } from '../../print-page-component/print-page-component';
import { ThemePalette } from '@angular/material/core';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';

@Component({
  selector: 'app-template-form',
  templateUrl: './template-form.component.html',
  styleUrls: ['./template-form.component.scss']
})
export class TemplateFormComponent implements OnInit {
  expenseTem = new ServiceOperationModel()
  extemplate = new ExpenseTemplateModel()
  dataSource: ServiceOperationModel[] = []
  expenseDetailForm: FormGroup
  serviceOperationList: Pre_expenseModel[]
  cksnfileList: BookingModel[]
  filterTempalte: Observable<Pre_expenseModel[]>;
  expenseRequestList: ExpenseOperationModulRequest[]

  serviceops: any
  Description = ''
  feedback = ''
  criterial = ''
  permissionLIst = []
  historyRemark = ''

  qty = 1
  Cost = 0
  secondCost = 0
  total = 0
  totalExpense = 0
  numOfExist = 0

  isEdit = "0";
  isSave = true
  isModify = true
  isSaving = false;
  invisbleLoading = true;
  checked = false;
  removeExpenseList = [];
  bookingConList = new BookingModel();
  containerChangeLength = 0;
  filter: CriterialFilter;
  color: ThemePalette = 'accent';

  session: SessionManagement = new SessionManagement();
  permission: Permission;
  templatepermission: Permission;
  groupuser: String;
  user: String;
  groupID: number;
  userID: number;

  chosesop = true
  title: string = '';

  serviceTypeList = [
    { "ID": 1, "value": "Document" },
    { "ID": 2, "value": "Container" }
  ]

  constructor(
    private formBuilder: FormBuilder,
    public router: Router,
    private matSnackbar: MatSnackBar,
    private operationService: Service_Operation,
    private expenseTemService: ExpenseTemplateService,
    private activateRoute: ActivatedRoute,
    private _dateFormatPipe: DateFormatPipe,
    private printExpenseService: PrintPageComponentService
  ) { }

  ngOnInit(): void {
    let user = this.session.getLoginSession() as UserModel;
    this.permission = user.group.groupPermission.filter(res => res.pageID == Criterial.expensetemplateID)[0];
    if (this.permission && this.permission.isView == true) {
      this.onLoadData();
      this.loadServiceOperations();
      this.initForm();
    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  initForm() {
    let Name = new FormControl('', { validators: Validators.compose([Validators.required]) })
    let qty = new FormControl('', { validators: Validators.compose([Validators.required]) })
    this.expenseDetailForm = this.formBuilder.group(
      {
        serviceName: Name,
        description: new FormControl(),
        Type: new FormControl(1),
        qty: qty,
        Cost: new FormControl(),
        secondCost: new FormControl(),
        total: new FormControl(),
        sop: new FormControl(),
        isFlexible: new FormControl(),
        isSecondCost: new FormControl()
      }
    )
  }

  // Sum total amount expense
  getTotalExpense() {
    this.totalExpense = 0;
    this.extemplate.servicetemplate.forEach(ele => {
      this.totalExpense = this.totalExpense + (Number(ele.Cost) * Number(ele.quantity));
    })
  }

  //Check float number
  checkService() {
    if (this.serviceops == undefined) {
      this.qty = 1
      this.Cost = 0
      this.total = 0
    } else if (this.qty % 1 != 0) {
      this.qty = 1
      this.total = this.Cost * this.qty
    }
    else {
      this.total = this.Cost * this.qty
    }
  }

  loadServiceOperations() {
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

  onfilterserviceoperation(val: string): Pre_expenseModel[] { return this.serviceOperationList.filter(tem => (tem.Kh_name + "" + tem.En_name).toLowerCase().includes(val.toLowerCase())) }

  displayFnServiceOps(serviceOps: Pre_expenseModel) { return serviceOps ? serviceOps.Kh_name + " - " + serviceOps.En_name : undefined; }

  onSelectionServiceChanged(event, row) {
    if (event.option.value) {
      this.expenseTem.serviceops = event.option.value
      this.expenseTem.templateID = this.expenseTem.serviceops.ID

      if (row.Cost == undefined) {
        this.Cost = this.expenseTem.serviceops.Cost
      } else {
        row.Cost = this.expenseTem.serviceops.Cost
        row.sopID = this.expenseTem.serviceops.ID
      }

      this.checkService()
    }
  }

  // add expense item to template
  onClick_AddExpTem() {
    let ex = new ServiceOperationModel()
    ex.templateID = this.expenseTem.templateID
    ex.Description = this.expenseDetailForm.value.description
    ex.serviceops = this.expenseTem.serviceops
    ex.sopID = this.expenseTem.serviceops.ID
    ex.Cost = this.Cost
    ex.secondCost = this.secondCost
    ex.quantity = this.qty
    ex.isActive = 1
    ex.isFlexible = this.expenseDetailForm.value.isFlexible
    ex.isSecondCost = this.expenseDetailForm.value.isSecondCost
    ex.Type = this.expenseDetailForm.value.Type

    let status = this.onExpenseServiceValidation(ex);
    if (status) {
      this.extemplate.servicetemplate.push(ex)
      this.getTotalExpense()
      this.matSnackbar.open("Success", "success", {
        duration: 4000,
      });

      // ============Clear input data==============
      this.Description = ""
      this.qty = 1
      this.Cost = 0
      this.secondCost = 0
      this.total = 0
      this.expenseDetailForm.get("isFlexible").setValue(false);
      this.expenseDetailForm.get("isSecondCost").setValue(false);
      this.expenseDetailForm.get("Type").setValue(1);
    }
  }

  onExpenseServiceValidation(service: ServiceOperationModel) {
    let status = true;
    let isExistingData = this.extemplate.servicetemplate.filter(fd => fd.serviceops.ID == service.serviceops.ID)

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

  onClick_deleteService(row) {
    let indexArray = this.extemplate.servicetemplate.indexOf(row);
    if (this.extemplate.servicetemplate[indexArray].ID == undefined) {
      this.extemplate.servicetemplate.splice(indexArray, 1)
      this.getTotalExpense()
      this.matSnackbar.open("Deleted", "success", {
        duration: 4000,
      });
    }
    else {
      this.extemplate.servicetemplate[indexArray].isActive = 0;
      this.extemplate.servicetemplate = this.extemplate.servicetemplate.filter(res => res.isActive == 1);
      this.matSnackbar.open("Deleted", "success", {
        duration: 3000,
      });
      this.getTotalExpense();
    }
  }

  rowSelectect = new ServiceOperationModel();
  onEditEven(row: ServiceOperationModel) {
    let isExist = this.extemplate.servicetemplate.filter(ex => ex.sopID == row.sopID);
    if (isExist.length == 1) {
      if (this.isSave) {
        this.isSave = false
        this.chosesop = false
        this.loadServiceOperations()

        if (this.rowSelectect == undefined) {
          this.rowSelectect = row
        }

        if (this.rowSelectect != row) {
          this.rowSelectect.editing = false
          row.editing = true
          this.rowSelectect = row
        }
        else {
          this.rowSelectect.editing = true
        }
      }
    }
  }

  onEnter(row: ServiceOperationModel) {
    let isExist = this.extemplate.servicetemplate.filter(ex => ex.sopID == this.rowSelectect.sopID);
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
    let isExist = this.extemplate.servicetemplate.filter(ex => ex.sopID == this.rowSelectect.sopID);
    if (isExist.length == 1) {
      if (this.serviceops != undefined) {
        this.chosesop = true
        this.loadServiceOperations()
      }

      this.extemplate.servicetemplate.filter(el => {
        if (el.sopID != row.sopID && this.rowSelectect.serviceops.ID != undefined && this.rowSelectect.quantity % 1 == 0) {
          this.isSave = true
          el.editing = false
          el.quantity == '' ? el.quantity = null : undefined;
          this.getTotalExpense()

        }
        else if (this.rowSelectect.quantity != undefined && this.rowSelectect.quantity % 1 != 0) {
          this.isSave = false
          this.matSnackbar.open("Quantity muster be integer not float number", "Invalid", {
            duration: 4000,
          });
        }
      })

    } else if (isExist.length > 1) {
      this.matSnackbar.open("Data is existing!", "Invalid", {
        duration: 4000,
      });
    }
  }

  // Save expense request
  onClick_save() {
    let user = this.session.getLoginSession() as UserModel;
    let template = new ExpenseTemplateModel();
    let newDate = this._dateFormatPipe.formatdate(new Date(), 'yyyy-MM-dd hh:mm aa');
    template.ID = this.extemplate.ID;
    template.title = this.extemplate.title;
    template.servicetemplate = this.extemplate.servicetemplate;
    template.isActive = 1;
    template.operationID = user.ID;
    template.modify_date = newDate;
    template.lastmodify_by = user.lastName + " " + user.firstName;
    template.isCustomer = this.extemplate.isCustomer;
    template.isShipper = this.extemplate.isShipper;
    template.isClearance = this.extemplate.isClearance;
    template.isSpecialtemp = this.extemplate.isSpecialtemp;
    template.isCommodity = this.extemplate.isCommodity;
    template.isSaveZeronum = this.extemplate.isSaveZeronum;
    template.createdDate = newDate;

    let status = this.onValidationExpense(template);
    if (status) {
      this.isSaving = true;
      this.expenseTemService.saveTemplate(template).subscribe(res => {
        if (res.status == StatusCode.success) {
          this.isSaving = false;
          this.matSnackbar.open(res.status, res.status, {
            duration: 3000,
          });
          this.router.navigate(["/template-component"]);
        }
        else {
          console.log(res.body);
          this.matSnackbar.open(res.body[0].toString(), "Close");
        }
      })
    }
  }

  onValidationExpense(expense: ExpenseTemplateModel) {
    let status = true;
    if (expense.title == '') {
      status = false;
      this.matSnackbar.open("Title can't be empty!", "Invalid", {
        duration: 4000,
      });
    }
    return status;
  }

  onLoadData() {
    const id = this.activateRoute.snapshot.paramMap.get('id');
    if (id) {
      this.isEdit = "1"
      this.isSaving = true;
      this.expenseTemService.getTemplateByID(parseInt(id)).subscribe(res => {
        this.isSaving = false;
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.extemplate = res.body[0] as ExpenseTemplateModel;
          // this.title = this.extemplate.title;
          this.getTotalExpense();
        }
      });
    }
  }

  // on print template
  onClickPrint() {
    this.printExpenseService.onPrintExTemplate(this.extemplate);
  }

  // on clone template expense
  onCloneTemplate() {
    delete this.extemplate.ID;
    delete this.extemplate.createdDate;
    delete this.extemplate.operationID;
    this.extemplate.servicetemplate.forEach(tem => {
      delete tem.expenseopsID // Remove expenseopsID from temp
      delete tem.templateID // Remove template ID from temp
      delete tem.ID // Remove ID from temp
      delete tem.createdDate
    });

    this.matSnackbar.open("Template has been clone", "close", {
      duration: 3000,
    });
    this.getTotalExpense();
  }

  @HostListener('document:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent): void {
    // Check if Ctrl + P is pressed
    if (event.ctrlKey && (event.key === 'p' || event.key === 'P' || event.key === 'ផ' || event.key === 'ភ')) {
      event.preventDefault(); // Prevent the default browser behavior for Ctrl + P (printing)
      this.onClickPrint(); // Call your function when Ctrl + P is pressed

    } else if (event.key === "Escape") {
      this.router.navigate(["./template-component"]);
    }
  }

}
