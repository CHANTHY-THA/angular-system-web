import { Component, HostListener, OnInit } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, Router } from '@angular/router';
import { CarrierModel } from 'src/app/model/carrier.model';
import { Permission } from 'src/app/model/permission.model';
import { PreData } from 'src/app/model/pre.data';
import { UserModel } from 'src/app/model/user.model';
import { CarrierService } from 'src/app/services/carrier/carrier.service';
import { Criterial } from 'src/app/services/predata/criterial';
import { PredataService } from 'src/app/services/predata/predata.service';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';
import { SessionManagement } from 'src/app/utilities/session_management';
import { StatusCode } from 'src/app/utilities/StatusCode';
import swal from 'sweetalert2';

@Component({
  selector: 'app-carrier-form',
  templateUrl: './carrier-form.component.html',
  styleUrls: ['./carrier-form.component.scss']
})
export class CarrierFormComponent implements OnInit {
  CarrierDetailForm: FormGroup;
  session: SessionManagement = new SessionManagement();
  permission: Permission;
  carrier = new CarrierModel();
  isSaving = false;
  isEdit = "0";
  typeList: PreData[] = [];

  validation_messages = {
    name: [
      { type: 'required', message: "Name is required" }
    ],
    company: [
      { type: 'required', message: "Company is required" }
    ],
    phone: [
      { type: 'required', message: 'Phone is required' },
      { type: 'pattern', message: 'Enter a valid phone number' }
    ],
    email: [
      { type: 'pattern', message: 'Enter a valid email' }
    ]
  }

  constructor(
    private readonly formBuilder: FormBuilder,
    public router: Router,
    private readonly activateRoute: ActivatedRoute,
    private readonly carrierService: CarrierService,
    private readonly matSnackbar: MatSnackBar,
    private readonly predataService: PredataService,
  ) { }

  ngOnInit(): void {
    let user = this.session.getLoginSession() as UserModel;
    this.permission = user.group.groupPermission.find(res => res.pageID == Criterial.carrierID);
    if (this.permission && this.permission.isView) {
      this.loadPreData();
      this.initForm();
      this.onLoadData();
    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  initForm() {
    let nameControl = new FormControl('', { validators: Validators.compose([Validators.required]) })
    let emailControl = new FormControl('', Validators.pattern('^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\\.[a-zA-Z0-9-.]+$'))
    let faxControl = new FormControl('', { validators: Validators.compose([]) })
    let websiteControl = new FormControl('', { validators: Validators.compose([]) })
    let descriptionControl = new FormControl('', { validators: Validators.compose([]) })
    let positionControl = new FormControl('', { validators: Validators.compose([]) })

    this.CarrierDetailForm = this.formBuilder.group(
      {
        name: nameControl,
        company: new FormControl(),
        telephone: new FormControl(),
        handPhone: new FormControl(),
        email: emailControl,
        fax: faxControl,
        website: websiteControl,
        description: descriptionControl,
        position: positionControl,
        address: new FormControl(),
        iata: new FormControl(),
        code: new FormControl(),
        type: new FormControl()
      }
    )
  }

  loadPreData() {
    this.predataService.getPreDefinedsByCriterial(Criterial.carrier_type).subscribe({
      next: res => {
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.typeList = res.body;
          if (this.isEdit == "0") {
            this.carrier.typeID = this.typeList[0].ID;
          }
        }
      },
      error: err => {
        this.matSnackbar.open('Failed to load carrier types. Please refresh.', 'Close', { duration: 4000 });
        console.error('loadPreData error:', err);
      }
    });
  }

  onSubmitCarrierDetail() {
    let regexp = new RegExp(/^(([^<>()\[\]\\.,;:\s@"]+(\.[^<>()\[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/);
    if (this.carrier.email && regexp.test("" + this.carrier.email) == false) {
      this.matSnackbar.open("Validation", "Invalid email", { duration: 4000 });
      return
    }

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
        this.carrierService.addCarrier(this.carrier).subscribe({
          next: res => {
            this.isSaving = false;
            if (res.status == StatusCode.success) {
              this.matSnackbar.open('Saved successfully', 'OK', { duration: 3000 });
              this.router.navigate(["/carrier"]);
            } else {
              this.matSnackbar.open(res.body?.[0]?.toString() ?? 'Save failed', 'Close', { duration: 4000 });
            }
          },
          error: err => {
            this.isSaving = false;
            this.matSnackbar.open('An error occurred while saving. Please try again.', 'Close', { duration: 4000 });
            console.error('addCarrier error:', err);
          }
        })
      }
    });
  }

  onLoadData() {
    const id = this.activateRoute.snapshot.paramMap.get('id');
    if (id) {
      this.isEdit = "1";
      this.isSaving = true;
      this.carrierService.getCarriersByID(Number.parseInt(id)).subscribe({
        next: res => {
          this.isSaving = false;
          if (res.status == StatusCode.success && res.body.length > 0) {
            this.carrier = res.body[0] as CarrierModel;
          } else {
            this.matSnackbar.open('Carrier not found.', 'Close', { duration: 4000 });
          }
        },
        error: err => {
          this.isSaving = false;
          this.matSnackbar.open('Failed to load carrier data. Please try again.', 'Close', { duration: 4000 });
          console.error('getCarriersByID error:', err);
        }
      });
    }
  }

  @HostListener('document:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent): void {
    // Check if Ctrl + P is pressed
    if (event.ctrlKey && (event.key === 'p' || event.key === 'P' || event.key === 'ផ' || event.key === 'ភ')) {
      event.preventDefault(); // Prevent the default browser behavior for Ctrl + P (printing)
    } else if (event.key === "Escape") {
      this.router.navigate(["./carrier"]);
    }
  }
}
