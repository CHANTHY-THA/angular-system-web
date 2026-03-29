import { Component, HostListener, OnInit } from '@angular/core';
import { FormControl, FormGroup } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, Router } from '@angular/router';
import { BaseComponent } from 'src/app/cksn/baseComponent';
import { BookingModel } from 'src/app/model/booking.model';
import { ContainerCostModel } from 'src/app/model/container_cost.model';
import { CostServiceModel } from 'src/app/model/cost_service.model';
import { CostServiceItemModel } from 'src/app/model/cost_service_item.model';
import { PreData } from 'src/app/model/pre.data';
import { UserModel } from 'src/app/model/user.model';
import { BookingService } from 'src/app/services/booking/booking.service';
import { CostService } from 'src/app/services/container/container_cost.service';
import { CostServiceItem } from 'src/app/services/cost_service/cost_service.service';
import { Criterial } from 'src/app/services/predata/criterial';
import { PredataService } from 'src/app/services/predata/predata.service';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import { StatusCode } from 'src/app/utilities/StatusCode';
import swal from 'sweetalert2';
import { Clipboard } from '@angular/cdk/clipboard';

@Component({
  selector: 'app-fleet-cost-form',
  templateUrl: './fleet-cost-form.component.html',
  styleUrls: ['./fleet-cost-form.component.scss']
})
export class FleetCostFormComponent extends BaseComponent implements OnInit {
  fleetCostDetailForm: FormGroup
  loading = false;
  costRequest = new ContainerCostModel();
  booking: BookingModel;
  costServiceItemList: CostServiceItemModel[] = [];
  costStatusList: PreData[] = [];
  selectedCostService: CostServiceItemModel;
  amount: number = 0;
  remark: string = '';
  costCtrl = new FormControl();
  costPaidStatus = Criterial.costPaidStatus;

  constructor(
    public router: Router,
    private readonly matSnackbar: MatSnackBar,
    private costServiceItem: CostServiceItem,
    private costService: CostService,
    private activateRoute: ActivatedRoute,
    private readonly predataService: PredataService,
    private datePip: DateFormatPipe,
    private bookingService: BookingService,
    private readonly clipboard: Clipboard,
  ) {
    super(router);
  }

  ngOnInit(): void {
    this.user = this.session.getLoginSession() as UserModel;
    this.permission = this.user.group.groupPermission.filter((res) => res.pageID == Criterial.fleetCostPageID)[0];

    if (this.permission?.isView) {
      this.onLoadData();
      this.onLoadCostServiceList();
      this.onLoadPreData();

    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  onLoadData() {
    let id = this.activateRoute.snapshot.params['id'];
    if (id) {
      this.loading = true;
      this.costService.getContainerCostByID(parseInt(id)).subscribe({
        next: (res) => {
          this.loading = false;
          if (res.status == StatusCode.success && res.body.length > 0) {
            this.costRequest = res.body[0] as ContainerCostModel;
            this.getDataBooking(this.costRequest.container?.bookingID);
          }
        },
        error: (err) => {
          this.loading = false;
          console.error('Error loading cost data:', err);
          this.matSnackbar.open('Failed to load cost data', 'Close');
        }
      });
    }
  }

  getDataBooking(bookingID: number) {
    this.bookingService.getBookingContainerByID(bookingID).subscribe({
      next: (res) => {
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.booking = res.body[0] as BookingModel;
        }
      },
      error: (err) => {
        console.error('Error loading booking data:', err);
        this.matSnackbar.open('Failed to load booking data', 'Close', { duration: 3000 });
      }
    });
  }

  onLoadPreData() {
    this.predataService.getPreDefinedsByCriterial(Criterial.cost_status).subscribe((res) => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.costStatusList = res.body;
      }
    });
  }

  onLoadCostServiceList() {
    this.costServiceItem.getListOfCostServiceItem().subscribe((res) => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.costServiceItemList = res.body;
      }
    });
  }

  displayCostServiceItem = (serviceItem?: CostServiceItemModel): string => {
    return serviceItem ? `${serviceItem.serviceKhmer} ${serviceItem.serviceEnglish}` : '';
  };

  onCostSelected(serviceItem: CostServiceItemModel) {
    this.selectedCostService = serviceItem;
  }

  addCostService() {
    let costService = new CostServiceModel();
    costService.costServiceItemID = this.selectedCostService.ID;
    costService.costServiceItem = this.selectedCostService;
    costService.amount = this.amount;
    costService.remark = this.remark;

    let status = this.onSaveValidation(costService);
    if (status) {
      this.costRequest.costServices.push(costService);
      this.resetInputRow();
    }
  }

  onSaveValidation(row: CostServiceModel) {
    let status = true;
    let isExisted = this.costRequest.costServices.filter(el => el.costServiceItemID == row.costServiceItemID);

    if (isExisted.length > 0) {
      status = false;
      this.matSnackbar.open("Cost Service already Existed!", "close");
    }

    if (row.costServiceItem.ID == undefined) {
      status = false;
      this.matSnackbar.open("Please select service item!", "close");
    }

    return status;
  }

  rowSelected = new CostServiceModel();
  onEditEven(row: CostServiceModel) {
    if (this.permission.isUpdate) {
      if (this.rowSelected == undefined) {
        this.rowSelected = row;
      }

      if (this.rowSelected != row) {
        this.rowSelected.editing = false;
        row.editing = true;
        this.rowSelected = row;
      } else {
        this.rowSelected.editing = true;
      }
    }
  }

  onEnter(row: CostServiceModel) {
    let status = this.onEditValidation(row);
    if (status) {
      if (this.rowSelected == undefined) {
        this.rowSelected = row;
      }

      if (this.rowSelected == row) {
        this.rowSelected.editing = true;
        row.editing = false;
        this.rowSelected = row;
      } else {
        this.rowSelected.editing = false;
      }
    }
  }

  onCellClick(row: CostServiceModel) {
    let status = this.onEditValidation(row);
    if (status) {
      this.costRequest.costServices.filter(el => {
        if (el.costServiceItemID != row.costServiceItemID) {
          el.editing = false;
        }
      })
    }
  }

  onEditValidation(row: CostServiceModel) {
    let status = true;
    let isExisted = this.costRequest.costServices.filter(el => el.costServiceItemID == row.costServiceItemID);

    if (isExisted.length > 1) {
      status = false;
      this.matSnackbar.open("Cost Service already Existed!", "close");
    }

    if (row.costServiceItem.ID == undefined) {
      status = false;
      this.matSnackbar.open("Please select service item!", "close");
    }

    return status;
  }

  deleteCostService(row: CostServiceModel) {
    let indexArray = this.costRequest.costServices.indexOf(row)
    if (this.costRequest.costServices[indexArray].ID == undefined) {
      this.costRequest.costServices.splice(indexArray, 1)
      this.matSnackbar.open("Deleted", "success", {
        duration: 3000,
      });

    } else {
      this.costRequest.costServices[indexArray].isActive = false;
      this.costRequest.costServices = this.costRequest.costServices.filter(res => res.isActive == true);
      this.matSnackbar.open("Deleted", "success", {
        duration: 3000,
      });
    }
  }

  onEditCostSelected(value: CostServiceItemModel, row: CostServiceModel) {
    row.costServiceItem = value;
    row.costServiceItemID = value.ID;
  }

  onClick_save() {
    let fleetCostStatus = this.costStatusList.filter(el => el.value == Criterial.costPaidStatus)[0];
    let title = "Are you sure to " + fleetCostStatus.value + "?";
    // console.log(this.costRequest);

    swal({
      title: title,
      html: "You won't be able to revert this!",
      type: 'warning',
      showCancelButton: true,
      confirmButtonClass: 'btn btn-info',
      cancelButtonClass: 'btn btn-default',
      confirmButtonText: 'Yes',
      buttonsStyling: false
    }).then((result) => {
      if (result.value) {
        this.loading = true;
        let newDate = this.datePip.formatdate(new Date(), 'yyyy-MM-dd hh:mm aa');
        let modifyBy = this.user.lastName.toUpperCase() + " " + this.user.firstName[0].toUpperCase() + this.user.firstName.substring(1).toLowerCase();
        this.costRequest.statusID = fleetCostStatus.ID;
        this.costRequest.status = fleetCostStatus;
        this.costRequest.modifyBy = modifyBy;
        this.costRequest.modifyDate = newDate;

        if (this.costRequest.status?.value.toLowerCase() == Criterial.costPaidStatus.toLowerCase()) {
          this.costRequest.paidByID = this.user.ID;
          this.costRequest.paidDate = newDate;
        }

        this.costService.saveContainerCost(this.costRequest).subscribe({
          next: (res) => {
            this.loading = false;
            if (res.status === StatusCode.success) {
              this.matSnackbar.open('Cost saved successfully', 'Close', { duration: 3000 });
              this.router.navigate(["/fleet-cost"]);

            } else {
              this.matSnackbar.open('Failed to save cost', 'Close');
            }
          },
          error: (err) => {
            console.log(err);
            this.loading = false;
            this.matSnackbar.open('Failed to save cost (Server error)', 'Close');
          },
        });
      }
    });
  }

  resetInputRow() {
    this.selectedCostService = null;
    this.amount = 0;
    this.remark = '';
    this.costCtrl.reset();
  }

  // Get total amount
  get totalAmount(): number {
    return this.costRequest.costServices.reduce((sum, row) => sum + (row.amount || 0), 0);
  }

  @HostListener('document:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent): void {
    // Check if Ctrl + P is pressed
    if (event.ctrlKey && (event.key === 'p' || event.key === 'P' || event.key === 'ផ' || event.key === 'ភ')) {
      event.preventDefault(); // Prevent the default browser behavior for Ctrl + P (printing)

    } else if (event.key === "Escape") {
      this.router.navigate(["./fleet-cost"]);
    }
  }

  // copy text
  copyText(text: string) {
    if (text) {
      this.clipboard.copy(text);
      this.matSnackbar.open("Copied", "Success", { duration: 4000 });
    }
  }
}
