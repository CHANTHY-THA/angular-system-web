import { Component, HostListener, OnInit } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, Router } from '@angular/router';
import { PartnerPortalModel } from 'src/app/model/partnerPortal.model';
import { PartnerPortalService } from 'src/app/services/partnerPortal/partnerPortal.service';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { Clipboard } from '@angular/cdk/clipboard';
import { PartnerPrintPageService } from 'src/app/cksn/print-page-component/partner-print-page';
import { Criterial } from 'src/app/services/predata/criterial';
import { UserModel } from 'src/app/model/user.model';
import swal from 'sweetalert2';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';
import { BookingService } from 'src/app/services/booking/booking.service';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import { BaseComponent } from 'src/app/cksn/baseComponent';

@Component({
  selector: 'app-partner-form',
  templateUrl: './partner-form.component.html',
  styleUrls: ['./partner-form.component.scss']
})
export class PartnerFormComponent extends BaseComponent implements OnInit {
  partnerRequest = new PartnerPortalModel();
  isEdit = "0";
  isSaving = false;
  partnerStatus = "";
  userName: string = "";
  portalStatusID: number;
  actionButton1: string;
  actionButton2: string;

  partnerStatusDraftID = Criterial.portal_status_draft;
  partnerStatusSubmitID = Criterial.portal_status_submitted;
  partnerStatusApproveID = Criterial.portal_status_approved;
  partnerStatusCompleteID = Criterial.portal_status_completed;
  partnerStatusRejectID = Criterial.portal_status_reject;

  constructor(
    public router: Router,
    private readonly route: ActivatedRoute,
    private readonly partnerPortalService: PartnerPortalService,
    private readonly matSnackbar: MatSnackBar,
    private readonly clipboard: Clipboard,
    private readonly partnerPrintPageService: PartnerPrintPageService,
    private readonly bookingService: BookingService,
    private readonly datePip: DateFormatPipe
  ) { super(router); }

  ngOnInit(): void {
    this.user = this.session.getLoginSession() as UserModel;
    this.permission = this.user.group.groupPermission.find((res) => res.pageID == Criterial.partnerRequestID);
    if (this.permission?.isView) {
      this.onLoadData();

      // Management
      if (this.permission.isApprove) {
        this.actionButton1 = Criterial.status_reject;
        this.actionButton2 = Criterial.status_approve;
      }

      // Accounting
      if (this.permission.isComplete) {
        this.actionButton2 = Criterial.status_complete;
      }

    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  onClickButtonStatus(status: any) {
    this.partnerStatus = status;
    this.onUpdatePortalStatus();
  }

  onUpdatePortalStatus() {
    this.getPortalStatus();
    let newDate = this.datePip.formatdate(new Date(), 'yyyy-MM-dd hh:mm aa');
    // this.partnerRequest.portalStatusID = this.partnerRequest.portalStatusID;
    this.partnerRequest.modify_date = newDate;
    this.partnerRequest.modify_by = this.user.lastName + " " + this.user.firstName;
    // this.partnerRequest.remark = this.partnerRequest.remark;

    if (this.partnerRequest.portalStatusID == Criterial.portal_status_approved) {
      this.partnerRequest.approveID = this.user.ID;
      this.partnerRequest.approve_date = newDate;
    }

    if (this.partnerRequest.portalStatusID == Criterial.portal_status_completed) {
      this.partnerRequest.completeID = this.user.ID;
      this.partnerRequest.complete_date = newDate;
    }

    if (this.partnerRequest.portalStatusID == Criterial.portal_status_reject) {
      this.partnerRequest.rejectNo = this.partnerRequest.rejectNo + 1;
    }

    // console.log(this.partnerRequest);

    let title = "Are you sure to " + this.partnerStatus + "?";
    let text = "You won't be able to revert this!";
    swal({
      title: title,
      html: text,
      type: 'warning',
      showCancelButton: true,
      confirmButtonClass: 'btn btn-info',
      cancelButtonClass: 'btn btn-default',
      confirmButtonText: 'Yes',
      buttonsStyling: false
    }).then((result) => {
      if (result.value) {
        this.isSaving = true;
        this.partnerPortalService.updatePartnerPortalStatus(this.partnerRequest).subscribe((res) => {
          this.isSaving = false;
          if (res.status == StatusCode.success) {
            this.router.navigate(["/partner-request"]);
            this.matSnackbar.open(res.status, res.status, {
              duration: 3000,
            });
          } else {
            this.matSnackbar.open(res.body[0].toString(), res.status, { duration: 4000 });
          }
        })
      }
    })
  }

  // get status for expense request
  getPortalStatus() {
    if (this.partnerStatus == Criterial.status_reject) {
      this.partnerRequest.portalStatusID = Criterial.portal_status_reject;
    } else if (this.partnerStatus == Criterial.status_approve) {
      this.partnerRequest.portalStatusID = Criterial.portal_status_approved;
    } else if (this.partnerStatus == Criterial.status_complete) {
      this.partnerRequest.portalStatusID = Criterial.portal_status_completed;
    }
  }

  validatePartnerData(partner: PartnerPortalModel) {
    let status = true;
    if (partner.portalStatusID == Criterial.portal_status_reject && (partner.remark == "" || partner.remark == null)) {
      status = false;
      this.matSnackbar.open("Please input remark!", "invalid", {
        duration: 3000,
      });
    }

    return status;
  }

  onLoadData() {
    this.route.paramMap.subscribe(params => {
      let id = parseInt(params.get('id')!);
      this.isSaving = true;
      if (id) {
        this.isEdit = "1";
        this.partnerPortalService.getPartnerPortalByID(id).subscribe(async (res) => {
          if (res.status == StatusCode.success) {
            this.isSaving = false;
            this.partnerRequest = res.body[0] as PartnerPortalModel;
            this.partnerRequest.booking = await this.getBookingPartnerByID(this.partnerRequest.bookingID);
            this.portalStatusID = this.partnerRequest.portalStatusID;
            this.userName = this.formatUserName(this.partnerRequest.user);

          } else {
            this.isSaving = false;
            console.log(res.body);
            this.matSnackbar.open("Partner Portal not found!", "Error", {
              duration: 4000,
            });
          }
        });
      }

      this.getTotalAmount();
    });
  }

  private formatUserName(user: UserModel): string {
    if (!user || !user.firstName || !user.lastName) return '';

    const last = user.lastName.toUpperCase();
    const first = user.firstName[0].toUpperCase() + user.firstName.substring(1).toLowerCase();
    return `${first} ${last}`;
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

  // Sum total amount expense
  getTotalAmount() {
    this.partnerRequest.amount = 0;
    this.partnerRequest.portalServiceItem.forEach(ele => {
      this.partnerRequest.amount = this.partnerRequest.amount + Number(ele.cost) * Number(ele.quantity);
    });
  }

  // copy text
  copyText(text: string) {
    if (text) {
      this.clipboard.copy(text);
      this.matSnackbar.open("Copied", "", { duration: 3000 });
    }
  }

  //==================Print page================
  @HostListener("document:keydown", ["$event"])
  handleKeyboardEvent(event: KeyboardEvent): void {
    // Check if Ctrl + P is pressed
    if (event.ctrlKey && (event.key === "p" || event.key === "P")) {
      this.onClickPrint();
      event.preventDefault();
    } else if (event.key === "Escape") {
      this.router.navigate(["./partner-request"]);
    }
  }

  // print page
  onClickPrint() {
    this.partnerRequest.isDownload = false;
    this.partnerPrintPageService.onPrintPartnerRequest(this.partnerRequest);
  }

  // download page
  onClickDownload() {
    this.partnerRequest.isDownload = true;
    this.partnerPrintPageService.onPrintPartnerRequest(this.partnerRequest);
  }

}
