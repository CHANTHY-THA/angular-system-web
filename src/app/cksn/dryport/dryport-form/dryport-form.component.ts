import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { UserModel } from 'src/app/model/user.model';
import { Criterial } from 'src/app/services/predata/criterial';
import { BaseComponent } from '../../baseComponent';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';
import { FormBuilder, FormControl, FormGroup } from '@angular/forms';
import { DryPortModel } from 'src/app/model/dryport.model';
import { DryportService } from 'src/app/services/dryport/dryport.service';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { MatSnackBar } from '@angular/material/snack-bar';
import swal from 'sweetalert2';

@Component({
  selector: 'app-dryport-form',
  templateUrl: './dryport-form.component.html',
  styleUrls: ['./dryport-form.component.scss']
})
export class DryPortFormComponent extends BaseComponent implements OnInit {
  dryPortRequest = new DryPortModel();
  user: UserModel;
  dryPortDetailForm: FormGroup;
  isSaving = false;

  constructor(
    public router: Router,
    private readonly route: ActivatedRoute,
    private readonly formBuilder: FormBuilder,
    private readonly dryPortService: DryportService,
    private readonly matSnackbar: MatSnackBar,
  ) { super(router); }

  ngOnInit(): void {
    this.user = this.session.getLoginSession() as UserModel;
    this.permission = this.user.group.groupPermission.find(res => res.pageID == Criterial.dryPortPageID);
    if (this.permission && this.permission.isView) {
      this.initForm();
      this.onLoadData();
    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  initForm() {
    this.dryPortDetailForm = this.formBuilder.group({
      khName: new FormControl(),
      engName: new FormControl(),
      description: new FormControl()
    });
  }

  onLoadData() {
    this.route.paramMap.subscribe(params => {
      let id = Number.parseInt(params.get('id'));
      if (id) {
        this.isSaving = true;
        this.dryPortService.getDryPortByID(id).subscribe(res => {
          this.isSaving = false;
          if (res.status == StatusCode.success) {
            this.dryPortRequest = res.body[0];
          } else {
            console.log(res.body);
            this.matSnackbar.open(res.body[0].toString(), "close");
          }
        });
      }
    });
  }

  onSaveDryPort() {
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
        this.isSaving = true;
        this.dryPortService.saveDryPort(this.dryPortRequest).subscribe(res => {
          this.isSaving = false;
          if (res.status == StatusCode.success) {
            this.matSnackbar.open(res.status, res.status, {
              duration: 4000,
            });
            this.router.navigate(['/dryport-summary']);
          } else {
            console.log(res.body);
            this.matSnackbar.open(res.body[0].toString(), "close");
          }
        });
      }
    });
  }
}
