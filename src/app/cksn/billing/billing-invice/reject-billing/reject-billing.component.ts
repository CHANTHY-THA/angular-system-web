import { Component, HostListener, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Permission } from 'src/app/model/permission.model';
import { UserModel } from 'src/app/model/user.model';
import { BillingService } from 'src/app/services/billing/billing.service';
import { Criterial } from 'src/app/services/predata/criterial';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';
import { SessionManagement } from 'src/app/utilities/session_management';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { MatChipInputEvent } from '@angular/material/chips';
import { COMMA, ENTER } from '@angular/cdk/keycodes';
import { UserService } from 'src/app/services/user/user.service';
import { BillingModuleRequest } from 'src/app/model/billing.model';
import { MailService } from 'src/app/services/mail/mail.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { environment } from 'src/environments/environment';
import { EmailModel } from 'src/app/model/email.model';
import { FormControl, Validators } from '@angular/forms';
import { PredataService } from 'src/app/services/predata/predata.service';
import swal from 'sweetalert2';

const EMAIL_PATTERN = /^(([^<>()\[\]\\.,;:\s@"]+(\.[^<>()\[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;

@Component({
  selector: 'app-reject-billing',
  templateUrl: './reject-billing.component.html',
  styleUrls: ['./reject-billing.component.scss']
})
export class RejectBillingComponent implements OnInit {
  billingRequest = new BillingModuleRequest();
  message: string;
  session: SessionManagement = new SessionManagement();
  permission: Permission;
  inviableLoading = false;
  user = new UserModel();
  ToEmailList = [];
  CCEmailList = [];
  availableToEmails = [];
  availableCcEmails = [];
  readonly separatorKeysCodes = [ENTER, COMMA] as const;
  toEmailControl = new FormControl([], Validators.required);
  toEmailInputControl = new FormControl();
  ccEmailInputControl = new FormControl();
  messageControl = new FormControl([], Validators.required);

  constructor(
    private readonly billingService: BillingService,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly userService: UserService,
    private readonly mailService: MailService,
    private readonly matSnackbar: MatSnackBar,
    private readonly predataService: PredataService
  ) { }

  ngOnInit(): void {
    this.user = this.session.getLoginSession() as UserModel;
    this.permission = this.user.group.groupPermission.filter(res => res.pageID == Criterial.billingsummaryID)[0];
    if (this.permission?.isView) {
      this.onLoadData();
      this.getUserByID();
      this.onLoadPredata();
    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  onLoadData() {
    this.route.paramMap.subscribe(params => {
      const id = parseInt(params.get('id'));
      if (id) {
        this.inviableLoading = true;
        this.billingService.getBillingRequestByID(id).subscribe(res => {
          this.inviableLoading = false;
          if (res.status == StatusCode.success && res.body.length > 0) {
            this.billingRequest = res.body[0] as BillingModuleRequest;
          }
        });
      }
    })
  }

  onLoadPredata() {
    this.predataService.getPreDefinedsByCriterial(Criterial.to_email_address).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.availableToEmails = res.body.map(mail => mail.value);
      }
    })

    this.predataService.getPreDefinedsByCriterial(Criterial.cc_email_address).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.availableCcEmails = res.body.map(mail => mail.value);
      }
    })
  }

  // get user by id
  getUserByID() {
    this.userService.findUserByID(this.session.getUID()).subscribe(res => {
      this.user = res.body[0] as UserModel;
    });
  }

  get filteredToEmailList(): string[] {
    const input = this.toEmailInputControl.value?.toLowerCase() || '';
    return this.availableToEmails
      .filter(email => !this.ToEmailList.includes(email))
      .filter(email => email.toLowerCase().includes(input));
  }

  get filteredCcEmailList(): string[] {
    const input = this.ccEmailInputControl.value?.toLowerCase() || '';
    return this.availableCcEmails
      .filter(email => !this.CCEmailList.includes(email))
      .filter(email => email.toLowerCase().includes(input));
  }

  selectToEmail(email: string) {
    if (!this.ToEmailList.includes(email)) {
      this.ToEmailList.push(email);
      this.toEmailControl.setValue(this.ToEmailList);
    }
    this.toEmailInputControl.setValue('');
  }

  selectCcEmail(email: string) {
    if (!this.CCEmailList.includes(email)) {
      this.CCEmailList.push(email);
    }
    this.ccEmailInputControl.setValue('');
  }

  addToEmail(event: MatChipInputEvent): void {
    const value = (event.value || '').trim();
    if (value) {
      if (!this.isValidEmail(value)) {
        this.matSnackbar.open("Email address is invalid", "Close");
        return
      }

      if (this.ToEmailList.includes(value)) {
        this.matSnackbar.open("Email address is existed", "Close");
        return
      }

      this.ToEmailList.push(value);
      this.toEmailControl.setValue(this.ToEmailList);

      // Clear the input value
      event.chipInput!.clear();
      this.toEmailInputControl.setValue('');
    }
  }

  removeToEmail(email: string): void {
    const index = this.ToEmailList.indexOf(email);
    if (index >= 0) {
      this.ToEmailList.splice(index, 1);
      this.toEmailControl.setValue(this.ToEmailList);
    }
  }

  addCCEmail(event: MatChipInputEvent): void {
    const value = (event.value || '').trim();
    if (value) {
      if (!this.isValidEmail(value)) {
        this.matSnackbar.open("Cc email address is invalid", "Close");
        return
      }

      if (this.CCEmailList.includes(value)) {
        this.matSnackbar.open("Cc email address is existed", "Close");
        return
      }

      this.CCEmailList.push(value);

      // Clear the input value
      event.chipInput!.clear();
      this.ccEmailInputControl.setValue('');
    }
  }

  removeCCEmail(email: string): void {
    const index = this.CCEmailList.indexOf(email);
    if (index >= 0) {
      this.CCEmailList.splice(index, 1);
    }
  }

  // send email to request reject billing
  sendMail() {
    const sendMail = new EmailModel();
    sendMail.to = this.ToEmailList;
    sendMail.cc = this.CCEmailList;
    sendMail.message = this.message;
    sendMail.url = `${environment.url}/billing-summary?reject=true`;
    sendMail.invoiceNumber = this.billingRequest.invoiceNumber ? this.billingRequest.invoiceNumber : "";
    sendMail.billingID = this.billingRequest.ID;
    sendMail.htmlTemplate = "sendRequestHtml";

    const valid = this.onValidateSendEmail(sendMail);
    if (valid) {
      swal({
        title: "Are you sure to send?",
        html: "You won't be able to revert this!",
        type: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Yes',
      }).then((result) => {
        if (result.value) {
          this.inviableLoading = true;
          this.mailService.sendMail(sendMail).subscribe(res => {
            this.inviableLoading = false;
            if (res.status == StatusCode.success) {
              this.onUpdateRejectBilling();
            } else {
              this.matSnackbar.open(res.status.toString(), "Close", {
                duration: 3000,
              });
            }
          })
        }
      })
    }
  }

  isValidEmail(email: string): boolean {
    return EMAIL_PATTERN.test(email);
  }

  // validate send email
  onValidateSendEmail(sendMail: EmailModel) {
    let status = true;
    if (sendMail.to.length <= 0) {
      status = false;
      this.matSnackbar.open("Send To Email is required!", "Close", {
        duration: 3000,
      });
    }

    if (!sendMail.message) {
      status = false;
      this.matSnackbar.open("Enter Message for request reject billing.", "Close", {
        duration: 3000,
      });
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

  onUpdateRejectBilling() {
    this.billingRequest.isRequestReject = true;
    this.billingRequest.modify_date = new Date();
    this.billingRequest.lastmodify_by = this.user.lastName + " " + this.user.firstName;

    this.billingService.onUpdateRejectBilling(this.billingRequest).subscribe(res => {
      if (res.status == StatusCode.success) {
        this.matSnackbar.open(res.status, "Close", { duration: 3000 });
        this.router.navigate(["/billing-summary"]);

      } else {
        this.matSnackbar.open(res.body[0].toString(), "Close")
      }
    });
  }
}
