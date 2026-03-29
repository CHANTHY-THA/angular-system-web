import { Component, HostListener, OnInit } from '@angular/core';
import { StatusCode } from '../../../utilities/StatusCode';
import { BusinessPartnerModel } from '../../../model/businesspartner.model';
import { Validators, FormBuilder, FormGroup, FormControl } from '@angular/forms';
import { BusinessPartnerService } from '../../../services/business/business-partner.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router, ActivatedRoute } from '@angular/router';
import { UserModel } from '../../../model/user.model';
import { Criterial } from '../../../services/predata/criterial';
import { ComponentUtilities } from '../../../utilities/componentUtilities';
import { BaseComponent } from '../../baseComponent';
import swal from 'sweetalert2';
import { PreData } from 'src/app/model/pre.data';
import { PredataService } from 'src/app/services/predata/predata.service';

@Component({
  selector: 'app-business-form',
  templateUrl: './business-form.component.html',
  styleUrls: ['./business-form.component.scss']
})
export class BusinessFormComponent extends BaseComponent implements OnInit {
  bizDetailForm: FormGroup;
  business = new BusinessPartnerModel();
  isSaving = false;
  isEdit = "0";
  businessTypeList: PreData[] = [];

  constructor(
    private formBuilder: FormBuilder,
    private bizService: BusinessPartnerService,
    public router: Router,
    private route: ActivatedRoute,
    private matSnackbar: MatSnackBar,
    private readonly predataService: PredataService
  ) {
    super(router)
  }

  ngOnInit() {
    this.user = this.session.getLoginSession() as UserModel;
    this.permission = this.user.group.groupPermission.filter(res => res.pageID == Criterial.businessFormPageID)[0];
    if (this.permission && this.permission.isView == true) {
      this.initForm();
      this.checkModifyPermission();
      this.onLoadData();
      this.onLoadPreData();
    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  initForm() {
    let lastNameControl = new FormControl();
    let nameControl = new FormControl('', Validators.required);
    let companyControl = new FormControl('', Validators.required);
    let phoneControl = new FormControl();
    let handPhoneControl = new FormControl();
    let emailControl = new FormControl('', Validators.compose([
      Validators.required,
      Validators.pattern('^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+.[a-zA-Z0-9-.]+$')
    ]));
    let faxControl = new FormControl('', { validators: Validators.compose([]) });
    let websiteControl = new FormControl('', { validators: Validators.compose([]) });
    let descriptionControl = new FormControl('', { validators: Validators.compose([]) });
    let positionControl = new FormControl('', { validators: Validators.compose([]) });

    this.bizDetailForm = this.formBuilder.group(
      {
        name: nameControl,
        company: companyControl,
        lastName: lastNameControl,
        telephone: phoneControl,
        handPhone: handPhoneControl,
        email: emailControl,
        fax: faxControl,
        website: websiteControl,
        description: descriptionControl,
        position: positionControl,
        groupName: new FormControl(),
        groupChatID: new FormControl(),
        businessType: new FormControl(),
      }
    )
  }

  onSubmitBizDetail() {
    if (this.bizDetailForm.invalid) {
      this.bizDetailForm.markAllAsTouched();
      this.matSnackbar.open("Please fill all required fields correctly.", "Close");
      return;
    }

    // Your existing email validation
    let regexp = new RegExp(/^(([^<>()\[\]\\.,;:\s@"]+(\.[^<>()\[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/);
    if (!regexp.test("" + this.business.email)) {
      this.matSnackbar.open("Invalid email", "Close");
      return;
    }

    console.log(this.business);

    swal({
      title: "Are you sure to save?",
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
        this.bizService.saveBusinessPartner(this.business).subscribe(res => {
          this.isSaving = false;
          if (res.status == StatusCode.success) {
            this.matSnackbar.open(res.status, "Close", { duration: 3000 });
            this.router.navigate(["/business"]);
          } else {
            console.log(res);
            this.matSnackbar.open(res.body[0].toString(), "Close");
          }
        });
      }
    });
  }

  onLoadData() {
    this.route.paramMap.subscribe(params => {
      let id = parseInt(params.get('id'));
      if (id) {
        this.isEdit = "1";
        this.isSaving = true;
        this.bizService.getBusinessPartnerByID(id).subscribe(res => {
          this.isSaving = false;
          console.log(res.body);
          
          if (res.status == StatusCode.success && res.body.length > 0) {
            this.business = res.body[0] as BusinessPartnerModel;
          }
        })
      }
    })
  }

  validation_messages = {
    name: [{ type: 'required', message: "Name is required" }],
    company: [{ type: 'required', message: "Company is required" }],
    firstName: [{ type: 'required', message: "First name is required" }],
    lastName: [{ type: 'required', message: "Last name is required" }],
    dob: [{ type: 'required', message: "DOB is required" }],
    phone: [
      { type: 'required', message: 'Phone is required' }
    ],
    email: [
      { type: 'required', message: 'Email is required' },
      { type: 'pattern', message: 'Enter a valid email' }
    ]
  }

  @HostListener('document:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent): void {
    // Check if Ctrl + P is pressed
    if (event.ctrlKey && (event.key === 'p' || event.key === 'P' || event.key === 'ផ' || event.key === 'ភ')) {
      event.preventDefault(); // Prevent the default browser behavior for Ctrl + P (printing)
    } else if (event.key === "Escape") {
      this.router.navigate(["./business"]);
    }
  }

  onLoadPreData() {
    this.predataService.getPreDefinedsByCriterial(Criterial.business_partner_type).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.businessTypeList = res.body;
      }
    })
  }
}