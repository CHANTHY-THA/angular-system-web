import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormControl, FormGroup } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, Router } from '@angular/router';
import { UserModel } from 'src/app/model/user.model';
import { UserService } from 'src/app/services/user/user.service';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { SessionManagement } from 'src/app/utilities/session_management';
declare var $: any;

@Component({
  selector: 'app-reset-password',
  templateUrl: './reset-password.component.html',
  styleUrls: ['./reset-password.component.css']
})
export class ResetPasswordComponent implements OnInit {
  resetPasswordForm: FormGroup;
  newPassword: any = "";
  confirmPassword: any;
  inviableLoading = true;
  hide = true;
  user: any;
  msg = "";
  strength = "";
  session: SessionManagement = new SessionManagement()

  constructor(
    private formBuilder: FormBuilder,
    private matSnackbar: MatSnackBar,
    private router: Router,
    private userService: UserService,
    private activateRoute: ActivatedRoute
  ) { }

  ngOnInit(): void {
    this.onLoadData();
    this.initForm();
  }

  onLoadData() {
    this.activateRoute.queryParams.subscribe(param => {
      if (param["update"]) {
        let user = JSON.parse(param["update"])
        if (user.isEdit == "1") {
          this.userService.findUserByID(user.ID)
            .subscribe(res => {
              if (res.status == StatusCode.success && res.body.length > 0) {
                this.user = res.body[0] as UserModel;
              }
            })
        }
      }
    });
  }

  initForm() {
    this.resetPasswordForm = this.formBuilder.group({
      newPassword: new FormControl(),
      confirmPassword: new FormControl()
    });
  }

  // reset user password
  resetPassword() {
    this.inviableLoading = false;
    let status = this.onValidation(this.resetPasswordForm.value);
    if (status) {
      let user = { "ID": this.user.ID, "newPassword": this.newPassword }
      this.userService.resetPassword(user).subscribe(res => {
        if (res.status == StatusCode.success) {
          this.matSnackbar.open(res.body[0].toString(), res.status, {
            duration: 3000,
          });
          this.inviableLoading = true;
          this.router.navigate(["/users"])
          // refresh data
          this.newPassword = "";
          this.confirmPassword = "";
          this.msg = "";
          this.strength = "";

        } else {
          this.inviableLoading = true;
          this.matSnackbar.open(res.body[0].toString(), res.status, { duration: 4000 });
        }

      })

    } else {
      this.inviableLoading = true;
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

    // check condition new password must follow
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

    if (newpwd.length < 8) {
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

  // click show password
  onClickShow() {
    this.hide = !this.hide;
  }

}
