import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormControl, FormGroup } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, Router } from '@angular/router';
import { UserModel } from 'src/app/model/user.model';
import { Criterial } from 'src/app/services/predata/criterial';
import { BaseComponent } from '../../baseComponent';
import { DieselLocationService } from 'src/app/services/diesel-location/diesel_location.service';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { DieselLocationModel } from 'src/app/model/diesel_location.model';
import { PredataService } from 'src/app/services/predata/predata.service';
import { PreData } from 'src/app/model/pre.data';
import { startWith, map } from 'rxjs/operators';
import { Observable } from 'rxjs';
import swal from 'sweetalert2';

@Component({
  selector: 'app-diesel-location-form',
  templateUrl: './diesel-location-form.component.html',
  styleUrls: ['./diesel-location-form.component.scss']
})
export class DieselLocationFormComponent extends BaseComponent implements OnInit {
  dieselLocation = new DieselLocationModel();
  dieselLocationForm: FormGroup;
  user: UserModel;
  borderList: PreData[] = [];
  filterBorderList: Observable<PreData[]>;
  isSaving = false;
  isSave = true;

  constructor(
    public router: Router,
    private route: ActivatedRoute,
    private formBuilder: FormBuilder,
    private matSnackbar: MatSnackBar,
    private predataService: PredataService,
    private dieselLocationService: DieselLocationService
  ) { super(router) }

  ngOnInit(): void {
    this.user = this.session.getLoginSession() as UserModel;
    this.permission = this.user.group.groupPermission.filter(res => res.pageID == Criterial.dieselLocationID)[0];
    if (this.permission?.isView) {
      this.initForm();
      this.onLoadData();
      this.onLoadPreData();
    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  initForm() {
    this.dieselLocationForm = this.formBuilder.group(
      {
        border: new FormControl(),
        location: new FormControl(),
        litter: new FormControl(),
      }
    )
  }

  onLoadData() {
    this.route.paramMap.subscribe(params => {
      let id = parseInt(params.get('id'));
      if (id) {
        this.isSaving = true;
        this.dieselLocationService.getDieselLocationByID(id).subscribe(res => {
          this.isSaving = false;
          if (res.status == StatusCode.success) {
            this.dieselLocation = res.body[0] as DieselLocationModel;
          } else {
            console.log(res.body);
            this.matSnackbar.open(res.body[0].toString(), "Close");
          }
        });
      }
    });
  }

  async onLoadPreData() {
    this.predataService.getPreDefinedsByCriterial(Criterial.border).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.borderList = res.body;
        this.filterBorderList = this.dieselLocationForm.get('border').valueChanges.pipe(
          startWith(''),
          map(value => typeof value === 'string' ? value : value ? value.name : ''),
          map(name => name ? this.onFilterBorder(name) : this.borderList.slice())
        )
      }
    })
  }

  onFilterBorder(val: string): PreData[] { return this.borderList.filter(el => el.value.toLowerCase().includes(val.toLowerCase())) }

  displayBorder(border: PreData) { return border?.value }

  onSelectionBorderChanged(event: any) {
    if (event.option.value) {
      let border = event.option.value as PreData;
      this.dieselLocation.border = border;
      this.dieselLocation.borderID = border.ID;
    }
  }

  onSubmitLocation() {
    swal({
      title: "Are you sure to save ?",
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
        this.dieselLocation.modify_by = this.user.lastName + " " + this.user.firstName;
        this.dieselLocationService.saveDieselLocation(this.dieselLocation).subscribe(res => {
          this.isSaving = false;
          if (res.status == StatusCode.success) {
            this.matSnackbar.open(res.status, res.status, {
              duration: 3000,
            });
            this.router.navigate(["/diesel-location"]);
          } else {
            this.matSnackbar.open(res.body[0].toString(), "Close");
            console.log(res.body);
          }
        })
      }
    });
  }
}
