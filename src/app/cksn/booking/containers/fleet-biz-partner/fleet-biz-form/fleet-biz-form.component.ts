import { Component, HostListener, OnInit } from '@angular/core';
import { FormBuilder, FormControl, FormGroup } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, Router } from '@angular/router';
import { ContainerModel } from 'src/app/model/container.model';
import { FleetBizPartnerModel } from 'src/app/model/fleet_bizPartner';
import { PreData } from 'src/app/model/pre.data';
import { TruckModel } from 'src/app/model/truck.model';
import { UserModel } from 'src/app/model/user.model';
import { ContainerService } from 'src/app/services/container/container.service';
import { FleetBizPartnerService } from 'src/app/services/fleet_bizPartner/fleet-biz-partner.service';
import { Criterial } from 'src/app/services/predata/criterial';
import { PredataService } from 'src/app/services/predata/predata.service';
import { TruckService } from 'src/app/services/truck/truck.service';
import { SessionManagement } from 'src/app/utilities/session_management';
import { StatusCode } from 'src/app/utilities/StatusCode';
import swal from 'sweetalert2';

@Component({
  selector: 'app-fleet-biz-form',
  templateUrl: './fleet-biz-form.component.html',
  styleUrls: ['./fleet-biz-form.component.scss']
})
export class FleetBizFormComponent implements OnInit {
  isSaving = false;
  bizDetailForm: FormGroup;
  fleetBiz = new FleetBizPartnerModel();
  session: SessionManagement = new SessionManagement()
  user: UserModel;
  statusUpdateList: PreData[] = [];

  constructor(
    private formBuilder: FormBuilder,
    private readonly activateRoute: ActivatedRoute,
    private fleetBizPartnerService: FleetBizPartnerService,
    private matSnackbar: MatSnackBar,
    private router: Router,
    private truckService: TruckService,
    private containerService: ContainerService,
    private readonly predataService: PredataService
  ) { }

  ngOnInit(): void {
    this.user = this.session.getLoginSession() as UserModel;
    this.initForm();
    this.onLoadData();
    this.onLoadPredata();
  }

  initForm() {
    this.bizDetailForm = this.formBuilder.group(
      {
        containerNo: new FormControl(),
        plateNo: new FormControl(),
        driverTel: new FormControl(),
        description: new FormControl(),
      }
    )
  }

  onLoadData() {
    const id = this.activateRoute.snapshot.paramMap.get('id');
    if (id) {
      this.isSaving = true;
      this.fleetBizPartnerService.getFleetBizPartnerByID(parseInt(id)).subscribe(res => {
        this.isSaving = false;
        if (res.status == StatusCode.success) {
          this.fleetBiz = res.body[0] as FleetBizPartnerModel;
        }
      })
    }
  }

  onLoadPredata() {
    this.predataService.getPreDefinedsByCriterial(Criterial.fleetBizPartnerStatus).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.statusUpdateList = res.body;
      }
    })
  }

  async onClickApprove() {
    let plateNo = this.fleetBiz.plateNo.trim();
    let truck = await this.getTruckByName(plateNo);
    let container = new ContainerModel();
    container.ID = this.fleetBiz.containerID;
    container.truckID = truck?.ID;
    container.truck = truck;
    container.driverTel = this.fleetBiz.driverTel;
    container.driverName = this.fleetBiz.driverName;
    container.modify_date = new Date();
    container.modify_by = this.user.ID;
    console.log(container);

    let status = this.onValidation(container);
    if (status) {
      swal({
        title: "Are you sure to Approve?",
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
          this.containerService.onUpdateContainerBizPartner(container).subscribe(res => {
            this.isSaving = false;
            if (res.status == StatusCode.success) {
              this.onSaveFleetBiz();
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

  onSaveFleetBiz() {
    let status = this.statusUpdateList.filter(el => el.value.toLowerCase().includes(Criterial.status_approved.toLowerCase()))[0];
    this.fleetBiz.modifyDate = new Date();
    this.fleetBiz.modify_by = this.user.firstName + " " + this.user.lastName;
    this.fleetBiz.statusID = status.ID;
    this.fleetBiz.status = status;

    this.fleetBizPartnerService.onSaveFleetBizPartner(this.fleetBiz).subscribe(res => {
      if (res.status == StatusCode.success) {
        this.router.navigate(["/fleet-bizPartner"]);
        this.matSnackbar.open(res.status, "Success", {
          duration: 3000,
        });
      } else {
        this.matSnackbar.open(res.status.toString(), "Success", {
          duration: 4000,
        });
      }
    })
  }

  onValidation(container: ContainerModel) {
    let status = true;
    if (container.truckID == null) {
      status = false;
      this.matSnackbar.open("Truck is not existed", "Close");
    }

    return status;
  }

  getTruckByName(plateNo: string): Promise<TruckModel> {
    return new Promise(resolve => {
      let truck: any;
      this.truckService.getTruckByPlateNo(plateNo).subscribe(res => {
        if (res.status == StatusCode.success && (res.body.length > 0 && res.body[0] != null)) {
          truck = res.body[0] as TruckModel;
          resolve(truck);
        } else {
          resolve(truck);
        }
      })
    })
  }

  @HostListener('document:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent): void {
    if (event.ctrlKey && (event.key === 'p' || event.key === 'P' || event.key === 'ផ' || event.key === 'ភ')) {
      event.preventDefault();
    } else if (event.key === "Escape") {
      this.router.navigate(["./fleet-bizPartner"]);
    }
  }
}
