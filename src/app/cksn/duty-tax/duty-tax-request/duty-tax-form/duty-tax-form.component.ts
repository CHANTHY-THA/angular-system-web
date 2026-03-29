import { Clipboard } from '@angular/cdk/clipboard';
import { CdkDragDrop } from '@angular/cdk/drag-drop';
import { Component, HostListener, OnInit } from '@angular/core';
import { FormControl, FormGroup, FormBuilder, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable } from 'rxjs';
import { startWith, map } from 'rxjs/operators';
import { BookingModel } from 'src/app/model/booking.model';
import { DutyTaxModel } from 'src/app/model/duty_tax.model';
import { DutyTaxItemModel } from 'src/app/model/duty_tax_item.model';
import { DutyTaxServiceItemModel } from 'src/app/model/duty_tax_service_item.model';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { Permission } from 'src/app/model/permission.model';
import { PortModel } from 'src/app/model/port.model';
import { PreData } from 'src/app/model/pre.data';
import { UserModel } from 'src/app/model/user.model';
import { BookingService } from 'src/app/services/booking/booking.service';
import { DutyTaxService } from 'src/app/services/duty_tax/duty_tax.service';
import { DutyTaxItemService } from 'src/app/services/duty_tax/duty_tax_item.service';
import { DutyTaxRateService } from 'src/app/services/duty_tax/duty_tax_rate.service';
import { GroupService } from 'src/app/services/group/group.service';
import { PortService } from 'src/app/services/port/port.service';
import { Criterial } from 'src/app/services/predata/criterial';
import { PredataService } from 'src/app/services/predata/predata.service';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import { SessionManagement } from 'src/app/utilities/session_management';
import { StatusCode } from 'src/app/utilities/StatusCode';
import swal from 'sweetalert2';

@Component({
  selector: 'app-duty-tax-form',
  templateUrl: './duty-tax-form.component.html',
  styleUrls: ['./duty-tax-form.component.scss']
})
export class DutyTaxFormComponent implements OnInit {
  dutyTaxRequest = new DutyTaxModel();
  dutyTaxServiceItem = new DutyTaxServiceItemModel();
  dutyTaxDetailForm: FormGroup;
  serviceItemList: DutyTaxItemModel[] = [];
  filterDutyTaxItem: Observable<DutyTaxItemModel[]>;
  filterCKSNFile: Observable<BookingModel[]>;
  cksnFileList: BookingModel[] = [];
  filteredPOD: Observable<PortModel[]>
  PODList: PortModel[] = [];
  permissionList = [];
  dutyTaxStatusList: PreData[] = [];
  reimburseList: PreData[] = [];
  paymentList: PreData[] = [];
  activeBtn: string;
  unActiveBtn: string;
  dutyTaxStatus: string = "";
  dutyTaxStatusID: number;
  filter: CriterialFilter
  title: string = "Duty&Tax Payment Request Form";
  isSaving = false;
  itemSelected = true;
  isSave = true;
  session: SessionManagement = new SessionManagement();
  permission: Permission;
  bookingPermission: Permission
  user: UserModel;
  userName: string;
  isEdit: boolean = false;
  customer: string;
  consignee: string;
  commodity: string;
  criterial = '';
  dutyTax: any;
  qty = 1;
  cost: number = 0
  dutyTaxRate: number = 0;
  offsetService = "OFFSET OVER PAID DUTY & TAX";

  dutyTaxStatusDraftID: number = Criterial.dutyTax_status_draft;
  dutyTaxStatusRejectID: number = Criterial.dutyTax_status_reject;
  dutyTaxStatusSubmitID: number = Criterial.dutyTax_status_submit;
  dutyTaxStatusApproveID: number = Criterial.dutyTax_status_approve;

  constructor(
    private route: ActivatedRoute,
    private formBuilder: FormBuilder,
    private matSnackbar: MatSnackBar,
    private clipboard: Clipboard,
    private datePip: DateFormatPipe,
    private bookingService: BookingService,
    private dutyTaxService: DutyTaxService,
    private dutyTaxItemService: DutyTaxItemService,
    private router: Router,
    private readonly dutyTaxRateService: DutyTaxRateService,
    private readonly groupService: GroupService,
    private readonly predataService: PredataService,
    private readonly portService: PortService
  ) { }

  ngOnInit(): void {
    this.user = this.session.getLoginSession() as UserModel;
    this.userName = this.user ? this.user.lastName.toUpperCase() + " " + this.user.firstName : "";
    this.dutyTaxRequest.userID = this.user.ID;
    this.permission = this.user.group.groupPermission.filter(res => res.pageID == Criterial.dutyTaxSummary)[0];
    if (this.permission && this.permission.isView == true) {
      this.onLoadPermission();
      this.initForm();
      this.onLoadData();
      this.loadDutyTaxItem();
      this.onLoadPreData();
    }
  }

  async ngAfterViewInit(): Promise<void> {
    this.dutyTaxRequest.dutyTaxStatusID = this.dutyTaxStatusDraftID;
    this.dutyTaxStatus = Criterial.status_draft;
    if (!this.isEdit) {
      this.dutyTaxRequest.title = this.title;
      this.dutyTaxDetailForm.get("submit_date").setValue(new Date());
    }
  }

  // load user permission
  onLoadPermission() {
    // User operation
    if (this.permission.isSubmit || this.permission.isDraft) {
      this.activeBtn = Criterial.status_submit;
      this.unActiveBtn = Criterial.status_draft;
      this.permissionList.push(Criterial.status_draft, Criterial.status_submit);
    }

    // Accounting && Management
    if (this.permission.isApprove) {
      this.activeBtn = Criterial.status_approve;
      this.unActiveBtn = Criterial.status_reject;
      this.permissionList.push(this.unActiveBtn, Criterial.status_approve);
    }
  }

  initForm() {
    let CKSNFile = new FormControl('', { validators: Validators.compose([Validators.required]) })
    this.dutyTaxDetailForm = this.formBuilder.group({
      CKSNFile: CKSNFile,
      reimburseType: new FormControl(),
      bankType: new FormControl(),
      serviceName: new FormControl(),
      serviceNameEdit: new FormControl(),
      fileNumber: new FormControl(),
      amountKH: new FormControl(),
      remark: new FormControl(),
      clearancePort: new FormControl(),
      submit_date: new FormControl(),
    })
  }

  // Load Pre data
  async onLoadPreData() {
    this.predataService.getPreDefinedsByCriterial(Criterial.duty_tax_reimbursedType).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.reimburseList = res.body;
        if (!this.isEdit) {
          this.dutyTaxDetailForm.get("reimburseType").setValue("LS");
        }
      }
    })

    this.predataService.getPreDefinedsByCriterial(Criterial.duty_tax_payment).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.paymentList = res.body;
        if (!this.isEdit) {
          this.dutyTaxDetailForm.get("bankType").setValue("E-Payment");
        }
      }
    })

    this.predataService.getPreDefinedsByCriterial(Criterial.dutyTax_status).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.dutyTaxStatusList = res.body;
      }
    })

    let filter = { "portType": Criterial.seaPortType, "country": "Cambodia" };
    this.portService.getPortByCountryList(filter).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.PODList = res.body;
        this.filteredPOD = this.dutyTaxDetailForm.get("clearancePort").valueChanges.pipe(
          startWith(''),
          map(value => typeof value === 'string' ? value : value ? value.name : ""),
          map(name => name != undefined ? this.onFilteredPOD(name) : this.PODList.slice())
        )
      }
    })

    // get CKSNFile list 
    this.filter = new CriterialFilter();
    let fromDate = new Date();
    fromDate.setDate(fromDate.getDate() - 7) // start from the last 1 week
    this.filter.fromDate = this.datePip.formatdate(fromDate, "yyyy-MM-dd");

    let toDate = new Date()
    toDate.setDate(toDate.getDate())
    this.filter.toDate = this.datePip.formatdate(toDate, "yyyy-MM-dd");
    // await this.onGetDepartmentByID();
    this.filter.isViewAll = this.permission.isViewAll;
    this.filter.isDepartment = this.permission.isDepartment;
    this.filter.operationID = this.user.ID;
    this.filter.groupID = this.user.group.ID;
    this.filter.departmentID = this.user.group.departmentID;

    this.bookingService.getNewBooking(this.filter).subscribe(res => {
      this.cksnFileList = [];
      if (res.status == StatusCode.success && res.body.length > 0) {
        for (let con in res.body) {
          res.body[con].container = res.body[con].container.filter(res => res.isActive == 1)
        }

        this.cksnFileList = res.body;
        this.filterCKSNFile = this.dutyTaxDetailForm.get('CKSNFile').valueChanges.pipe(
          startWith(''),
          map(value => typeof value === 'string' ? value : value ? value.name : ''),
          map(name => name ? this.onFilterCKSNFile(name) : this.cksnFileList.slice())
        )
      }
    })
  }

  //on select CKSNFile change
  async onSelectionCKSNFileChanged(event: any) {
    let booking = event.option.value as BookingModel;
    let blank = "N/A";
    // set booking info
    this.dutyTaxDetailForm.get("CKSNFile").setValue(booking);
    this.dutyTaxRequest.booking = booking;
    this.customer = booking.customer ? booking.customer.name : blank;
    this.dutyTaxRequest.vatNo = booking.consignee ? booking.consignee.VATNo : blank;
    this.consignee = booking.consignee ? booking.consignee.name : blank;
    this.commodity = booking.commodity ? booking.commodity : blank;
    this.dutyTaxRequest.rateAmount = await this.getDutyTaxRate(this.dutyTaxDetailForm.value.submit_date);
  }

  // display function CKSN FILE
  onFilterCKSNFile(val: string): BookingModel[] { return this.cksnFileList.filter(bk => bk.CKSNFile.toLowerCase().includes(val.toLowerCase())) }

  displayFnCKSNFile(CKSNFile: BookingModel) { return CKSNFile ? CKSNFile.CKSNFile : undefined; }

  async onSearchFile() {
    let filter = new CriterialFilter();
    await this.onGetDepartmentByID();
    filter.isViewAll = this.bookingPermission.isViewAll;
    filter.isDepartment = this.bookingPermission.isDepartment;
    filter.operationID = this.user.ID;
    filter.groupID = this.user.group.ID;
    filter.departmentID = this.user.group.departmentID;

    if (this.dutyTaxDetailForm.value.CKSNFile.ID == undefined) {
      filter.CKSNFile = this.dutyTaxDetailForm.value.CKSNFile.trim();
    } else {
      filter.CKSNFile = this.dutyTaxDetailForm.value.CKSNFile.CKSNFile.trim();
    }

    this.bookingService.getBookingByFileDutyTax(filter).subscribe(res => {
      // console.log(res.body[0]);
      if (res.status == StatusCode.success && res.body.length > 0) {
        let existing = this.cksnFileList.filter(el => el.ID == res.body[0].ID);

        if (existing.length == 0) {
          this.cksnFileList.unshift(res.body[0]);

        } else {
          let indexArray = this.cksnFileList.indexOf(existing[0]);
          this.cksnFileList.splice(indexArray, 1);
          this.cksnFileList.unshift(res.body[0]);
        }

        this.filterCKSNFile = this.dutyTaxDetailForm.get('CKSNFile').valueChanges.pipe(
          startWith(''),
          map(value => typeof value === 'string' ? value : value ? value.name : ''),
          map(name => name ? this.onFilterCKSNFile(name) : this.cksnFileList.slice())
        )
      }
    });
  }

  // get department by id
  onGetDepartmentByID(): Promise<void> {
    return new Promise(resolve => {
      this.groupService.getPermissionByGroupID(this.user.group.ID).subscribe(res => {
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.bookingPermission = res.body[0].groupPermission.filter(res => res.pageID == Criterial.bookingsPageID)[0];
          resolve();
        }
      })
    });
  }

  // change reimburse type
  onReimburseTypeChange() {
    this.loadDutyTaxItem();
  }

  // get list duty tax service
  loadDutyTaxItem() {
    this.serviceItemList = [];
    this.dutyTaxItemService.getAllDutyTaxItem().subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        if (this.dutyTaxRequest.reimburseType == "LS") {
          this.serviceItemList = res.body.filter(item => item.type == "LS");
        } else {
          this.serviceItemList = res.body.filter(item => item.type != "LS");
        }

        if (this.itemSelected) {
          this.filterDutyTaxItem = this.dutyTaxDetailForm.get('serviceName').valueChanges.pipe(
            startWith(''),
            map(value => typeof value === 'string' ? value : value ? value.name : ''),
            map(name => name ? this.onfilterserviceoperation(name) : this.serviceItemList.slice())
          )
        } else {
          this.filterDutyTaxItem = this.dutyTaxDetailForm.get('serviceNameEdit').valueChanges.pipe(
            startWith(''),
            map(value => typeof value === 'string' ? value : value ? value.name : ''),
            map(name => name ? this.onfilterserviceoperation(name) : this.serviceItemList.slice())
          )
        }
      }
    })
  }

  onfilterserviceoperation(val: string): DutyTaxItemModel[] { return this.serviceItemList.filter(tem => (tem.En_name).toLowerCase().includes(val.toLowerCase())) }
  displayDutyTaxItem(rateService: DutyTaxItemModel) { return rateService ? rateService.En_name : undefined; }

  // change duty tax item
  onSelectionChangeItem(event: any, row: any) {
    let dutyTaxItem = event.option.value as DutyTaxItemModel;
    if (row.amountKH == undefined) {
      this.dutyTaxServiceItem.amountKH = dutyTaxItem.cost;
      this.dutyTaxServiceItem.serviceItem = dutyTaxItem;
      this.dutyTaxServiceItem.serviceID = dutyTaxItem.ID;
    } else {
      row.amountKH = dutyTaxItem.cost;
      row.serviceID = dutyTaxItem.ID;
      row.serviceItem = dutyTaxItem;
    }
  }

  // click add service item
  onAddRateItem() {
    if (this.dutyTaxServiceItem.serviceID != undefined) {
      let dutyTaxService = new DutyTaxServiceItemModel();
      dutyTaxService.serviceID = this.dutyTaxServiceItem.serviceID;
      dutyTaxService.serviceItem = this.dutyTaxServiceItem.serviceItem;
      dutyTaxService.fileNumber = this.dutyTaxServiceItem.fileNumber;
      dutyTaxService.amountKH = this.dutyTaxServiceItem.amountKH;
      dutyTaxService.isActive = true;

      if (dutyTaxService.serviceItem && dutyTaxService.serviceItem.En_name == this.offsetService) {
        dutyTaxService.amountKH = -dutyTaxService.amountKH;
      }

      // push duty tax service
      let status = this.onValidation(dutyTaxService);
      if (status) {
        this.dutyTaxRequest.dutyTaxService.push(dutyTaxService);
        this.calculateAmount();
        this.matSnackbar.open("Success", "success", {
          duration: 4000,
        });
      }

    } else {
      this.matSnackbar.open("Please select service item!", "invalid", {
        duration: 4000,
      });
    }
  }

  onValidation(dutyTaxService: DutyTaxServiceItemModel) {
    let status = true;
    if (dutyTaxService.serviceItem && dutyTaxService.serviceItem.En_name == this.offsetService &&
      (dutyTaxService.fileNumber == "" || dutyTaxService.fileNumber == undefined)) {
      status = false;
      this.matSnackbar.open("Please put file number!", "invalid", {
        duration: 3000,
      })
    }

    if (dutyTaxService.serviceItem && dutyTaxService.serviceItem.En_name != this.offsetService &&
      (dutyTaxService.fileNumber != "" && dutyTaxService.fileNumber != undefined)
    ) {
      status = false;
      this.matSnackbar.open("Service is not offset can't add file number", "invalid", {
        duration: 3000,
      })
    }

    return status;
  }

  // get total duty tax
  calculateAmount() {
    this.dutyTaxRequest.KHRAmount = 0;
    this.dutyTaxRequest.dutyTaxService.forEach(item => {
      this.dutyTaxRequest.KHRAmount = this.dutyTaxRequest.KHRAmount + Number(item.amountKH);
    })
  }

  rowSelect = new DutyTaxServiceItemModel();
  onEditEven(row: DutyTaxServiceItemModel) {
    if (this.isSave) {
      this.isSave = false;
      this.itemSelected = false;
      this.loadDutyTaxItem();

      if (this.rowSelect == undefined) {
        this.rowSelect = row;
      }

      if (this.rowSelect != row) {
        this.rowSelect.editing = false;
        row.editing = true;
        this.rowSelect = row;
      }
      else {
        this.rowSelect.editing = true;
      }
    }
  }

  // save service item by enter of click save
  onEnter(row: DutyTaxServiceItemModel) {
    let status = this.onSaveValidation(row);
    if (status) {
      this.isSave = true;
      this.itemSelected = true;
      if (this.rowSelect == undefined) {
        this.rowSelect = row;
      }

      if (this.rowSelect == row) {
        this.rowSelect.editing = true;
        row.editing = false;
        this.rowSelect = row;
      }
      else {
        this.rowSelect.editing = false;
      }

      // call function
      this.loadDutyTaxItem();
      this.calculateAmount();
    }
  }

  // save,enter validation
  onSaveValidation(row: DutyTaxServiceItemModel) {
    let status = true;
    if (row.serviceID == undefined) {
      status = false
      this.matSnackbar.open("Please select service item!", "invalid", {
        duration: 4000,
      });
    }

    if (row.amountKH == null) {
      row.amountKH = 0;
    }

    return status;
  }

  // delete duty tax item
  onDeleteDutyTaxItem(dutyTaxService: DutyTaxServiceItemModel) {
    let indexArray = this.dutyTaxRequest.dutyTaxService.indexOf(dutyTaxService)
    if (this.dutyTaxRequest.dutyTaxService[indexArray].ID == undefined) {
      this.dutyTaxRequest.dutyTaxService.splice(indexArray, 1)
      this.matSnackbar.open("Deleted", "success", {
        duration: 4000,
      });
    }
    else {
      this.dutyTaxRequest.dutyTaxService[indexArray].isActive = false;
      this.dutyTaxRequest.dutyTaxService = this.dutyTaxRequest.dutyTaxService.filter(res => res.isActive == true);
      this.matSnackbar.open("Deleted", "success", {
        duration: 4000,
      });
    }

    this.calculateAmount();
  }

  onLoadData() {
    this.route.paramMap.subscribe(params => {
      let id = parseInt(params.get('id'));
      if (id) {
        this.isSaving = true;
        this.isEdit = true;
        this.dutyTaxService.getDutyTaxByID(id).subscribe(res => {
          this.isSaving = false;
          if (res.status == StatusCode.success && res.body.length > 0) {
            this.dutyTaxRequest = res.body[0] as DutyTaxModel;
            this.dutyTaxStatusID = this.dutyTaxRequest.dutyTaxStatusID;
            let blank = "N/A";
            this.userName = this.dutyTaxRequest.user ? this.dutyTaxRequest.user.lastName.toUpperCase() + " " + this.dutyTaxRequest.user.firstName : "";
            this.dutyTaxDetailForm.get("CKSNFile").setValue(this.dutyTaxRequest.booking);
            this.dutyTaxDetailForm.get("clearancePort").setValue(this.dutyTaxRequest.clearancePort);
            this.customer = this.dutyTaxRequest.booking.customer ? this.dutyTaxRequest.booking.customer.name : blank;
            this.consignee = this.dutyTaxRequest.booking.consignee ? this.dutyTaxRequest.booking.consignee.name : blank;
            this.commodity = this.dutyTaxRequest.booking.commodity ? this.dutyTaxRequest.booking.commodity : blank;
            // call function
            this.calculateAmount();
          }
        })
      }
    });
  }

  // drag and drop
  drop(event: CdkDragDrop<DutyTaxModel[]>) {
    // moveItemInArray(this.billingRequest.rateService, event.previousIndex, event.currentIndex);

    // Swap only the data properties while keeping IDs in place
    // this.keepIdOrderAndSwapData();
  }

  // copy test
  copyText(text: string) {
    if (text) {
      this.clipboard.copy(text);
      this.matSnackbar.open("Copied", "", { duration: 3000 });
    }
  }

  // checking status
  onClick_BtnStatus(dutyTaxStatus: any) {
    this.dutyTaxStatus = dutyTaxStatus
    this.onClickSaveDutyTax();
  }

  // save duty tax request
  onClickSaveDutyTax() {
    this.getDutyTaxStatus();
    this.calculateAmount();
    let bookingID: number;
    let dutyTaxForm = this.dutyTaxDetailForm.value;
    let newDate = this.datePip.formatdate(new Date(), 'yyyy-MM-dd hh:mm aa');

    let dutyTax = new DutyTaxModel();
    dutyTax.ID = this.dutyTaxRequest.ID;
    dutyTaxForm.CKSNFile != undefined ? bookingID = dutyTaxForm.CKSNFile.ID : undefined;
    dutyTax.CKSNFile = dutyTaxForm.CKSNFile != undefined ? dutyTaxForm.CKSNFile.CKSNFile : '';
    dutyTax.bookingID = bookingID;
    dutyTax.userID = this.dutyTaxRequest.userID;
    dutyTax.dutyTaxStatusID = this.dutyTaxRequest.dutyTaxStatusID;
    dutyTax.clearancePortID = this.dutyTaxRequest.clearancePortID;
    dutyTax.booking = this.dutyTaxRequest.booking;
    dutyTax.remark = this.dutyTaxRequest.remark;
    dutyTax.reimburseType = this.dutyTaxRequest.reimburseType;
    dutyTax.bankType = this.dutyTaxRequest.bankType;
    dutyTax.title = this.dutyTaxRequest.title;
    dutyTax.submit_date = new Date(dutyTaxForm.submit_date);
    dutyTax.dutyTaxService = this.dutyTaxRequest.dutyTaxService;
    dutyTax.KHRAmount = this.dutyTaxRequest.KHRAmount;
    dutyTax.rateAmount = this.dutyTaxRequest.rateAmount;
    dutyTax.modify_date = newDate;
    dutyTax.modify_by = this.user.lastName + " " + this.user.firstName;
    dutyTax.vatNo = this.dutyTaxRequest.vatNo;

    // if (dutyTax.dutyTaxStatusID == Criterial.dutyTax_status_submit) {
    //   dutyTax.submit_date = newDate;
    // }

    if (dutyTax.dutyTaxStatusID == Criterial.dutyTax_status_approve) {
      dutyTax.approveID = this.user.ID;
      dutyTax.approve_date = newDate;
    }

    if (dutyTax.dutyTaxStatusID == Criterial.dutyTax_status_reject) {
      dutyTax.revision = this.dutyTaxRequest.revision + 1;
    }

    // console.log(dutyTax);

    let status = this.validateData(dutyTax);
    if (status) {
      let title = "Are you sure to " + this.dutyTaxStatus + "?";
      swal({
        title: title,
        html: "You won't be able to revert this!",
        type: 'warning',
        showCancelButton: true,
        confirmButtonClass: 'btn btn-info',
        cancelButtonClass: 'btn btn-default',
        confirmButtonText: 'Yes',
        buttonsStyling: false
      }).then((result) => {
        if (result.value) {
          this.isSaving = true;
          this.dutyTaxService.saveDutyTaxRequest(dutyTax).subscribe(res => {
            this.isSaving = false
            if (res.status == StatusCode.success) {
              this.matSnackbar.open(res.status, "Success", {
                duration: 3000,
              });
              this.router.navigate(['/duty-tax-summary']);
            } else {
              this.matSnackbar.open(res.body[0].toString(), "Invalid", {
                duration: 3000,
              });
            }
          })
        }
      })
    }
  }

  validateData(dutyTax: DutyTaxModel) {
    let status = true;

    if (dutyTax.CKSNFile == undefined || dutyTax.bookingID == undefined) {
      status = false;
      this.matSnackbar.open("CKSNFile can't be null!", "invalid", {
        duration: 3000,
      });
    }

    if (dutyTax.dutyTaxService.length <= 0) {
      status = false;
      this.matSnackbar.open("Please add service!", "invalid", {
        duration: 3000,
      });
    }

    if (dutyTax.dutyTaxStatusID == undefined) {
      status = false;
      this.matSnackbar.open("Duty Tax Status is Null!", "invalid", {
        duration: 3000,
      });
    }

    if (dutyTax.rateAmount <= 0) {
      status = false;
      this.matSnackbar.open("Rate can't be zero!", "invalid", {
        duration: 3000,
      });
    }

    if (dutyTax.dutyTaxStatusID == Criterial.dutyTax_status_reject && (dutyTax.remark == "" || dutyTax.remark == null)) {
      status = false;
      this.matSnackbar.open("Please input remark!", "invalid", {
        duration: 3000,
      });
    }

    return status
  }

  getDutyTaxStatus() {
    if (this.dutyTaxStatus == Criterial.status_draft) {
      this.dutyTaxRequest.dutyTaxStatusID = Criterial.dutyTax_status_draft;
    }
    else if (this.dutyTaxStatus == Criterial.status_reject) {
      this.dutyTaxRequest.dutyTaxStatusID = Criterial.dutyTax_status_reject;
    }
    else if (this.dutyTaxStatus == Criterial.status_submit) {
      this.dutyTaxRequest.dutyTaxStatusID = Criterial.dutyTax_status_submit;
    }
    else if (this.dutyTaxStatus == Criterial.status_approve) {
      this.dutyTaxRequest.dutyTaxStatusID = Criterial.dutyTax_status_approve;
    }
    this.dutyTaxRequest.dutyTaxStatus = this.dutyTaxStatusList.filter(status => status.ID == this.dutyTaxRequest.dutyTaxStatusID)[0];
  }

  // short cut key 
  @HostListener('document:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent): void {
    // Check if Ctrl + P is pressed
    if (event.ctrlKey && (event.key === 'p' || event.key === 'P' || event.key === 'ផ' || event.key === 'ភ')) {
      event.preventDefault(); // Prevent the default browser behavior for Ctrl + P (printing)
    } else if (event.key === "Escape") {
      this.router.navigate(["./duty-tax-summary"]);
    }
  }

  //get exchange rate by created date
  async getDutyTaxRate(date: Date) {
    this.dutyTaxRate = 0;
    date = this.datePip.formatdate(date, 'yyyy-MM-dd');
    await this.getDutyTaxRateByDate(date);
    return this.dutyTaxRate;
  }

  // get exchange rate
  getDutyTaxRateByDate(date: any): Promise<void> {
    return new Promise(resolve => {
      let filter = { "date": date, "typeID": this.dutyTaxRequest.booking.fileType?.code };
      this.dutyTaxRateService.getDutyTaxRateByDate(filter).subscribe(res => {
        if (res.status == StatusCode.success && (res.body.length > 0 && res.body[0] != null)) {
          this.dutyTaxRate = res.body[0].amount;
          resolve();
        } else {
          resolve();
        }
      })
    })
  }

  onFilteredPOD(val: string): PortModel[] { return this.PODList.filter(port => (port.country + "" + port.port + "" + port.code).toLowerCase().includes(val.toLowerCase())) }

  displayFnPOD(port: PortModel) { return port ? port.code ? port.port.toUpperCase() + ' (' + port.code + ')' : port.port.toUpperCase() : undefined; }

  onSelectionPODChanged(event: any) {
    if (event.option.value) {
      let port = event.option.value;
      this.dutyTaxRequest.clearancePort = port;
      this.dutyTaxRequest.clearancePortID = port.ID;
    }
  }

  //on change submit date
  async onChangeDate(event: any) {
    let submit_date = this.datePip.formatdate(new Date(event.value), 'yyyy-MM-dd');
    this.dutyTaxRequest.rateAmount = await this.getDutyTaxRate(submit_date);
  }
}
