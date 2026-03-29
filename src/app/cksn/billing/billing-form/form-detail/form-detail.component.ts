import { Component, HostListener, OnInit } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, Router } from '@angular/router';
import { BaseComponent } from 'src/app/cksn/baseComponent';
import { BillingModuleRequest } from 'src/app/model/billing.model';
import { ExpenseOperationModulRequest } from 'src/app/model/expenst_operation.model';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { MandatoryCustomerModel } from 'src/app/model/mandatory_customer.model';
import { PartnerPortalModel } from 'src/app/model/partnerPortal.model';
import { Permission } from 'src/app/model/permission.model';
import { PreData } from 'src/app/model/pre.data';
import { UserModel } from 'src/app/model/user.model';
import { BillingService } from 'src/app/services/billing/billing.service';
import { ExpenseRequest } from 'src/app/services/expenseoperation/expense.service';
import { Criterial } from 'src/app/services/predata/criterial';
import { PredataService } from 'src/app/services/predata/predata.service';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { Clipboard } from '@angular/cdk/clipboard';
import { SessionManagement } from 'src/app/utilities/session_management';
import { JWTHelper } from 'src/app/utilities/jwt';
import { environment_portal } from "src/environments/environment-portal.uat"
import { UserService } from 'src/app/services/user/user.service';
import { PartnerPortalService } from 'src/app/services/partnerPortal/partnerPortal.service';
import { BookingService } from 'src/app/services/booking/booking.service';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';

@Component({
  selector: 'app-form-detail',
  templateUrl: './form-detail.component.html',
  styleUrls: ['./form-detail.component.scss']
})
export class FormDetailComponent extends BaseComponent implements OnInit {
  billingRequestList: BillingModuleRequest[] = [];
  expenseRequestList: ExpenseOperationModulRequest[] = [];
  partnerExpenseRequestList: PartnerPortalModel[] = [];
  billingStatusList: PreData[] = [];
  expenseStatuses: PreData[] = [];
  portalStatuses: PreData[] = [];
  mandatoryData: MandatoryCustomerModel[] = [];
  isCustomerMaersk: MandatoryCustomerModel[] = [];
  isShowStamp: any = [];
  isEdit = "0";
  inviableLoading = true;
  isSaving = false;
  user: UserModel;
  filter = new CriterialFilter();
  expPermission: Permission;
  partnerPermission: Permission;
  permissionList = [];
  activeBtn: string;
  unActiveBtn: string;
  isTruckingFormat: boolean = false;
  isFocused: boolean = false;
  portalInviable = false;
  inviable = false;

  remarkList = [
    { "value": "Market" },
    { "value": "Declaration" }
  ];

  billingStatusDraftID = Criterial.billing_status_draft;
  billingStatusSubmitID = Criterial.billing_status_submitted;
  billingStatusApproveID = Criterial.billing_status_approved;
  billingStatusCompleteID = Criterial.billing_status_completed;
  billingStatusRejectID = Criterial.billing_status_reject;

  expenseStatusDraftID = Criterial.expense_status_draft;
  expenseStatusSubmitID = Criterial.expense_status_submitted;
  expenseStatusApproveID = Criterial.expense_status_approved;
  expenseStatusCompleteID = Criterial.expense_status_completed;
  expenseStatusRejectID = Criterial.expense_status_reject;

  partnerStatusDraftID: number = Criterial.portal_status_draft;
  partnerStatusSubmitID: number = Criterial.portal_status_submitted;
  partnerStatusApproveID: number = Criterial.portal_status_approved;
  partnerStatusCompletedID: number = Criterial.portal_status_completed;
  partnerStatusRejectID: number = Criterial.portal_status_reject;

  constructor(
    public router: Router,
    private readonly activateRoute: ActivatedRoute,
    private readonly predataService: PredataService,
    private readonly expenseRequestService: ExpenseRequest,
    private readonly datePip: DateFormatPipe,
    private readonly billingService: BillingService,
    private readonly matSnackbar: MatSnackBar,
    private readonly clipboard: Clipboard,
    private readonly sessionService: SessionManagement,
    private readonly jwtService: JWTHelper,
    private readonly userService: UserService,
    private readonly partnerPortalService: PartnerPortalService,
    private readonly bookingService: BookingService,
  ) { super(router) }

  ngOnInit(): void {
    this.user = this.session.getLoginSession() as UserModel;
    this.permission = this.user.group.groupPermission.filter(res => res.pageID == Criterial.billingsummaryID)[0];
    this.expPermission = this.user.group.groupPermission.filter(res => res.pageID == Criterial.expenseRequestID)[0];
    this.partnerPermission = this.user.group.groupPermission.filter(res => res.pageID == Criterial.partnerRequestID)[0];

    if (this.permission?.isView) {
      this.loadPredata();
      this.onLoadData();
      this.getUserPermission();
    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  getUserPermission() {
    let per = this.permission;
    // Operation permission
    if ((per.isSubmit || per.isDraft) && !per.isComplete) {
      this.activeBtn = Criterial.status_submit;
      this.unActiveBtn = Criterial.status_draft;
      this.permissionList.push(Criterial.status_draft, Criterial.status_submit);
    }

    // Management
    if (per.isApprove) {
      this.activeBtn = Criterial.status_approve;
      this.unActiveBtn = Criterial.status_reject;
      this.permissionList.push(this.unActiveBtn, Criterial.status_approve);
    }

    // Accounting
    if (per.isComplete) {
      this.activeBtn = Criterial.status_complete;
      this.permissionList.push(Criterial.status_complete);
    }
  }

  async loadPredata() {
    this.predataService.getPreDefinedsByCriterial(Criterial.billing_status).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.billingStatusList = res.body;
      }
    })
  }

  onLoadData() {
    const id = this.activateRoute.snapshot.paramMap.get('id');
    if (id) {
      this.isEdit = "1";
      this.inviableLoading = false;
      this.billingService.getBillingRequestByBookingID(parseInt(id)).subscribe(async res => {
        this.inviableLoading = true;
        this.billingRequestList = [];
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.billingRequestList = res.body as BillingModuleRequest[];
          this.billingRequestList.forEach(billing => {
            billing["subFile"] = billing.subBooking.map(x => x.billing_SubBooking.CKSNFile).join(", ");

            if (billing.operation) {
              billing["userName"] = billing.operation.lastName?.toUpperCase() + " " + billing.operation.firstName[0]?.toUpperCase() + billing.operation.firstName?.substring(1).toLowerCase();
            }
          })

          let CKSNFile = this.billingRequestList[0].CKSNFile;
          this.onViewExpense(CKSNFile);
          this.getPartnerExpense(CKSNFile);
        }
      })
    }
  }

  //Get due date change with duration
  onGetDuration(billingRequest: BillingModuleRequest) {
    let durations = 0;
    if (billingRequest.billing_date && billingRequest.due_date) {
      let date1 = new Date(billingRequest.billing_date);
      let date2 = new Date(billingRequest.due_date)

      // Convert dates to UTC timestamps
      let billing_date = Date.UTC(date1.getFullYear(), date1.getMonth(), date1.getDate());
      let due_date = Date.UTC(date2.getFullYear(), date2.getMonth(), date2.getDate());

      // Calculate duration
      let timeDiff = Math.abs(due_date - billing_date);

      // Display the result
      durations = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));
    }

    return durations;
  }

  // get expense by CKSNFile
  onViewExpense(CKSNFile: any) {
    this.getExpenseStatuses();
    this.filter.CKSNFile = CKSNFile?.toUpperCase().trim();
    this.filter.isViewAll = this.expPermission.isViewAll;
    this.filter.isDepartment = this.expPermission.isDepartment;
    this.filter.departmentID = this.user.group.departmentID;
    this.filter.groupID = this.user.group.ID;
    this.filter.operationID = this.user.ID;

    this.inviable = true;
    this.expenseRequestService.getBillingExpenseRequestByCKSNFile(this.filter).subscribe(res => {
      this.inviable = false;
      if (res.status == StatusCode.success && res.body.length > 0) {
        res.body.forEach(ex => {
          ex["userName"] = ex.operation.lastName.toUpperCase() + " " + ex.operation.firstName[0].toUpperCase() + ex.operation.firstName.substring(1).toLowerCase();
          ex.clearanceDate = ex.clearanceDate ? this.datePip.formatdate(ex.clearanceDate, "dd-MMM-yy") : "N/A";
          ex.submitDate = ex.submitDate ? this.datePip.formatdate(ex.submitDate, "dd-MMM-yy") : "N/A";
          ex.booking.commodity = ex.booking.commodity ? ex.booking.commodity : "N/A";
          ex.booking.consignee = ex.booking.consignee ? ex.booking.consignee.name ? ex.booking.consignee.name : "N/A" : "N/A";
          ex.booking.shipperExporterSeller = ex.booking.shipperExporterSeller ? ex.booking.shipperExporterSeller.name ? ex.booking.shipperExporterSeller.name : "N/A" : "N/A";
          ex.booking.customer = ex.booking.customer ? ex.booking.customer.name ? ex.booking.customer.name : "N/A" : "N/A";

          // sum total amount expense item
          let totalAmount = 0;
          ex.expensetemplate.forEach(ele => {
            totalAmount = totalAmount + (Number(ele.Cost) * Number(ele.quantity));
          })
          ex["totalAmount"] = totalAmount;

          // show truck inforamtion
          if (ex.booking) {
            let container = ex.booking.container;
            let bizPartner = "";
            let truckNo = "";
            let biz_partner = "";
            let truck_no = "";
            let truck_number = 0;
            let bizPartnerList = [];
            let clearanceDate = new Date(ex.clearanceDate);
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

            // set value
            bizPartner = biz_partner.slice(0, -3);
            let truck = truck_number > 0 ? "Truck*" + truck_number + " / " : "";
            truckNo = truck ? truck + truck_no.slice(0, -3) : truck_no.slice(0, -3);
            ex["bizPartner"] = bizPartner;
            ex["truckNo"] = truckNo;
          }
        })
        this.expenseRequestList = res.body;
        // this.inviable = false;

      }
      // else if (res.body.length <= 0) {
      //   this.ifExpense = false;
      //   if (this.partnerExpenseRequestList.length == 0) {
      //     this.matSnackbar.open("This billing doesn't have expenses yet!", "invalid", {
      //       duration: 3000,
      //     });
      //   }
      // }
    });
  }

  getExpenseStatuses() {
    this.predataService.getPreDefinedsByCriterial(Criterial.expense_status).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.expenseStatuses = res.body;
      }
    })
  }

  async getPartnerExpense(CKSNFile: any) {
    this.filter.isViewAll = true;
    this.filter.CKSNFile = CKSNFile?.toUpperCase().trim();
    const status = await this.loginPortal();
    if (status) {
      this.portalInviable = true;
      this.partnerPortalService.getPortalRequestByFile(this.filter).subscribe(res => {
        this.portalInviable = false;
        this.partnerExpenseRequestList = [];
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.formatPortalPartner(res.body);
          this.matSnackbar.open("Expense Partner Linked", "Close", {
            duration: 4000,
          });
        }
      });

      this.partnerPortalService.getPartnerPortalStatus(Criterial.portal_status).subscribe((res) => {
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.portalStatuses = res.body;
        }
      });
    }
  }

  formatPortalPartner(data: PartnerPortalModel[]) {
    data.forEach(async ex => {
      ex.booking = await this.getBookingPartnerByID(ex.bookingID);
      if (ex.user) {
        ex.user.firstName = ex.user.firstName ? ex.user.firstName.toLowerCase() : "";
        ex.user.firstName = ex.user.firstName[0]?.toUpperCase() + ex.user.firstName.slice(1);
        ex.user.lastName = ex.user.lastName ? ex.user.lastName.toUpperCase() : "";
      }

      ex.approveBy = await this.getApproveByID(ex.approveID);
      if (ex.approveBy) {
        ex.approveBy.firstName = ex.approveBy.firstName ? ex.approveBy.firstName.toLowerCase() : "";
        ex.approveBy.firstName = ex.approveBy.firstName[0]?.toUpperCase() + ex.approveBy.firstName.slice(1);
        ex.approveBy.lastName = ex.approveBy.lastName ? ex.approveBy.lastName.toUpperCase() : "";
      }

      if (ex.user) {
        ex.user.firstName = ex.user.firstName ? ex.user.firstName.toLowerCase() : "";
        ex.user.firstName = ex.user.firstName[0]?.toUpperCase() + ex.user.firstName.slice(1);
        ex.user.lastName = ex.user.lastName ? ex.user.lastName.toUpperCase() : "";
      }

      // sum total amount expense item
      let totalAmount = 0;
      ex.portalServiceItem.forEach(ele => {
        totalAmount = totalAmount + (Number(ele.cost) * Number(ele.quantity));
      })
      ex["totalAmount"] = totalAmount;

      // show truck information
      if (ex.booking) {
        let container = ex.booking.container;
        let bizPartner = "";
        let truckNo = "";
        let biz_partner = "";
        let truck_no = "";
        let truck_number = 0;
        let bizPartnerList = [];
        let clearanceDate = new Date(ex.clearance_date);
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

        // set value
        bizPartner = biz_partner.slice(0, -3);
        let truck = truck_number > 0 ? "Truck*" + truck_number + " / " : "";
        truckNo = truck ? truck + truck_no.slice(0, -3) : truck_no.slice(0, -3);
        ex["bizPartner"] = bizPartner;
        ex["truckNo"] = truckNo;
      }
    });

    this.partnerExpenseRequestList = data;
    // console.log("Partner: ", data);
  }

  getBookingPartnerByID(bookingID: number): Promise<any> {
    return new Promise((resolve) => {
      this.bookingService.getBookingPartnerByID(bookingID).subscribe({
        next: (res) => {
          if (res.status == StatusCode.success && res.body.length > 0) {
            resolve(res.body[0]);
          } else {
            console.log("Booking not found");
            resolve(undefined);
          }
        },
        error: (err) => {
          console.error('Error fetching booking:', err);
          resolve(undefined);
        }
      });
    });
  }

  getApproveByID(approveID: number): Promise<any> {
    return new Promise((resolve) => {
      this.userService.getApproveByID(approveID).subscribe((res) => {
        if (res.status == StatusCode.success && res.body.length > 0) {
          resolve(res.body[0]);
        } else {
          resolve(undefined);
        }
      });
    });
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
          }
          resolve(true);
        }, () => resolve(false));
      });
    }
    return Promise.resolve(true);
  }

  // update expense request status
  updateExpenseStatus(expenseRequest: ExpenseOperationModulRequest, expenseStatusID: number) {
    if (expenseStatusID == this.expenseStatusRejectID && !expenseRequest.feedback) {
      this.matSnackbar.open("Please add expense remark!", "Close");
      return;
    }

    let newDate = this.datePip.formatdate(new Date(), 'yyyy-MM-dd hh:mm aa');
    expenseRequest.expenseStatusID = expenseStatusID;
    expenseRequest.modify_date = newDate;
    expenseRequest.lastmodify_by = this.user.lastName + " " + this.user.firstName;

    if (expenseStatusID == this.expenseStatusApproveID) {
      expenseRequest.approveID = this.user.ID;
      expenseRequest.approve_date = newDate;
    }

    if (expenseStatusID == this.expenseStatusRejectID) {
      let num = 0;
      num++
      expenseRequest.numOfReject = expenseRequest.numOfReject + num;
    }

    this.expenseRequestService.updateExpenseStatus(expenseRequest).subscribe(res => {
      if (res.status == StatusCode.success) {
        expenseRequest.expenseStatus = this.expenseStatuses.filter(status => status.ID == expenseRequest.expenseStatusID)[0];
        let status = this.onValidateExitForm();
        if (status) {
          this.router.navigate(["/billing-summary"]);
        }
        this.matSnackbar.open(res.status, res.status, { duration: 4000 });

      } else {
        this.matSnackbar.open(res.body[0].toString(), "Close");
      }
    });
  }

  updatePartnerPortalStatus(partnerRequest: PartnerPortalModel, partnerPortalStatusID: number) {
    if (partnerPortalStatusID == this.partnerStatusRejectID && !partnerRequest.remark) {
      this.matSnackbar.open("Please add portal remark!", "Close");
      return;
    }

    let newDate = this.datePip.formatdate(new Date(), 'yyyy-MM-dd hh:mm aa');
    partnerRequest.portalStatusID = partnerPortalStatusID;
    partnerRequest.modify_date = newDate;
    partnerRequest.modify_by = this.user.lastName + " " + this.user.firstName;

    if (partnerPortalStatusID == this.partnerStatusApproveID) {
      partnerRequest.approveID = this.user.ID;
      partnerRequest.approve_date = newDate;
    }

    if (partnerPortalStatusID == this.partnerStatusRejectID) {
      let num = 0;
      num++
      partnerRequest.rejectNo = partnerRequest.rejectNo + num;
    }

    this.partnerPortalService.updatePartnerPortalStatus(partnerRequest).subscribe((res) => {
      if (res.status == StatusCode.success) {
        partnerRequest.portalStatus = this.portalStatuses.filter(status => status.ID == partnerRequest.portalStatusID)[0];
        let status = this.onValidateExitForm();
        if (status) {
          this.router.navigate(["/billing-summary"]);
        }
        this.matSnackbar.open(res.status, res.status, { duration: 4000 });
      } else {
        console.log(res.body);
        this.matSnackbar.open(res.body[0].toString(), "Close");
      }
    })
  }

  // validation exit form
  onValidateExitForm() {
    let status = true;
    let isNotExpenseApprove = this.expenseRequestList.filter(el => el.expenseStatusID != this.expenseStatusApproveID);
    let isNotBillingApprove = this.billingRequestList.filter(el => el.billingStatusID != this.billingStatusApproveID);
    let isNotPartnerExpenseApprove = this.partnerExpenseRequestList.filter(el => el.portalStatusID != this.partnerStatusApproveID);

    if (isNotExpenseApprove.length > 0) {
      status = false;
    }

    if (isNotBillingApprove.length > 0) {
      status = false;
    }

    if (isNotPartnerExpenseApprove.length > 0) {
      status = false;
    }

    return status;
  }

  @HostListener('document:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent): void {
    // Check if Ctrl + P is pressed
    if (event.ctrlKey && (event.key === 'p' || event.key === 'P' || event.key === 'ផ' || event.key === 'ភ')) {
      event.preventDefault(); // Prevent the default browser behavior for Ctrl + P (printing)

    } else if (event.key === "Escape") {
      this.router.navigate(["./billing-summary"]);
    }
  }

  getTotalAmount(billingRequest: BillingModuleRequest) {
    let totalAmount = 0;
    billingRequest.rateService.forEach(ele => {
      totalAmount = totalAmount + (Number(ele.Cost) * Number(ele.quantity));
    })

    return totalAmount;
  }

  getTotalVatAmount(billingRequest: BillingModuleRequest) {
    let totalVatAmount = 0;
    billingRequest.rateService.forEach(ele => {
      if (ele.vatAmount) {
        totalVatAmount = totalVatAmount + (Number(ele.vatAmount));
      }
    })

    return totalVatAmount;
  }

  // Calculate remark amount
  getRemarkAmountKHR(billingRequest: BillingModuleRequest) {
    let tax_due_balance_KHR = 0;
    tax_due_balance_KHR = (Number(billingRequest.total_remark) - (Number(billingRequest.balance_remark) + Number(billingRequest.tax_paid_remark)));

    return tax_due_balance_KHR;
  }

  getRemarkAmountUSD(billingRequest: BillingModuleRequest) {
    let tax_due_balance_USD = 0;
    let tax_due_balance_KHR = 0;
    tax_due_balance_KHR = (Number(billingRequest.total_remark) - (Number(billingRequest.balance_remark) + Number(billingRequest.tax_paid_remark)));
    tax_due_balance_USD = billingRequest.exchangeRate_remark > 0 ? tax_due_balance_KHR / billingRequest.exchangeRate_remark : 0;

    return tax_due_balance_USD;
  }

  // update billing status
  updateBillingStatus(billingRequest: BillingModuleRequest, billingStatusID: number) {
    if (billingStatusID == Criterial.billing_status_reject && !billingRequest.remark) {
      this.matSnackbar.open("Please add billing remark!", "Close");
      return;
    }

    let newDate = this.datePip.formatdate(new Date(), 'yyyy-MM-dd hh:mm aa');
    billingRequest.billingStatusID = billingStatusID;
    billingRequest.modify_date = newDate;
    billingRequest.lastmodify_by = this.user.lastName.toUpperCase() + " " + this.user.firstName[0].toUpperCase() + this.user.firstName.substring(1).toLowerCase();
    billingRequest.remark = billingRequest.remark;

    let num = 0;
    if (billingRequest.billingStatusID == Criterial.billing_status_reject) {
      num++
      billingRequest.numOfReject = billingRequest.numOfReject + num;
    }

    if (billingRequest.billingStatusID == Criterial.billing_status_approved) {
      billingRequest.approveID = this.user.ID;
      billingRequest.approve_date = newDate;
    }

    this.billingService.updateBillingStatus(billingRequest).subscribe(res => {
      if (res.status == StatusCode.success) {
        billingRequest.billingStatus = this.billingStatusList.filter(status => status.ID == billingStatusID)[0];
        let status = this.onValidateExitForm();
        if (status) {
          this.router.navigate(["/billing-summary"]);
        }
        this.matSnackbar.open(res.status, res.status, {
          duration: 3000,
        });

      } else {
        console.log(res.body);
        this.matSnackbar.open(res.status.toString(), "Close", {
          duration: 3000,
        });
      }
    });
  }

  // clipboard copy
  copyText(text: string) {
    if (text) {
      this.clipboard.copy(text);
      this.matSnackbar.open("Copied", "Success", { duration: 4000 });
    }
  }

}
