import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { BaseComponent } from '../cksn/baseComponent';
import { DateFormatPipe } from '../utilities/DateFormatPipe';
import { Router } from '@angular/router';
import { SessionManagement } from '../utilities/session_management';
import { Criterial } from '../services/predata/criterial';
import { UserModel } from '../model/user.model';
import { UserService } from '../services/user/user.service';
import { PredataService } from '../services/predata/predata.service';
import { OfficeService } from '../services/offices/office.service';
import { GroupService } from '../services/group/group.service';
import { DepartmentService } from '../services/department/department.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { StatusCode } from '../utilities/StatusCode';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { GroupModel } from '../model/group.model';
import { DepartmentModel } from '../model/department.model';
import { PreData } from '../model/pre.data';
import { OfficeModel } from '../model/office.model';
import { MatDialog } from '@angular/material/dialog';
import { DomSanitizer, SafeUrl } from '@angular/platform-browser';
import swal from 'sweetalert2';
import { FileUploadService } from '../services/file_upload/file_upload.service';
import { FileUploadModel } from '../model/file_upload.model';
import { ComponentUtilities } from '../utilities/componentUtilities';

@Component({
    selector: 'app-user-cmp',
    templateUrl: 'user.component.html',
    styleUrls: ['./user.component.scss']
})

export class UserComponent extends BaseComponent implements OnInit {
    userDetailForm: FormGroup;
    user = new UserModel();
    inviableLoading = true;
    groupList: GroupModel[];
    departmentList: DepartmentModel[];
    positionTypeList: PreData[];
    officeList: OfficeModel[];
    departmentID: number;
    isEdit = "0";
    session: SessionManagement = new SessionManagement();
    userLogin: UserModel;
    lengthOfService: any;
    maleProfile = "./assets/img/male-user-profile.png";
    femaleProfile = "./assets/img/female-user-profile.png";

    previewUrl: SafeUrl | string | null = null;
    selectedFile: File | null = null;
    pathName = 'upload_profile';
    imageLoading = false;

    constructor(
        private datePip: DateFormatPipe,
        public router: Router,
        private userService: UserService,
        private predataService: PredataService,
        private officeService: OfficeService,
        private groupService: GroupService,
        private departmentService: DepartmentService,
        private matSnackbar: MatSnackBar,
        private formBuilder: FormBuilder,
        public dialog: MatDialog,
        private readonly fileUploadService: FileUploadService,
        private cdr: ChangeDetectorRef,
        private sanitizer: DomSanitizer
    ) {
        super(router)
    }

    validation_messages = {
        phone: [
            { type: 'pattern', message: 'Enter a valid phone number' }
        ],
        email: [
            { type: 'pattern', message: 'Enter a valid email' }
        ]
    }

    ngOnInit() {
        this.userLogin = this.session.getLoginSession() as UserModel;
        this.permission = this.userLogin.group.groupPermission.filter(res => res.pageID == Criterial.dashboardID)[0];
        this.onLoadData();
        this.initForm();
        this.onLoadPredata();
    }

    initForm() {
        let lastNameControl = new FormControl('', { validators: Validators.compose([Validators.required]) })
        let firstNameControl = new FormControl('', { validators: Validators.compose([Validators.required]) })
        this.userDetailForm = this.formBuilder.group(
            {
                lastName: lastNameControl,
                firstName: firstNameControl,
                email: new FormControl(),
                gender: new FormControl(),
                dob: new FormControl(),
                telephone1: new FormControl(),
                telephone2: new FormControl(),
                positionID: new FormControl(),
                officeID: new FormControl(),
                dateJoined: new FormControl(),
                lengthOfService: new FormControl(),
                departmentID: new FormControl(),
                groupID: new FormControl(),
                streetNo: new FormControl(),
                homeNo: new FormControl(),
                village: new FormControl(),
                commune: new FormControl(),
                district: new FormControl(),
                province: new FormControl(),
            }
        )
    }

    // update user profile
    updateProfile(): void {
        let status = this.onValidationUser(this.user);
        if (status) {
            swal({
                title: "Are you sure to update?",
                html: "You won't be able to revert this!",
                type: 'warning',
                showCancelButton: true,
                confirmButtonClass: 'btn btn-info',
                cancelButtonClass: 'btn btn-default',
                confirmButtonText: 'Yes',
                buttonsStyling: false
            }).then(async (result) => {
                if (result.value) {
                    this.user.dob = this.datePip.formatdate(this.user.dob, 'yyyy-MM-dd');
                    if (this.selectedFile) {
                        await this.saveProfileImage();
                    }
                    this.userService.updateUser(this.user).subscribe(res => {
                        if (res.status == StatusCode.success) {
                            this.showSwal('success-message');
                        } else {
                            console.log(res.body);
                            this.matSnackbar.open(res.body[0].toString(), "Close");
                        }
                    });
                }
            });
        }
    }

    showSwal(type: string) {
        if (type == 'success-message') {
            swal({
                title: "Success",
                text: "Updated Successfully!",
                buttonsStyling: false,
                confirmButtonClass: "btn btn-success",
                type: "success",
                timer: 3000,
            }).then((result) => {
                // this.goToExit();
                window.location.reload();
            }).catch(swal.noop)
        }
    }

    // User Validation
    onValidationUser(user: UserModel) {
        let status = true;

        if (user.lastName == "" || user.firstName == "") {
            status = false;
            this.matSnackbar.open("Name can't be null!, Please select", "Invalid", {
                duration: 4000,
            });
        }
        else if (user.email == "") {
            status = false;
            this.matSnackbar.open("Email can't be null!, Please select", "Invalid", {
                duration: 4000,
            });
        }

        else if (user.userName == "") {
            status = false;
            this.matSnackbar.open("UserName can't be null!, Please select", "Invalid", {
                duration: 4000,
            });
        }

        return status;
    }

    onLoadPredata() {
        this.predataService.getPreDefinedsByCriterial(Criterial.staff_position).subscribe(rs => {
            if (rs.status == StatusCode.success && rs.body.length > 0) {
                this.positionTypeList = rs.body
            }
        })

        this.officeService.getAllOffices().subscribe(res => {
            if (res.status == StatusCode.success && res.body.length > 0) {
                this.officeList = res.body
            }
        })

        this.departmentService.getAllListDepartments().subscribe(res => {
            if (res.status == StatusCode.success && res.status.length > 0) {
                this.departmentList = res.body
            }
        })
    }

    onLoadData() {
        this.isEdit = "1";
        this.inviableLoading = false;
        this.userService.findUserByID(this.userLogin.ID).subscribe(res => {
            console.log(res);
            this.inviableLoading = true;
            if (res.status == StatusCode.success && res.body.length > 0) {
                this.user = res.body[0] as UserModel;
                this.user.lastName = this.user.lastName.toUpperCase();
                this.user.firstName = this.user.firstName[0].toUpperCase() + this.user.firstName.substring(1).toLowerCase();
                this.onDateJoinChange();
                this.departmentID = this.user.group.departmentID;
                this.getGroupByDepartmentID(this.departmentID);
                this.userDetailForm.get('lastName').disable();
                this.userDetailForm.get('firstName').disable();
                this.userDetailForm.get('lengthOfService').disable();
                this.user.gender = this.user.gender == "1" || this.user.gender === 'Male' ? "Male" : "Female";
                if (this.user.userImage && this.user.userImage.trim() !== '') {
                    this.loadProfileImage(this.user.userImage);
                } else {
                    this.previewUrl = this.user.gender === 'Male' ? this.maleProfile : this.femaleProfile;
                }
            }
        })
    }

    onDateJoinChange() {
        try {
            if (new Date().getTime() > new Date(this.user.dateJoined).getTime()) {
                let val = this.datePip.dateDiff(new Date(this.user.dateJoined), new Date())

                if (val >= 365) {
                    let year = Math.floor(val / 365)
                    let month = (new Date().getMonth() + 1) - (new Date(this.user.dateJoined).getMonth() + 1)
                    this.lengthOfService = year + " years " + Math.floor(month) + " months ";

                } else {
                    val = val / 30;
                    if (val < 1) {
                        this.lengthOfService = "" + val * 30 + " days";
                    }
                    else {
                        this.lengthOfService = "" + Math.round(val) + " months";
                    }
                }
            }
        } catch (error) {
            console.log(error)
            this.lengthOfService = "invalid length of service"
        }
    }

    getGroupByDepartmentID(departmentID) {
        this.groupService.getGroupByDepartmentID(departmentID).subscribe(res => {
            if (res.status == StatusCode.success && res.status.length > 0) {
                this.groupList = res.body;
            }
        })
    }

    // goToExit() {
    //     // check routing view
    //     if (this.permission?.isView) {
    //         this.router.navigate(["/dashboard"]);
    //     } else {
    //         this.router.navigate(["/home"]);
    //     }
    // }

    // Upload profile image to server — removes old file first if exists
    async saveProfileImage(): Promise<void> {
        const loadingSnack = this.matSnackbar.open('Uploading profile image... Please wait', 'Loading');
        try {
            // Step 1: Remove old image from folder if one already exists
            if (this.user.userImage && this.user.userImage.trim() !== '') {
                await this.removeOldProfileImage();
            }

            // Step 2: Upload new image
            await new Promise<void>((resolve, reject) => {
                this.fileUploadService.saveMultipleFiles(
                    [this.selectedFile],
                    this.userLogin.ID.toString(),
                    this.pathName
                ).subscribe({
                    next: (res: any) => {
                        if (res.status === StatusCode.success) {
                            // Backend appends timestamp: "uuid.jpg" → "uuid_timestamp.jpg"
                            // res.files[0].fileName = direct response shape
                            // res.body[0].fileName = interceptor-wrapped shape
                            const savedFileName = res.files?.[0]?.fileName || res.body?.[0]?.fileName;
                            this.user.userImage = savedFileName || this.selectedFile.name;
                            this.selectedFile = null;
                            resolve();
                        } else {
                            reject(new Error('Upload failed'));
                        }
                    },
                    error: (error) => reject(error)
                });
            });

            loadingSnack.dismiss();
        } catch (error) {
            loadingSnack.dismiss();
            this.matSnackbar.open('Error uploading profile image', 'Close', { duration: 4000 });
            throw error;
        }
    }

    // Remove old profile image record from server (by serviceID + fileName match)
    removeOldProfileImage(): Promise<void> {
        return new Promise((resolve) => {
            this.fileUploadService.getFilesByServiceID(this.userLogin.ID.toString()).subscribe({
                next: (res) => {
                    if (res.status === StatusCode.success && res.body?.length > 0) {
                        const oldFile: FileUploadModel = res.body.find(
                            (f: FileUploadModel) => f.fileName === this.user.userImage
                        );
                        if (oldFile) {
                            this.fileUploadService.removeFilesByID(oldFile.ID).subscribe({
                                next: () => resolve(),
                                error: () => resolve()  // Continue upload even if delete fails
                            });
                        } else {
                            resolve();
                        }
                    } else {
                        resolve();
                    }
                },
                error: () => resolve()  // Continue upload even if lookup fails
            });
        });
    }

    // Load existing profile image from server (same pattern as THC getFilesUploadByName)
    // blob → URL.createObjectURL → bypassSecurityTrustUrl → safe for [src] binding
    loadProfileImage(fileName: string): void {
        this.imageLoading = true;
        this.userService.getUserImage(fileName).subscribe(
            (blob: Blob) => {
                const objectUrl = URL.createObjectURL(blob);
                this.previewUrl = this.sanitizer.bypassSecurityTrustUrl(objectUrl);
                this.imageLoading = false;
                this.cdr.detectChanges();
            },
            () => {
                this.previewUrl = this.user.gender === 'Male' ? this.maleProfile : this.femaleProfile;
                this.imageLoading = false;
                this.cdr.detectChanges();
            }
        );
    }

    onSelectImage(event: any) {
        const file: File = event.target.files[0];
        if (!file) return;

        const allowedTypes = ['image/jpeg', 'image/png'];
        if (!allowedTypes.includes(file.type)) {
            this.matSnackbar.open('Only JPG and PNG images are allowed', 'Close', { duration: 4000 });
            event.target.value = '';
            return;
        }

        const maxSizeMB = 2;
        if (file.size > maxSizeMB * 1024 * 1024) {
            this.matSnackbar.open(`Image size must be less than ${maxSizeMB}MB`, 'Close', { duration: 4000 });
            event.target.value = '';
            return;
        }

        const ext = file.name.split('.').pop()?.toLowerCase();
        const uuidFileName = ComponentUtilities.UUID() + '.' + ext;
        this.selectedFile = new File([file], uuidFileName, { type: file.type });

        const reader = new FileReader();
        reader.onload = () => {
            this.previewUrl = reader.result as string;
        };
        reader.readAsDataURL(file);
    }
}
