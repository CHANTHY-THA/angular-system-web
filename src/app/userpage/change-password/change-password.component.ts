import { Component, OnInit } from '@angular/core';
import { UntypedFormBuilder, UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { PreData } from 'src/app/model/pre.data';
import { Criterial } from 'src/app/services/predata/criterial';
import { PredataService } from 'src/app/services/predata/predata.service';
import { UserService } from 'src/app/services/user/user.service';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { SessionManagement } from 'src/app/utilities/session_management';
import swal from 'sweetalert2';
declare var $: any;

@Component({
  selector: 'app-change-password',
  templateUrl: './change-password.component.html',
  styleUrls: ['./change-password.component.css']
})
export class ChangePasswordComponent implements OnInit {
  changePasswordForm: UntypedFormGroup;
  oldPassword: any = "";
  newPassword: any = "";
  confirmPassword: any;
  invisibleLoading = true;
  user: any;
  msg = "";
  strength = "";
  session: SessionManagement = new SessionManagement();
  expiredUserPassword: PreData[] = [];
  durationValue = 0;
  showOldPassword = true;
  showNewPassword = true;
  showConfirmPassword = true;

  constructor(
    private readonly formBuilder: UntypedFormBuilder,
    private readonly matSnackbar: MatSnackBar,
    private readonly router: Router,
    private readonly userService: UserService,
    private readonly predataService: PredataService
  ) { }

  ngOnInit(): void {
    this.initForm();
  }

  initForm() {
    this.userService.findUserByID(this.session.getUID()).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.user = res.body[0];
      }
    })

    this.changePasswordForm = this.formBuilder.group({
      oldPassword: new UntypedFormControl(),
      newPassword: new UntypedFormControl(),
      confirmPassword: new UntypedFormControl()
    });
  }

  // click change password
  async onClick_ChangePassword() {
    await this.getExpiredPasswordSetting();
    if (this.user.expirationDate) {
      let durations = this.expiredUserPassword[0]?.value;
      let expirationDate = new Date(this.user.expirationDate);
      this.durationValue = Number(durations);
      expirationDate.setDate(expirationDate.getDate() + this.durationValue);
      this.user.expirationDate = expirationDate;
    }

    this.invisibleLoading = false;
    let oldPassword = this.changePasswordForm.value.oldPassword;

    let user = {
      "ID": this.user.ID,
      "oldPassword": oldPassword,
      "dbPassword": this.user.password,
      "newPassword": this.newPassword,
      "expirationDate": new Date()
    }

    let status = this.onValidation(this.changePasswordForm.value);
    if (status) {
      this.userService.updatePassword(user).subscribe(res => {
        if (res.status == StatusCode.success) {
          this.showSwal('success-message')
          this.invisibleLoading = true;
          // refresh data
          this.oldPassword = "";
          this.newPassword = "";
          this.confirmPassword = "";
          this.msg = "";
          this.strength = "";
        } else {
          this.invisibleLoading = true;
          this.matSnackbar.open(res.body[0].toString(), res.status, { duration: 4000 });
        }
      })
    } else {
      this.invisibleLoading = true;
    }
  }

  showSwal(type) {
    if (type == 'success-message') {
      swal({
        title: "Good job!",
        text: "Your password updated!",
        buttonsStyling: false,
        confirmButtonClass: "btn btn-success",
        type: "success"
      }).then((result) => {
        this.router.navigate(["/dashboard"])
      }).catch(swal.noop)
    }
  }

  // check special character and number in new password
  validatePassword() {
    let regularExpression = /^(?=.*[-\#\$\.\%\&\@\!\+\=\<\>\*])(?=.*[a-zA-Z])(?=.*\d).{8,20}$/;
    let min = 8;
    let max = 20;
    let passwordScore = 0;

    // check new password is strong or weak
    let lowerCase = this.newPassword.match(/[a-z]/);
    let upperCase = this.newPassword.match(/[A-Z]/);
    let numbers = this.newPassword.match(/[0-9]/);
    let specialCharacters = this.newPassword.match(/[\!\~\@\&\#\$\%\^\&\*\(\)\{\}\?\-\_\+\=]/);

    if (lowerCase) {
      passwordScore += 20;
    }

    if (upperCase) {
      passwordScore += 20;
    }

    if (numbers) {
      passwordScore += 20;
    }

    if (specialCharacters) {
      passwordScore += 20;
    }

    if (this.newPassword.length >= 8) {
      passwordScore += 20;
    }

    let strPwd = document.getElementById("strenght");
    this.strength = "";
    let color = "";
    if (passwordScore >= 100) {
      this.strength = "Strong";
      color = "green";

    } else if (passwordScore >= 80) {
      this.strength = "Medium";
      color = "gray";

    } else if (passwordScore >= 60) {
      this.strength = "Weak";
      color = "maroon";

    } else if (passwordScore < 60) {
      this.strength = "Very Weak";
      color = "red";
    }

    strPwd != null ? strPwd.style.color = color : "";

    // check condition new pasword must follow
    this.msg = "";
    if (this.newPassword != "") {

      if (this.newPassword.length < min || this.newPassword.length > max) {
        this.msg = "Password must be 8-20 characters"

      } else if (!regularExpression.test(this.newPassword)) {
        this.msg = "Password atleast one uper or lowercase, number and special character"
      }

    } else {
      this.strength = "";
    }

  }

  // password validation
  onValidation(value) {
    let status = true;
    let newpwd = value.newPassword != undefined ? value.newPassword : "";
    let conpwd = value.confirmPassword != undefined ? value.confirmPassword : "";
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const expDate = new Date(this.user.expirationDate);
    expDate.setHours(0, 0, 0, 0);

    if (today < expDate) {
      status = false;
      this.matSnackbar.open("Change password is limited, You can change next " + this.durationValue + " days.", "Failed", {
        duration: 4000,
      });

    } else if (value.oldPassword == undefined) {
      status = false;
      this.matSnackbar.open("Enter old Password", "Failed", {
        duration: 4000,
      });

    } else if (newpwd.length < 8) {
      status = false;
      this.matSnackbar.open("New Password < 8 characters", "Failed", {
        duration: 4000,
      });

    } else if (conpwd.length < 8) {
      status = false;
      this.matSnackbar.open("Confirm Password < 8 characters", "Failed", {
        duration: 4000,
      });

    } else if (this.newPassword.length > 20) {
      status = false;
      this.matSnackbar.open("New Password > 20 characters", "Failed", {
        duration: 4000,
      });

    } else if (conpwd.length > 20) {
      status = false;
      this.matSnackbar.open("Confirm Password > 20 characters", "Failed", {
        duration: 4000,
      });

    } else if (newpwd != conpwd) {
      status = false;
      this.matSnackbar.open("Confirm Password Incorrect", "Failed", {
        horizontalPosition: "center",
        verticalPosition: "bottom",
        duration: 4000,
      });
    }

    return status;
  }

  // get expired password setting
  getExpiredPasswordSetting(): Promise<void> {
    return new Promise(resolve => {
      this.predataService.getPreDefinedsByCriterial(Criterial.self_expired_duration).subscribe(res => {
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.expiredUserPassword = res.body;
          resolve();
        } else {
          resolve();
        }
      })
    })
  }

}
