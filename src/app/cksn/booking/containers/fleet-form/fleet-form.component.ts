import { Component, HostListener, OnInit, QueryList, ViewChild, ViewChildren } from "@angular/core";
import { MatSnackBar } from "@angular/material/snack-bar";
import { ActivatedRoute, Router } from "@angular/router";
import { ContainerModel } from "src/app/model/container.model";
import { StatusCode } from "src/app/utilities/StatusCode";
import { ContainerCostModel } from "src/app/model/container_cost.model";
import { ContainerDieselModel } from "src/app/model/container_diesel.model";
import { BaseComponent } from "src/app/cksn/baseComponent";
import { BookingModel } from "src/app/model/booking.model";
import { DepartmentModel } from "src/app/model/department.model";
import { UserModel } from "src/app/model/user.model";
import { BookingService } from "src/app/services/booking/booking.service";
import { Criterial } from "src/app/services/predata/criterial";
import { ComponentUtilities } from "src/app/utilities/componentUtilities";
import { DieselFormComponent } from "./diesel-form-tag/diesel-form-tag.component";
import { FleetManagementService } from "../../../../services/fleet_management/fleet.management.service";
import { TruckModel } from "src/app/model/truck.model";
import { TruckService } from "src/app/services/truck/truck.service";
import { ContainerService } from "src/app/services/container/container.service";
import { forkJoin, Observable } from "rxjs";
import { startWith, map } from "rxjs/operators";
import { FormControl } from "@angular/forms";
import swal from 'sweetalert2';
import { CostFormComponent } from "./cost-form-tag/cost-form-tag.component";
import { BusinessPartnerModel } from "src/app/model/businesspartner.model";
import { BusinessPartnerService } from "src/app/services/business/business-partner.service";
import { CostService } from "src/app/services/container/container_cost.service";
import { CostServiceModel } from "src/app/model/cost_service.model";

@Component({
  selector: "app-fleet-form",
  templateUrl: "./fleet-form.component.html",
  styleUrls: ["./fleet-form.component.scss"],
})
export class FleetFormComponent extends BaseComponent implements OnInit {
  @ViewChild('viewDiesel', { static: false }) viewDiesel: DieselFormComponent;
  @ViewChild('viewCost', { static: false }) viewCost: CostFormComponent;

  booking = new BookingModel();
  isSaving = false;
  user: UserModel;

  // Truck autocomplete properties
  truckList: TruckModel[] = [];
  filteredTruck: Observable<TruckModel[]>;
  truckFrmControl: FormControl;

  // Business Partner autocomplete properties
  businessPartnerList: BusinessPartnerModel[] = [];
  bizPartner: BusinessPartnerModel;
  bizPartnerFrmControl: FormControl;
  filteredbusinessPartner: Observable<BusinessPartnerModel[]>;

  // cost status
  costPendingStatus = Criterial.costPendingStatus;
  costPaidStatus = Criterial.costPaidStatus;

  // container status
  pendingStatusID = Criterial.containerStatus_Pending;
  doneStatusID = Criterial.containerStatus_DONE;
  receivedStatusID = Criterial.containerStatus_Received;
  rejectStatusID = Criterial.containerStatus_Reject;
  checkingStatusID = Criterial.containerStatus_Checking;
  confirmedStatusID: number = Criterial.containerStatus_Confirmed;
  canceledStatusID = Criterial.containerStatus_Canceled;

  constructor(
    public router: Router,
    private matSnackbar: MatSnackBar,
    private activateRoute: ActivatedRoute,
    private bookingService: BookingService,
    private truckService: TruckService,
    private containerService: ContainerService,
    private businessPartnerService: BusinessPartnerService,
    private costService: CostService
  ) {
    super(router);
  }

  ngOnInit(): void {
    this.user = this.session.getLoginSession() as UserModel;
    this.permission = this.user.group.groupPermission.filter((res) => res.pageID == Criterial.containerPageID)[0];

    // Initialize truck form control
    this.truckFrmControl = new FormControl();
    this.bizPartnerFrmControl = new FormControl();

    if (this.permission && this.permission.isView == true) {
      this.onLoadData();
      this.loadTruckData();
      this.loadBusinessPartners();
    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  loadBusinessPartners() {
    this.businessPartnerService.getAllBusinessPartners().subscribe((res) => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.businessPartnerList = res.body;
        try {
          this.filteredbusinessPartner = this.bizPartnerFrmControl.valueChanges.pipe(
            startWith(''),
            map(value => typeof value === 'string' ? value : value ? value.name : ''),
            map(name => name ? this.onfilteredBusinessPartner(name) : this.businessPartnerList.slice())
          );
        } catch (error) {
          console.log("Invalid filter business partner", error);
        }
      }
    });
  }

  onfilteredBusinessPartner(val: string): BusinessPartnerModel[] {
    if (!val) return this.businessPartnerList;
    return this.businessPartnerList.filter((biz) =>
      biz.name.toLowerCase().includes(val.toLowerCase())
    );
  }

  displayFnBusinessPartner = (biz: BusinessPartnerModel): string => {
    if (!biz) return '';
    return biz.company != null
      ? `${biz.name} (Company ${biz.company})`
      : biz.name;
  };

  onSelectionBusinessPartnerChanged(event, row: ContainerModel) {
    if (event.option.value) {
      let bizPartner = event.option.value;
      row.bizpartner = bizPartner;
      row.bizPartnerID = bizPartner.ID;
    }
  }

  onLoadData() {
    const id = this.activateRoute.snapshot.paramMap.get("id");
    if (id) {
      this.isSaving = true;
      this.bookingService.getBookingContainerByID(parseInt(id)).subscribe((res) => {
        this.isSaving = false;
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.booking = res.body[0] as BookingModel;

          // IMPORTANT: Create a deep copy to avoid reference issues
          this.booking.container = this.booking.container
            .filter(el => el.isActive == 1)
            .map(container => {
              // Create a new object to break any references
              return {
                ...container,
                // Ensure unique properties are preserved
                ID: container.ID,
                containerNo: container.containerNo,
                // Clone nested objects if needed
                cost: container.cost ? { ...container.cost } : null,
                truck: container.truck ? { ...container.truck } : null,
                bizpartner: container.bizpartner ? { ...container.bizpartner } : null,
              };
            });

          console.log("Loaded containers with IDs:", this.booking.container.map(c => ({
            ID: c.ID,
            containerNo: c.containerNo
          })));
        } else {
          console.log(res.body);
          this.matSnackbar.open(res.body[0], "Close");
        }
      });
    }
  }

  rowSelected = new ContainerModel();
  onEditEven(row: any) {
    // this.isEditMode = true;
    // this.editingRowId = row.ID;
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

    // check for already existing plate no (truck)
    if (row.truck) {
      this.truckFrmControl.setValue(row.truck);
    } else {
      this.truckFrmControl.setValue('');
    }
    // check for already existing biz partner
    if (row.bizpartner) {
      this.bizPartnerFrmControl.setValue(row.bizpartner);
    } else {
      this.bizPartnerFrmControl.setValue('');
    }
  }

  onEnter(row: any) {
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

  onCellClick(row: ContainerModel) {
    this.booking.container.filter(el => {
      if (el != row) {
        el.editing = false;
      }
    })
  }

  // save all cost in fleet form component
  onClickSaveAll_Cost() {
    swal({
      title: "Are you sure to save all cost?",
      html: "You won't be able to revert this!",
      type: 'warning',
      showCancelButton: true,
      confirmButtonClass: 'btn btn-info',
      cancelButtonClass: 'btn btn-default',
      confirmButtonText: 'Yes',
      buttonsStyling: false
    }).then((result) => {
      if (result.value) {
        // if (!this.costForms) {
        //   console.error("Cost forms could not be found.");
        //   this.matSnackbar.open("An error occurred: Cost forms not available.", "Close", { duration: 3000 });
        //   return;
        // }

        // get data from cost tag
        // const allCosts: ContainerCostModel[] = this.costForms.map(
        //   componentInstance => componentInstance.getCostData()
        // );

        // const costsToSave = allCosts.filter(cost => {
        //   const hasData = Object.keys(cost).some(key => {
        //     return !['ID', 'containerID', 'isActive', 'createdDate'].includes(key) && cost[key];
        //   });
        //   return hasData;
        // });

        // check is no cost data
        // if (allCosts.length === 0) {
        //   this.matSnackbar.open("No new cost data was entered to save.", "Close", { duration: 3000 });
        //   return;
        // }

        // this.isSaving = true;
        // const promiseSaveCost = allCosts.map(cost => {
        //   return new Promise((resolve) => {
        //     this.costService.saveContainerCost(cost).subscribe({
        //       next: (res) => {
        //         if (res.status == StatusCode.success) {
        //           return resolve(res);
        //         }
        //       }
        //     });
        //   });
        // });

        // Promise.all(promiseSaveCost).then(() => {
        //   this.matSnackbar.open("All costs saved successfully!", "Success", { duration: 3000 });
        //   this.isSaving = false;
        //   this.onLoadData();
        // });

        // this.isSaving = true;
        // this.fleetManagementService.createdContainerCostAll(costsToSave).subscribe({
        //   next: (res) => {
        //     this.isSaving = false;
        //     if (res.status === StatusCode.success) {
        //       this.matSnackbar.open("All costs saved successfully!", "Success", { duration: 3000 });
        //       console.log("Response from server:", res);
        //       this.onLoadData();
        //     } else {
        //       this.matSnackbar.open(res.body[0] || "Failed to save costs.", "Error", { duration: 3000 });
        //     }
        //   },
        //   error: (err) => {
        //     this.isSaving = false;
        //     console.error("Error saving all costs:", err);
        //     this.matSnackbar.open("A server error occurred while saving costs.", "Error", { duration: 3000 });
        //   }
        // });
      }
    });
  }

  // save all cost from cost form tag component
  // onSaveContainerCostMultiple(costData: ContainerCostModel) {
  //   console.log(costData);
  //   console.log(this.booking.container);

  //   this.booking.container.forEach(con => {
  //     console.log(con.ID);
  //   })

  //   // let containerList = this.booking.container.map(container => {
  //   //   const existingCost = container.cost as ContainerCostModel;

  //   //   // If cost ID exists → update, else create new
  //   //   const newCost: ContainerCostModel = {
  //   //     ...existingCost,                 // keep all existing cost fields (including ID)
  //   //     ...costData,                     // overwrite with costData values
  //   //     containerID: existingCost?.containerID ?? container.ID // assign containerID only if missing
  //   //   };

  //   //   // Remove cost ID if we want to create a new cost
  //   //   if (!existingCost?.ID) {
  //   //     delete newCost.ID;  // blank ID → backend will treat as new cost
  //   //   }

  //   //   // keep existing cost ID if it already exists
  //   //   return {
  //   //     ...container,
  //   //     cost: {
  //   //       ...newCost,
  //   //       ID: existingCost?.ID ?? newCost.ID
  //   //     }
  //   //   };
  //   // });

  //   // let containerList = this.bookingData.container.map(container => {
  //   //   const existingCost = container.cost as ContainerCostModel;

  //   //   // If this container is the one we want to update
  //   //   if (container.ID === costData.containerID) {

  //   //     return {
  //   //       ...container,
  //   //       cost: {
  //   //         ...container.cost,   // keep existing cost
  //   //         ...costData          // update only with costData
  //   //       }
  //   //     };
  //   //   }

  //   //   // If NOT match → only update cost.containerID to container.ID
  //   //   return {
  //   //     ...container,
  //   //     cost: {
  //   //       ...existingCost,
  //   //       ...costData,
  //   //       containerID: container.ID      // force update to current container ID
  //   //     }
  //   //   };
  //   // });


  //   // console.log("Save Multiple Cost: ", containerList)

  //   // const promiseSaveCost = containerList.map(container => {
  //   //   return new Promise((resolve) => {
  //   //     // container.cost.containerID = container.ID;
  //   //     console.log(container);

  //   //     // this.costService.saveContainerCost(container.cost).subscribe({
  //   //     //   next: (res) => {
  //   //     //     if (res.status == StatusCode.success) {
  //   //     //       return resolve(res);
  //   //     //     }
  //   //     //   }
  //   //     // });

  //   //   });
  //   // });

  //   // Promise.all(promiseSaveCost).then(() => {
  //   //   this.matSnackbar.open("All costs saved successfully!", "Success", { duration: 3000 });
  //   //   this.onLoadData();
  //   // });

  // }


  // function working
  // onSaveContainerCostMultiple(costData: ContainerCostModel) {
  //   if (!this.booking?.container) return;

  //   this.isSaving = true;

  //   const saveRequests = this.booking.container.map(container => {
  //     const existingCost = container.cost as ContainerCostModel;

  //     // Map services and clean up IDs to match the TARGET container
  //     const clonedServices = costData.costServices?.map(service => {
  //       const cloned = new CostServiceModel();
  //       cloned.costServiceItemID = service.costServiceItemID;
  //       cloned.amount = service.amount;
  //       cloned.remark = service.remark;
  //       cloned.costServiceItem = service.costServiceItem;
  //       cloned.isActive = true;

  //       // ✅ IMPORTANT: If the target container already has this cost record,
  //       // we attach the target's ID. Otherwise, we leave it empty so the DB creates a new row.
  //       // If you are "copying" costs, it is usually safer to NOT send service.ID 
  //       // unless you are sure they exist on the target container.
  //       return cloned;
  //     });

  //     const costToSave: ContainerCostModel = {
  //       ...costData,
  //       ID: existingCost?.ID, // Use the target container's existing Cost ID
  //       containerID: container.ID,
  //       costServices: clonedServices
  //     };

  //     // ✅ RETURN the observable so forkJoin can track it
  //     return this.costService.saveContainerCost(costToSave);
  //   });

  //   // Now forkJoin will receive an array of Observables instead of [null, null]
  //   forkJoin(saveRequests).subscribe({
  //     next: (responses) => {
  //       this.isSaving = false;
  //       const allSuccess = responses.every(res => res.status === StatusCode.success);

  //       if (allSuccess) {
  //         this.matSnackbar.open(`Successfully saved ${responses.length} containers`, "Success", { duration: 3000 });
  //         this.onLoadData();
  //         // this.onLoadDataBooking(); // Refresh to get new IDs
  //       } else {
  //         this.matSnackbar.open("Some containers failed to save", "Warning");
  //       }
  //     },
  //     error: err => {
  //       this.isSaving = false;
  //       this.matSnackbar.open("Failed to save container costs", "Error");
  //       console.error(err);
  //     }
  //   });
  // }

  onSaveContainerCostMultiple(costData: ContainerCostModel) {
    if (!this.booking?.container) return;
    this.isSaving = true;

    const saveRequests = this.booking.container.map(container => {
      const existingCost = container.cost as ContainerCostModel;
      const existingServices = existingCost?.costServices || [];

      // 1. Create a shallow copy of existing services to preserve original IDs
      const finalServices = [...existingServices];

      // 2. Iterate through services from the UI form
      costData.costServices?.forEach(formService => {
        // Find if this specific service type already exists on this container
        const alreadyExists = finalServices.find(
          ex => ex.costServiceItemID === formService.costServiceItemID
        );

        if (!alreadyExists) {
          // 3. ADD NEW: If it doesn't exist, create a new record
          const newService = new CostServiceModel();
          newService.costServiceItemID = formService.costServiceItemID;
          newService.amount = formService.amount;
          newService.remark = formService.remark;
          newService.costServiceItem = formService.costServiceItem;
          newService.isActive = true;
          // costID is handled by backend
          finalServices.push(newService);
        } else {
          // 4. UPDATE EXISTING: Keep the original record (and its ID), 
          // just update the values from the form.
          alreadyExists.amount = formService.amount;
          alreadyExists.remark = formService.remark;
          alreadyExists.isActive = true;
          // Note: alreadyExists.ID and alreadyExists.costID remain unchanged.
        }
      });

      // 5. Calculate total for this specific container
      const containerTotal = finalServices
        .filter(s => s.isActive)
        .reduce((sum, s) => sum + (Number(s.amount) || 0), 0);

      const costToSave: ContainerCostModel = {
        ...costData,
        ID: existingCost?.ID, // Parent ID link
        containerID: container.ID,
        costServices: finalServices,
        totalAmount: containerTotal // Ensure total matches the calculated lines
      };

      return this.costService.saveContainerCost(costToSave);
    });

    forkJoin(saveRequests).subscribe({
      next: (responses) => {
        this.isSaving = false;
        if (responses.every(res => res.status === StatusCode.success)) {
          this.matSnackbar.open("Save with multi cost successful.", "Success", { duration: 3000 });
          this.onLoadData();
        }
      },
      error: (err) => {
        this.isSaving = false;
        this.matSnackbar.open("Error saving multiple containers.", "Error");
      }
    });
  }

  // getInputRowTotal(): number {
  //   const litter = this.containerDieselData.litter || 0;
  //   const extraLitter = this.containerDieselData.extraLitter || 0;
  //   return litter + extraLitter;
  // }

  getRowTotal(row: any): number {
    const litter = row.litter || 0;
    const extraLitter = row.extraLitter || 0;
    return litter + extraLitter;
  }

  // Truck autocomplete methods
  loadTruckData() {
    this.truckService.getAllTruck().subscribe((res) => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.truckList = res.body;
        try {
          this.filteredTruck = this.truckFrmControl.valueChanges.pipe(
            startWith(""),
            map((value) =>
              typeof value === "string" ? value : value ? value.plateNo : ""
            ),
            map((name) =>
              name ? this.onfilteredTruck(name) : this.truckList.slice()
            )
          );
        } catch (error) {
          console.log("invalid filter truck");
        }
      }
    });
  }

  onfilteredTruck(value: String): TruckModel[] {
    return this.truckList.filter(
      (us) =>
        (us.plateNo + "" + us.model)
          .toLowerCase()
          .includes("" + value.toLowerCase()) == true
    );
  }

  displayFnTruck(truck: TruckModel): string {
    return truck ? truck.plateNo : '';
  }

  onSelectionTruckChanged(event: any, row: ContainerModel) {
    const truck = event.option.value;
    row.truck = truck;
    row.truckID = truck.ID;
  }


  onClickSave_Fleet(): void {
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
        let promiseContainer = this.booking.container.map(container => {
          return new Promise((resolve) => {
            console.log(container);
            this.containerService.saveTheContainer(container).subscribe({
              next: (res) => {
                if (res.status == StatusCode.success) {
                  return resolve(res);
                }
              }
            });
          })
        });

        Promise.all(promiseContainer).then(() => {
          this.isSaving = false;
          this.matSnackbar.open("Fleet saved successfully", "Close", {
            duration: 3000,
          });
          // this.onLoadData();
        });
      }
    });
  }

  @HostListener('document:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent): void {
    // Check if Ctrl + P is pressed
    if (event.ctrlKey && (event.key === 'p' || event.key === 'P' || event.key === 'ផ' || event.key === 'ភ')) {
      event.preventDefault(); // Prevent the default browser behavior for Ctrl + P (printing)

    } else if (event.key === "Escape") {
      this.router.navigate(["./containers"]);
    }
  }
}
