import { Component, OnInit, AfterViewInit } from '@angular/core';
import { forkJoin } from 'rxjs';
import { ActivatedRoute, Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { UserModel } from '../../../model/user.model';
import { DateFormatPipe } from '../../../utilities/DateFormatPipe';
import { UserService } from '../../../services/user/user.service';
import { StatusCode } from '../../../utilities/StatusCode';
import { PredataService } from '../../../services/predata/predata.service';
import { OfficeService } from '../../../services/offices/office.service';
import { PreData } from '../../../model/pre.data';
import { Criterial } from '../../../services/predata/criterial';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { GroupService } from '../../../services/group/group.service';
import { DepartmentService } from '../../../services/department/department.service';
import { GroupModel } from '../../../model/group.model';
import { DepartmentModel } from '../../../model/department.model';
import { ComponentUtilities } from '../../../utilities/componentUtilities';
import { BaseComponent } from '../../baseComponent';
import { OfficeModel } from 'src/app/model/office.model';
import swal from 'sweetalert2';

@Component({
  selector: 'app-user-form',
  templateUrl: './user-form.component.html',
  styleUrls: ['./user-form.component.scss']
})
export class UserFormComponent extends BaseComponent implements OnInit, AfterViewInit {
  hide = true;
  userDetailForm: FormGroup;
  departmentID: number;
  isEdit: string = "0";
  groupList: GroupModel[];
  departmentList: DepartmentModel[];
  positionTypeList: PreData[];
  officeList: OfficeModel[];
  user = new UserModel();
  isSaving = false;

  constructor(
    private readonly datePip: DateFormatPipe,
    private readonly userService: UserService,
    private readonly predataService: PredataService,
    private readonly officeService: OfficeService,
    private readonly groupService: GroupService,
    private readonly departmentService: DepartmentService,
    private readonly activateRoute: ActivatedRoute,
    public router: Router,
    private readonly matSnackbar: MatSnackBar,
    private readonly formBuilder: FormBuilder,
  ) {
    super(router)
  }

  validation_messages = {
    lastname: [{ type: 'required', message: "lastName is required" }],
    firstname: [{ type: 'required', message: "firstName is required" }],
    username: [{ type: 'required', message: "userName is required" }],
    password: [{ type: 'required', message: "password is required" }],
    phone: [
      { type: 'pattern', message: 'Enter a valid phonenumber' }
    ],
    email: [
      { type: 'pattern', message: 'Enter a valid email' }
    ],
    clientType: [
      { type: 'required', message: 'Type is required' }
    ],
    VATNo: [
      { type: 'required', message: 'VAT No is required' }
    ]
  }

  genderList = [
    { "ID": "1", "value": "Male" },
    { "ID": "2", "value": "Female" }
  ]

  ngOnInit() {
    let user = this.session.getLoginSession() as UserModel;
    this.permission = user.group.groupPermission.find(res => res.pageID == Criterial.userFormPageID);
    if (this.permission && this.permission.isView == true) {
      this.initForm();
      this.loadLookups();
      this.onLoadData();
    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  loadLookups() {
    forkJoin([
      this.predataService.getPreDefinedsByCriterial(Criterial.staff_position),
      this.officeService.getAllOffices(),
      this.departmentService.getAllListDepartments()
    ]).subscribe({
      next: ([positions, offices, departments]) => {
        if (positions.status == StatusCode.success && positions.body.length > 0) {
          this.positionTypeList = positions.body;
        }
        if (offices.status == StatusCode.success && offices.body.length > 0) {
          this.officeList = offices.body;
          this.user.officeID = offices.body[0].ID;
        }
        if (departments.status == StatusCode.success && departments.body.length > 0) {
          this.departmentList = departments.body;
        }
      },
      error: () => {
        ComponentUtilities.showNotification("Failed to load form data. Please refresh.", Criterial.warningNotify);
      }
    });
  }

  initForm() {
    let lastNameControl = new FormControl('', { validators: Validators.compose([Validators.required]) })
    let firstNameControl = new FormControl('', { validators: Validators.compose([Validators.required]) })
    let userNameControl = new FormControl('', { validators: Validators.compose([Validators.required]) })
    let passwordControl = new FormControl('', { validators: Validators.compose([Validators.required]) })
    this.userDetailForm = this.formBuilder.group(
      {
        lastName: lastNameControl,
        firstName: firstNameControl,
        gender: new FormControl(),
        dob: new FormControl(),
        telephone1: new FormControl(),
        telephone2: new FormControl(),
        email: new FormControl(),
        positionID: new FormControl(),
        dateJoined: new FormControl(),
        lengthOfService: new FormControl(),
        streetNo: new FormControl(),
        homeNo: new FormControl(),
        province: new FormControl(),
        district: new FormControl(),
        commune: new FormControl(),
        village: new FormControl(),
        officeID: new FormControl(),
        userName: userNameControl,
        departmentID: new FormControl(),
        password: passwordControl,
        groupID: new FormControl(),
        neverExpiredPassword: new FormControl()
      }
    )
  }

  ngAfterViewInit(): void {
    this.userDetailForm.get("lengthOfService").disable();
    if (this.isEdit == '0') {
      this.user.dateJoined = new Date();
    }
  }

  //On Click Save User
  onClick_Save(): void {
    this.user.dob = this.datePip.formatdate(this.user.dob, 'yyyy-MM-dd');
    this.user.dateJoined = this.datePip.formatdate(this.user.dateJoined, 'yyyy-MM-dd');
    this.user.firstName = this.user.firstName[0].toUpperCase() + this.user.firstName.substring(1).toLowerCase();
    delete this.user.lengthOfService;

    let status = this.onValidationUser(this.user);
    if (status) {
      let title = "Are you sure to save?"
      swal({
        title: title,
        text: "You won't be able to revert this!",
        type: 'warning',
        showCancelButton: true,
        confirmButtonClass: 'btn btn-info',
        cancelButtonClass: 'btn btn-default',
        confirmButtonText: 'Yes',
        buttonsStyling: false

      }).then((result) => {
        if (result.value) {
          this.isSaving = true;
          if (this.isEdit == '0') {
            this.user.expirationDate = new Date();
            this.userService.addUser(this.user).subscribe(res => {
              if (res.status == StatusCode.success) {
                this.matSnackbar.open(res.body[0].toString(), res.status, {
                  duration: 3000,
                });
                this.isSaving = false;
                this.router.navigate(["/users"]);

              } else {
                this.isSaving = false;
                this.matSnackbar.open(res.body[0].toString(), res.status, {
                  duration: 3000,
                });
              }
            })

          } else {
            this.userService.updateUser(this.user).subscribe(res => {
              if (res.status == StatusCode.success) {
                this.matSnackbar.open(res.body[0].toString(), res.status, {
                  duration: 3000,
                });
                this.isSaving = false;
                this.router.navigate(["/users"]);

              } else {
                this.isSaving = false;
                this.matSnackbar.open(res.body[0].toString(), res.status, {
                  duration: 3000,
                });
              }
            })
          }

        }
      });
    }
  }

  // User Validation
  onValidationUser(user: UserModel) {
    let status = true;

    if (user.lastName == "" || user.firstName == "") {
      status = false;
      this.matSnackbar.open("Name can't be null!, Please add", "Invalid", {
        duration: 4000,
      });
    }

    if (user.positionID == null) {
      status = false;
      this.matSnackbar.open("Position can't be null!, Please select", "Invalid", {
        duration: 4000,
      });
    }

    if (user.officeID == null) {
      status = false;
      this.matSnackbar.open("Office can't be null!, Please select", "Invalid", {
        duration: 4000,
      });
    }

    if (user.userName == "") {
      status = false;
      this.matSnackbar.open("User Name can't be null!, Please add", "Invalid", {
        duration: 4000,
      });
    }

    if (user.password == "" || user.password == null) {
      status = false;
      this.matSnackbar.open("Password can't be null!, Please add", "Invalid", {
        duration: 4000,
      });
    }

    if (this.departmentID == null) {
      status = false;
      this.matSnackbar.open("Department can't be null!, Please select", "Invalid", {
        duration: 4000,
      });
    }

    if (user.groupID == null) {
      status = false;
      this.matSnackbar.open("Group can't be null!, Please select", "Invalid", {
        duration: 4000,
      });
    } else

      try {
        this.user.group = this.groupList.find(g => g.ID.toString().includes(this.user.groupID.toString()))
        this.user.office = this.officeList.find(f => f.ID.toString().includes(this.user.officeID.toString()))
      }
      catch (error) {
        status = false;
        this.matSnackbar.open(`Invalid group ${error}`, "Close", {
          duration: 3000,
        });
      }

    return status;
  }

  onLoadData() {
    const id = this.activateRoute.snapshot.paramMap.get('id');
    if (!id) return;

    const parsedId = Number.parseInt(id, 10);
    if (isNaN(parsedId)) {
      ComponentUtilities.showNotification("Invalid user ID.", Criterial.warningNotify);
      return;
    }

    this.isEdit = "1";
    this.isSaving = true;
    this.userService.findUserByID(parsedId).subscribe({
      next: res => {
        this.isSaving = false;
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.user = res.body[0] as UserModel;
          this.onDateJoinChange();
          this.departmentID = this.user.group.departmentID;
          this.getGroupByDepartmentID(this.departmentID);
          this.user.firstName = this.user.firstName.toLowerCase();
          this.user.firstName = this.user.firstName[0].toUpperCase() + this.user.firstName.slice(1);
          this.user.lastName = this.user.lastName.toUpperCase();
        }
      },
      error: () => {
        this.isSaving = false;
        ComponentUtilities.showNotification("Failed to load user. Please try again.", Criterial.warningNotify);
      }
    });
  }

  onDepartmentSelectChanged() {
    this.getGroupByDepartmentID(this.departmentID);
  }

  getGroupByDepartmentID(departmentID: number) {
    this.groupService.getGroupByDepartmentID(departmentID).subscribe({
      next: res => {
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.groupList = res.body;
          if (this.user.group) {
            this.user.group = this.groupList.find(q => q.ID === this.user.groupID);
            this.user.groupID = this.user.group?.ID;
          } else {
            this.user.groupID = this.groupList[0].ID;
          }
        }
      },
      error: () => {
        ComponentUtilities.showNotification("Failed to load groups. Please try again.", Criterial.warningNotify);
      }
    });
  }

  onDateJoinChange() {
    try {

      if (new Date().getTime() > new Date(this.user.dateJoined).getTime()) {
        let val = this.datePip.dateDiff(new Date(this.user.dateJoined), new Date())

        if (val >= 365) {
          let year = Math.floor(val / 365)
          let month = (new Date().getMonth() + 1) - (new Date(this.user.dateJoined).getMonth() + 1)
          this.user.lengthOfService = year + " years " + Math.floor(month) + " months ";

        } else {
          val = val / 30;
          if (val < 1) {
            this.user.lengthOfService = "" + val * 30 + " days";
          }
          else {
            this.user.lengthOfService = "" + Math.round(val) + " months";
          }
        }
      }
    } catch (error) {
      console.log(error)
      this.user.lengthOfService = "invalid length of service"
    }

  }

}
