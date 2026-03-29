import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, FormBuilder } from '@angular/forms';
import { Observable } from 'rxjs';
import { CustomerModel } from 'src/app/model/customer.model';
import { CustomerExpenseModel } from 'src/app/model/customer_expense.model';
import { UserModel } from 'src/app/model/user.model';
import { CustomerService } from 'src/app/services/customer/customer.service';
import { CustomerExpenseService } from 'src/app/services/customer/customer_expense.service';
import { Criterial } from 'src/app/services/predata/criterial';
import { SessionManagement } from 'src/app/utilities/session_management';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { map, startWith } from 'rxjs/operators';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { ActivatedRoute, Router } from '@angular/router';
import swal from 'sweetalert2';
import { MatSnackBar } from '@angular/material/snack-bar';

@Component({
  selector: 'app-customer-permission-form',
  templateUrl: './customer-permission-form.component.html',
  styleUrls: ['./customer-permission-form.component.scss']
})
export class CustomerPermissionFormComponent implements OnInit {
  customerExpense = new CustomerExpenseModel();
  session: SessionManagement = new SessionManagement();
  user: UserModel;
  isSaving = false;
  customerDetailForm: FormGroup;

  customersList: CustomerModel[]
  filteredCustomer: Observable<CustomerModel[]>

  constructor(
    private readonly customerExpenseService: CustomerExpenseService,
    private customerService: CustomerService,
    private readonly activateRoute: ActivatedRoute,
    private readonly matSnackbar: MatSnackBar,
    private formBuilder: FormBuilder,
    private router: Router
  ) { }

  ngOnInit(): void {
    this.user = this.session.getLoginSession() as UserModel;
    this.onLoadData();
    this.onLoadPredata();
    this.initForm();
  }

  initForm() {
    this.customerDetailForm = this.formBuilder.group(
      {
        customer: new FormControl(),
        booking: new FormControl(),
      }
    )
  }

  onLoadData() {
    const id = this.activateRoute.snapshot.paramMap.get('id');
    if (id) {
      this.customerExpenseService.getCustomerExpenseByID(parseInt(id)).subscribe(res => {
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.customerExpense = res.body[0] as CustomerExpenseModel;
          this.customerDetailForm.get("customer").setValue(this.customerExpense.customer);
        }
      });
    }
  }

  onLoadPredata() {
    this.customerService.getCustomerByType(Criterial.type_of_customer).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        res.body.forEach(cus => cus.name = cus.name.toUpperCase());
        this.customersList = res.body;
        this.filteredCustomer = this.customerDetailForm.get("customer").valueChanges.pipe(
          startWith(''),
          map(value => typeof value === 'string' ? value : value ? value.name : ''),
          map(name => name ? this.onFilteredCustomers(name) : this.customersList.slice())
        )
        // this.customerDetailForm.get("customer").setValue(this.customersList[0]);
      }
    })
  }

  onFilteredCustomers(name: String): CustomerModel[] { return this.customersList.filter(cust => (cust.name).toLowerCase().includes(name.toLowerCase()) == true) }

  displayCustomer(customer: CustomerModel) { return customer ? (customer.name) : undefined }

  onSelectionCustomerChanged(event: MatAutocompleteSelectedEvent) {
    if (event.option.value) {
      let customer = event.option.value as CustomerModel;
      this.customerExpense.customerID = customer.ID;
      this.customerExpense.name = customer.name;
      this.customerExpense.customer = customer;
    }
  }

  onSubmitCustomer() {
    this.customerExpense.modifyDate = new Date();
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
        this.customerExpenseService.saveCustomerExpense(this.customerExpense).subscribe(res => {
          if (res.status == StatusCode.success) {
            this.router.navigate(['/customer-permission']);
            this.matSnackbar.open(res.status, "Success", {
              duration: 4000,
            });
          } else {
            this.matSnackbar.open(res.status.toString(), "Success", {
              duration: 4000,
            });
          }
        })
      }
    })
  }
}
