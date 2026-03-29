import { Component, OnInit } from '@angular/core';
import { BaseComponent } from '../../baseComponent';
import { FormGroup, FormControl } from '@angular/forms';
import { TruckModel } from '../../../model/truck.model';
import { Router, ActivatedRoute } from '@angular/router';
import { TruckService } from '../../../services/truck/truck.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { UserModel } from '../../../model/user.model';
import { Criterial } from '../../../services/predata/criterial';
import { ComponentUtilities } from '../../../utilities/componentUtilities';
import { StatusCode } from '../../../utilities/StatusCode';
import swal from 'sweetalert2';

@Component({
  selector: 'app-truck-form',
  templateUrl: './truck-form.component.html',
  styleUrls: ['./truck-form.component.scss']
})
export class TruckFormComponent extends BaseComponent implements OnInit {
  truckForm: FormGroup;
  truck = new TruckModel();
  isEdit = "0"
  isSaving = false;

  constructor(
    public router: Router,
    private truckService: TruckService,
    private matSnackbar: MatSnackBar,
    private route: ActivatedRoute
  ) {
    super(router)
  }

  ngOnInit() {
    let user = this.session.getLoginSession() as UserModel;
    this.permission = user.group.groupPermission.filter(res => res.pageID == Criterial.truckForm)[0];
    if (this.permission && this.permission.isView == true) {
      this.initForm();
      this.onLoadData();
    }
    else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  initForm() {
    this.truckForm = new FormGroup(
      {
        model: new FormControl(),
        weight: new FormControl(),
        plateNo: new FormControl()
      }
    )
  }

  onSave() {
    let truck = new TruckModel();
    truck.model = this.truck.model;
    truck.weight = this.truck.weight;
    truck.plateNo = this.truck.plateNo;

    swal({
      title: "Are you sure to save?",
      html: "You won't be able to revert this!",
      type: 'warning',
      showCancelButton: true,
      confirmButtonClass: 'btn btn-info',
      cancelButtonClass: 'btn btn-default',
      confirmButtonText: 'Yes',
      buttonsStyling: false
    }).then((result) => {
      if (result.value) {
        this.truckService.saveTruck(this.truck).subscribe(res => {
          if (res.status == StatusCode.success) {
            this.matSnackbar.open(res.body[0].toString(), res.status, {
              duration: 3000,
            });
            this.router.navigate(["/truck"]);
          } else {
            console.log(res.body);
            this.matSnackbar.open(res.body[0].toString(), "Close");
          }
        })
      }
    });
  }

  onLoadData() {
    this.route.paramMap.subscribe(params => {
      let id = parseInt(params.get('id'));
      if (id) {
        this.isEdit = "1"
        this.isSaving = true;
        this.truckService.getTruckByID(id).subscribe(res => {
          this.isSaving = false;
          if (res.status == StatusCode.success && res.body.length > 0) {
            this.truck = res.body[0] as TruckModel;

          } else {
            console.log(res.body);
            this.matSnackbar.open(res.body[0].toString(), "Close");
          }
        })
      }
    })
  }

}
