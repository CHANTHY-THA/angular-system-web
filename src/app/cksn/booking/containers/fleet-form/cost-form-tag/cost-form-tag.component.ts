import { Component, Input, OnInit } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { BaseComponent } from 'src/app/cksn/baseComponent';
import { ActivatedRoute, Router } from '@angular/router';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { UserModel } from 'src/app/model/user.model';
import { Criterial } from 'src/app/services/predata/criterial';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';
import { ContainerCostModel } from 'src/app/model/container_cost.model';
import { ContainerModel } from 'src/app/model/container.model';
import { FormControl } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { ConfirmDialogComponent } from './confirm-dialog/confirm-dialog.component';
import { BookingService } from 'src/app/services/booking/booking.service';
import { BookingModel } from 'src/app/model/booking.model';
import { CostServiceModel } from 'src/app/model/cost_service.model';
import { CostServiceItemModel } from 'src/app/model/cost_service_item.model';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import { CostServiceItem } from 'src/app/services/cost_service/cost_service.service';
import { CostService } from 'src/app/services/container/container_cost.service';
import { FleetFormComponent } from '../fleet-form.component';
import { PreData } from 'src/app/model/pre.data';
import { PredataService } from 'src/app/services/predata/predata.service';
import { Observable } from 'rxjs';
import { map, startWith } from 'rxjs/operators';

@Component({
  selector: 'app-cost-form-tag',
  templateUrl: './cost-form-tag.component.html',
  styleUrls: ['./cost-form-tag.component.scss']
})
export class CostFormComponent extends BaseComponent implements OnInit {
  @Input()
  container: ContainerModel;

  costRequest = new ContainerCostModel();
  costServiceItemList: CostServiceItemModel[] = [];
  costStatusList: PreData[] = [];
  booking: BookingModel;
  user: UserModel;
  isSaving = false;

  // costDetailForm: FormGroup;
  // department: DepartmentModel;
  isLoading = false;
  costCtrl = new FormControl();
  selectedCostService: CostServiceItemModel;
  amount: number = 0;
  remark: string = '';

  editCostCtrl = new FormControl();
  filteredEditCostItems!: Observable<CostServiceItemModel[]>;
  filteredCostServiceItems!: Observable<CostServiceItemModel[]>;

  constructor(
    public router: Router,
    private readonly matSnackbar: MatSnackBar,
    private dialog: MatDialog,
    private bookingService: BookingService,
    private activateRoute: ActivatedRoute,
    private readonly datePip: DateFormatPipe,
    private costServiceItem: CostServiceItem,
    private costService: CostService,
    private fleetFormComponent: FleetFormComponent,
    private readonly predataService: PredataService,
  ) {
    super(router);
  }

  // public getCostData(): ContainerCostModel {
  //   // Combine the base data (which has ID and containerID) with the latest form values
  //   const dataToReturn: ContainerCostModel = {
  //     ...this.costRequest,
  //     ...this.costDetailForm.value
  //   };
  //   return dataToReturn;
  // }

  ngOnInit(): void {
    this.user = this.session.getLoginSession() as UserModel;
    this.permission = this.user.group.groupPermission.filter(res => res.pageID == Criterial.containerPageID)[0];
    this.costRequest.containerID = this.container.ID;
    this.costRequest.userID = this.user.ID;

    if (this.permission && this.permission.isView == true) {
      this.onLoadData();
      this.onLoadDataBooking();
      this.onLoadCostServiceList();
      this.onLoadPreData();
    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  onLoadData() {
    if (!this.container.ID) {
      console.warn('No container ID provided to load cost data.');
      return;
    }

    this.isLoading = true;
    this.costService.getCostByContainerID(this.container.ID).subscribe({
      next: (res) => {
        this.isLoading = false;
        if (res.status === StatusCode.success && res.body.length > 0 && res.body[0] != null) {
          this.costRequest = res.body[0] as ContainerCostModel;
        }
      },
      error: (err) => {
        this.isLoading = false;
        console.error('Error loading cost data:', err);
        this.matSnackbar.open('Failed to load cost data', 'Close');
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

  // onLoadDataBooking() {
  //   const id = this.activateRoute.snapshot.paramMap.get("id");
  //   if (id) {
  //     this.isLoading = true;
  //     this.bookingService.getBookingContainerByID(parseInt(id)).subscribe({
  //       next: (res) => {
  //         this.isLoading = false;
  //         if (res.status == StatusCode.success && res.body && res.body.length > 0) {
  //           console.log("Cost display container:", res)
  //           this.booking = res.body[0] as BookingModel;
  //           if (this.booking.container && this.booking.container.length > 0) {
  //             this.container.ID = this.booking.container[0].ID;
  //             // this.onLoadCost();
  //           }
  //         }
  //       },
  //       error: (err) => {
  //         this.isLoading = false;
  //         console.error('Error loading booking data:', err);
  //         this.matSnackbar.open('Failed to load booking data', 'Close', { duration: 3000 });
  //       }
  //     });
  //   }
  // }

  onLoadDataBooking() {
    const id = this.activateRoute.snapshot.paramMap.get("id");
    if (id) {
      this.isLoading = true;
      this.bookingService.getBookingContainerByID(parseInt(id)).subscribe({
        next: (res) => {
          this.isLoading = false;
          if (res.status == StatusCode.success && res.body && res.body.length > 0) {
            // 1. Map the booking data
            this.booking = res.body[0] as BookingModel;

          }
        },
        error: (err) => {
          this.isLoading = false;
          console.error('Error loading booking data:', err);
          this.matSnackbar.open('Failed to load booking data', 'Close', { duration: 3000 });
        }
      });
    }
  }

  onClickSave(): void {
    let newDate = this.datePip.formatdate(new Date(), 'yyyy-MM-dd hh:mm aa');
    let containerCost = new ContainerCostModel();
    containerCost.ID = this.costRequest.ID;
    containerCost.containerID = this.costRequest.containerID;
    containerCost.statusID = this.costRequest.statusID;
    containerCost.userID = this.costRequest.userID;
    containerCost.costServices = this.costRequest.costServices;
    containerCost.totalAmount = this.totalAmount;
    containerCost.CKSNFile = this.booking.CKSNFile;
    containerCost.createdDate = newDate;
    containerCost.modifyDate = newDate;
    containerCost.modifyBy = this.user.lastName.toUpperCase() + " " + this.user.firstName[0].toUpperCase() + this.user.firstName.substring(1).toLowerCase();

    if (!containerCost.statusID) {
      let costStatus = this.costStatusList.filter(status => status.value.toLowerCase().includes(Criterial.costPendingStatus.toLowerCase()))[0];
      containerCost.statusID = costStatus.ID;
      containerCost.status = costStatus;
    }

    console.log(containerCost);

    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: '450px',
      data: {
        title: 'Are you sure to save?',
        message: "You won't be able to revert this action!",
        showCheckbox: true,
        saveAll: false,
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result?.confirmed) {
        if (result.saveAll) {
          this.fleetFormComponent.onSaveContainerCostMultiple(containerCost);

        } else {
          this.saveSingleCost(containerCost);
        }
      }
    });
  }

  saveSingleCost(containerCost: ContainerCostModel): void {
    this.isSaving = true;
    this.costService.saveContainerCost(containerCost).subscribe({
      next: (res) => {
        this.isSaving = false;
        if (res.status === StatusCode.success) {
          this.matSnackbar.open('Cost saved successfully', 'Close', { duration: 3000 });
          this.onLoadData();
        } else {
          this.matSnackbar.open('Failed to save cost', 'Close');
        }
      },
      error: (err) => {
        this.isSaving = false;
        this.matSnackbar.open('Failed to save cost (Server error)', 'Close');
      },
    });
  }

  onLoadCostServiceList() {
    this.costServiceItem.getListOfCostServiceItem().subscribe((res) => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.costServiceItemList = res.body;

        this.filteredCostServiceItems = this.costCtrl.valueChanges.pipe(
          startWith(''),
          map(value => this._filterCostService(value || ''))
        );
      }
    });
  }

  private _filterCostService(value: string | CostServiceItemModel): CostServiceItemModel[] {
    const filterValue =
      typeof value === 'string'
        ? value.toLowerCase()
        : `${value?.serviceEnglish}-${value?.serviceKhmer}`.toLowerCase();

    return this.costServiceItemList.filter(item =>
      item.serviceEnglish?.toLowerCase().includes(filterValue) ||
      item.serviceKhmer?.toLowerCase().includes(filterValue)
    );
  }

  displayCostServiceItem = (serviceItem?: CostServiceItemModel): string => {
    return serviceItem ? `${serviceItem.serviceEnglish} - ${serviceItem.serviceKhmer} ` : '';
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

  // save,enter validation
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

    if (row.amount == null || row.amount <= 0) {
      status = false;
      this.matSnackbar.open("Amount must be greater than 0!", "Close");
    }

    return status;
  }

  rowSelected = new CostServiceModel();
  onEditEven(row: CostServiceModel) {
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

    this.editCostCtrl.setValue(row.costServiceItem);

    this.filteredEditCostItems = this.editCostCtrl.valueChanges.pipe(
      startWith(row.costServiceItem || ''),
      map(value => this._filterEditCost(value))
    );

  }

  private _filterEditCost(value: string | CostServiceItemModel): CostServiceItemModel[] {
    const filterValue =
      typeof value === 'string'
        ? value.toLowerCase()
        : `${value?.serviceKhmer} ${value?.serviceEnglish}`.toLowerCase();

    return this.costServiceItemList.filter(item =>
      item.serviceKhmer?.toLowerCase().includes(filterValue) ||
      item.serviceEnglish?.toLowerCase().includes(filterValue)
    );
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

  // Reset the input row
  resetInputRow() {
    this.selectedCostService = null;
    this.amount = 0;
    this.remark = '';
    this.costCtrl.setValue('');
  }

  // Get total amount
  get totalAmount(): number {
    return this.costRequest.costServices.reduce((sum, row) => sum + (row.amount || 0), 0);
  }

}