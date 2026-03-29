import { Component, HostListener, OnInit } from '@angular/core';
import { CustomerModel } from '../../../model/customer.model';
import { FormControl, Validators, FormGroupDirective, NgForm, FormBuilder, FormGroup } from '@angular/forms';
import { CustomerService } from '../../../services/customer/customer.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { Router, ActivatedRoute } from '@angular/router';
import { DateFormatPipe } from '../../../utilities/DateFormatPipe';
import { StatusCode } from '../../../utilities/StatusCode';
import { ComponentUtilities } from '../../../utilities/componentUtilities';
import { UserModel } from '../../../model/user.model';
import { Criterial } from '../../../services/predata/criterial';
import { BaseComponent } from '../../baseComponent';
import { PredataService } from '../../../services/predata/predata.service';
import { PreData } from '../../../model/pre.data';
import { CustomerType } from '../../../model/customer.type';
import { startWith, map } from 'rxjs/operators';
import { CountryService } from '../../../services/countrys/country.service';
import { Observable } from 'rxjs';
import { CountryResponse } from '../../../model/country.response';
import swal from 'sweetalert2';
import { MandatoryCustomerModel } from 'src/app/model/mandatory_customer.model';

export class ErrorStateMatcher extends BaseComponent implements ErrorStateMatcher {
  isErrorState(control: FormControl | null, form: FormGroupDirective | NgForm | null): boolean {
    const isSubmitted = form && form.submitted;
    return !!(control && control.invalid && (control.dirty || control.touched || isSubmitted))
  }
}

@Component({
  selector: 'app-customer-form',
  templateUrl: './customer-form.component.html',
  styleUrls: ['./customer-form.component.scss']
})
export class CustomerFormComponent extends BaseComponent implements OnInit {
  customerDetailForm: FormGroup;
  clientType: FormControl;
  validation_messages = {
    nameEn: [{ type: 'required', message: "NameEn is required" }],
    nameKH: [{ type: 'required', message: "NameKH is required" }],
    phone: [{ type: 'pattern', message: 'Enter a valid phone number' }],
    email: [{ type: 'pattern', message: 'Enter a valid email' }],
    clientType: [{ type: 'required', message: 'Type is required' }],
    VATNo: [{ type: 'required', message: 'VAT No is required' }],
  }

  customer = new CustomerModel();
  clientTypeList: PreData[];
  customerModuleList: PreData[];
  isSaving = false;
  isSave = true;

  countryList: CountryResponse[]
  countryResponse: CountryResponse
  filteredCountry: Observable<CountryResponse[]>

  constructor(
    private formBuilder: FormBuilder,
    private customerService: CustomerService,
    private predataService: PredataService,
    private countryService: CountryService,
    public router: Router,
    private activateRoute: ActivatedRoute,
    private matSnackbar: MatSnackBar,
    private datePip: DateFormatPipe) {
    super(router)
  }

  ngOnInit() {
    let user = this.session.getLoginSession() as UserModel;
    this.permission = user.group.groupPermission.filter(res => res.pageID == Criterial.customersPageID)[0];
    if (this.permission && this.permission.isView == true) {
      this.initForm();
      this.checkModifyPermission();
      this.loadPredata();
      this.onLoadData();
    }
    else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify)
    }
  }

  countryFrmController: FormControl;
  initForm() {
    let NameEnControl = new FormControl('', { validators: Validators.compose([Validators.required]) })
    let NameKhControl = new FormControl('', { validators: Validators.compose([Validators.required]) })
    let VATNoFrmControl = new FormControl('', { validators: Validators.compose([Validators.required]) })
    this.countryFrmController = new FormControl()
    this.clientType = new FormControl()
    this.customerDetailForm = this.formBuilder.group(
      {
        nameEn: NameEnControl,
        nameKH: NameKhControl,
        telephone1: new FormControl(),
        telephone2: new FormControl(),
        email1: new FormControl(),
        email2: new FormControl(),
        contactName: new FormControl(),
        contactPhone: new FormControl(),
        city: new FormControl(),
        countryCode: new FormControl(),
        country: this.countryFrmController,
        isCustomer: new FormControl(),
        VATNo: VATNoFrmControl,
        VATNo2: new FormControl(),
        clientType: this.clientType,
        streetNo: new FormControl(),
        homeNo: new FormControl(),
        address1: new FormControl(),
        address2: new FormControl(),
        duration: new FormControl(),
        itemName: new FormControl(),
        module: new FormControl(),
        description: new FormControl(),
        requiredItem: new FormControl()
      }
    )
  }

  // onClick_new() {
  //   this.customer = new CustomerModel();
  // }

  onLoadData() {
    const id = this.activateRoute.snapshot.paramMap.get('id');
    if (id) {
      this.isSaving = true;
      this.customerService.findCustomerByID(id).subscribe(res => {
        this.isSaving = false;
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.customer = res.body[0] as CustomerModel;          
          this.customer.name = this.customer.name.toUpperCase();
          let customerType = [];
          this.countryService.getListCountrys().subscribe(res => {
            this.countryList = res.body;
            try {
              if (this.countryList != null) {
                this.countryFrmController.setValue(this.countryList.filter(res => res.description.toLowerCase() == this.customer.country.toLowerCase())[0])
              }
            }
            catch (err) {
              console.log(err)
            }
          })

          this.customer.customerType.forEach(res => {
            if (res.isActive == 1) {
              customerType.push(res.predataID);
            }
          })
          this.clientType.setValue(customerType);
        }
      })
    }
  }

  //On Submit Customer
  onSubmitCustomer() {
    this.getCustomerTypeSelected();
    let regexp = new RegExp(/^(([^<>()\[\]\\.,;:\s@"]+(\.[^<>()\[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/);
    if (regexp.test(this.customer.email1) == false) {
      this.matSnackbar.open("Validation", "Invalid email", {
        duration: 4000,
      });
      return
    }

    let user = this.session.getLoginSession() as UserModel;
    this.customer.modifyBy = user.lastName.toUpperCase() + " " + user.firstName[0].toUpperCase() + user.firstName.substring(1).toLowerCase();
    this.customer.modifyDate = this.datePip.formatdate(new Date(), 'yyyy-MM-dd hh:mm aa');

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
        this.customerService.addCustomers(this.customer).subscribe(res => {
          this.isSaving = false;                    
          if (res.status == StatusCode.success) {
            this.matSnackbar.open(res.status, res.status, {
              duration: 3000,
            });
            this.router.navigate(["/customers"]);

          }else {
            console.log(res.body);
            this.matSnackbar.open(res.body.toString(), res.status, {
              duration: 4000,
            });
          }
        })
      } else {
        this.isSaving = false;
      }
    }).catch(swal.noop);
  }

  //#region getCustomerTypeSelected()
  getCustomerTypeSelected() {
    let listClientTypeSelected: any[] = this.clientType.value
    // let customerType : CustomerType
    if (this.customer.customerType.length > 0) {

      // #1 function append list 
      listClientTypeSelected.forEach(typeSelected => {
        // data found existing customer type
        // find record in customer type ID
        let filterData = this.customer.customerType.filter(res => res.predataID == typeSelected)
        if (filterData.length > 0) {
          // get only none duplicate
          let filterData2 = listClientTypeSelected.filter(res => res = !filterData[0].predataID)
          if (filterData2.length > 0) {
            let customerType = new CustomerType()
            customerType.predataID = typeSelected
            this.customer.customerType.push(customerType)
          }
        }
        // if new record
        else {
          // prevent invalid data 
          let isExistingData = this.customer.customerType.filter(res => res.predataID == typeSelected)
          if (isExistingData.length == 0) {
            let customerType = new CustomerType()
            customerType.predataID = typeSelected
            this.customer.customerType.push(customerType)
          }
        }
      })

      //#2 set status to sero 
      this.customer.customerType.forEach(rs => { rs.isActive = 0 })
      // loop find record that still active by set status to 1
      listClientTypeSelected.forEach(typeSelected => {
        this.customer.customerType.filter(f => f.predataID == typeSelected)[0].isActive = 1
      })
    }
    else {
      // add new 
      listClientTypeSelected.forEach(res => {
        let customerType = new CustomerType()
        customerType.isActive = 1
        customerType.predataID = res
        this.customer.customerType.push(customerType)
      })
    }

  }
  //#endregion getCustomerTypeSelected()

  onCheckboxCustomerChanged(event) {
    this.customer.isCustomer = event.checked
    if (event.checked) {
      this.customerDetailForm.get("VATNo").setValidators(Validators.required)
    }
    else {
      this.customerDetailForm.get("VATNo").setValidators([])
    }
  }

  loadPredata() {
    this.predataService.getPreDefinedsByCriterial(Criterial.customer_module).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.customerModuleList = res.body;
        this.customerDetailForm.get('module').setValue(res.body[0].value);
      }
    })

    this.predataService.getPreDefinedsByCriterial(Criterial.clientType).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.clientTypeList = res.body

        // this.clientType.setValue([87]);
        this.clientType.value == null ? this.clientType.setValue([87]) : undefined;
        this.clientType.setValidators(Validators.required)
      }
    })

    this.countryService.getListCountrys().subscribe(res => {
      // console.log(res)
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.countryList = res.body

        this.filteredCountry = this.countryFrmController.valueChanges.pipe(
          startWith(''),
          map(value => typeof value == 'string' ? value : value ? value.name : ''),
          map(name => name ? this.onfilteredCountry(name) : this.countryList.slice())
        )
      }
    })
  }

  onfilteredCountry(name: String): CountryResponse[] { return this.countryList.filter(con => (con.description).toLowerCase().includes(name.toLowerCase()) == true) }
  displayCountry(country: CountryResponse) { return country ? (country.description) : undefined }
  onSelectionCountryChanged(event: MatAutocompleteSelectedEvent) {
    if (event.option.value) {
      this.countryResponse = event.option.value as CountryResponse
      this.customer.country = this.countryResponse.description
      this.customer.countryCode = this.countryResponse.countryCode
      this.customer.city = this.countryResponse.capital
    }
  }

  @HostListener('document:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent): void {
    // Check if Ctrl + P is pressed
    if (event.ctrlKey && (event.key === 'p' || event.key === 'P' || event.key === 'ផ' || event.key === 'ភ')) {
      event.preventDefault(); // Prevent the default browser behavior for Ctrl + P (printing)

    } else if (event.key === "Escape") {
      this.router.navigate(["/customers"]);
    }
  }

  onClickAdd() {
    let formDetail = this.customerDetailForm.value;
    let mandatoryData = new MandatoryCustomerModel();
    mandatoryData.name = formDetail.itemName;
    mandatoryData.module = formDetail.module;
    mandatoryData.description = formDetail.description;
    mandatoryData.requiredItem = formDetail.requiredItem;

    let status = this.onValidationData(mandatoryData);
    if (status) {
      this.customer.mandatoryData.push(mandatoryData);
    }
  }

  onValidationData(mandatoryData: MandatoryCustomerModel) {
    let status = true;
    let isExisted = this.customer.mandatoryData.filter(el => el.name.toLocaleLowerCase().includes(mandatoryData.name.toLocaleLowerCase()));

    if (isExisted.length > 0) {
      status = false;
      this.matSnackbar.open("Data is existed!", "Close");
    }

    return status;
  }

  rowSelected = new MandatoryCustomerModel();
  onEditEven(row: MandatoryCustomerModel) {
    if (this.isSave) {
      this.isSave = false;

      if (this.rowSelected == undefined) {
        this.rowSelected = row;
      }

      if (this.rowSelected != row) {
        this.rowSelected.editing = false;
        row.editing = true;
        this.rowSelected = row;
      }
      else {
        this.rowSelected.editing = true;
      }
    }
  }

  onClick_Save(row: MandatoryCustomerModel) {
    this.isSave = true;
    if (this.rowSelected == undefined) {
      this.rowSelected = row;
    }

    if (this.rowSelected == row) {
      this.rowSelected.editing = true;
      row.editing = false;
      this.rowSelected = row;
    }
    else {
      this.rowSelected.editing = false;
    }
  }

  onClick_delete(row: MandatoryCustomerModel) {
    let indexArray = this.customer.mandatoryData.indexOf(row)
    if (this.customer.mandatoryData[indexArray].ID == undefined) {
      this.customer.mandatoryData.splice(indexArray, 1)
      this.matSnackbar.open("Deleted", "success", {
        duration: 4000,
      });
    }
    else {
      this.customer.mandatoryData[indexArray].isActive = false;
      this.customer.mandatoryData = this.customer.mandatoryData.filter(res => res.isActive == true);
      this.matSnackbar.open("Deleted", "success", {
        duration: 4000,
      });
    }
  }
}