import { SelectionModel } from '@angular/cdk/collections';
import { Component, OnInit, ViewChild } from '@angular/core';
import { PageEvent } from '@angular/material/paginator';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTable, MatTableDataSource } from '@angular/material/table';
import { Router } from '@angular/router';
import { BaseComponent } from 'src/app/cksn/baseComponent';
import { ContainerModel } from 'src/app/model/container.model';
import { CriterialFilter } from 'src/app/model/filter/criterialFilter';
import { FleetBizPartnerModel } from 'src/app/model/fleet_bizPartner';
import { PreData } from 'src/app/model/pre.data';
import { TruckModel } from 'src/app/model/truck.model';
import { UserModel } from 'src/app/model/user.model';
import { ContainerService } from 'src/app/services/container/container.service';
import { FleetBizPartnerService } from 'src/app/services/fleet_bizPartner/fleet-biz-partner.service';
import { Criterial } from 'src/app/services/predata/criterial';
import { PredataService } from 'src/app/services/predata/predata.service';
import { TruckService } from 'src/app/services/truck/truck.service';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';
import { StatusCode } from 'src/app/utilities/StatusCode';
import { MatMenuTrigger } from '@angular/material/menu';
import { BusinessPartnerModel } from 'src/app/model/businesspartner.model';
import { BusinessPartnerService } from 'src/app/services/business/business-partner.service';
import { DateFormatPipe } from 'src/app/utilities/DateFormatPipe';
import { TelegramService } from 'src/app/services/telegram/telegram.service';
import { FleetOrderModel } from 'src/app/model/fleet_order.model';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';
import swal from 'sweetalert2';
import { Subject } from 'rxjs';
import { FormControl, FormGroup } from '@angular/forms';

@Component({
  selector: 'app-fleet-biz-partner',
  templateUrl: './fleet-biz-partner.component.html',
  styleUrls: ['./fleet-biz-partner.component.scss']
})
export class FleetBizPartnerComponent extends BaseComponent implements OnInit {
  displayedColumns: string[] = ["checkbox", "containerNo", 'fileNo', 'consignee', "bizPartner", "plateNo", "driverTel", "driverName", "createdDate", "modifyDate", "status", "action"];
  public dataSourceFleetBizPartner: MatTableDataSource<FleetBizPartnerModel> = new MatTableDataSource();
  @ViewChild('tblFleetBizPartner', { static: false }) tblFleetBizPartner: MatTable<any>;
  @ViewChild(MatMenuTrigger, { static: true }) matMenuTrigger!: MatMenuTrigger;
  pageLength = 0;
  pageSize = 30;
  pageSizeOptions: number[] = [30, 50, 100];
  pageEvent: PageEvent;
  filter = new CriterialFilter();
  criterial = '';
  loading = false;
  isSearching = false;
  user: UserModel;
  selection = new SelectionModel<FleetBizPartnerModel>(true, []);
  selectStatusID: number;
  statusUpdateList: PreData[] = [];
  filterBizPartnerEdit: BusinessPartnerModel[] = [];
  businessPartnerList: BusinessPartnerModel[];
  truckInvalid = "";
  menuTop = '0px';
  menuLeft = '0px';
  assignBizPartner: any;
  isValidForm: boolean = true;
  isFocused: boolean = false;
  search$ = new Subject<string>();

  pendingStatus = Criterial.status_pending;
  confirmedStatus = Criterial.status_confirmed;
  rejectedStatus = Criterial.status_rejected;
  approvedStatus = Criterial.status_approved;

  filterForm = new FormGroup({
    fromDate: new FormControl(),
    toDate: new FormControl(),
    statusID: new FormControl()
  });

  constructor(
    private readonly matSnackbar: MatSnackBar,
    public router: Router,
    private readonly fleetBizPartnerService: FleetBizPartnerService,
    private readonly predataService: PredataService,
    private readonly truckService: TruckService,
    private readonly containerService: ContainerService,
    private readonly businessPartnerService: BusinessPartnerService,
    private readonly datePip: DateFormatPipe,
    private readonly telegramService: TelegramService
  ) {
    super(router)
  }

  ngOnInit(): void {
    this.user = this.session.getLoginSession() as UserModel;
    this.permission = this.user.group.groupPermission.find(res => res.pageID == Criterial.fleetBizPartnerPageID);

    if (this.permission && this.permission.isView) {
      this.initFilter();
      this.onLoadPredata();
      this.initializeGlobalSearch();

    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  initFilter() {
    this.filter = new CriterialFilter();
    const fromDate = new Date();
    fromDate.setDate(fromDate.getDate() - 30);
    this.filter.fromDate = this.datePip.formatdate(fromDate, "yyyy-MM-dd");

    const toDate = new Date();
    this.filter.toDate = this.datePip.formatdate(toDate, "yyyy-MM-dd");

    this.filterForm.get("fromDate").setValue(fromDate);
    this.filterForm.get("toDate").setValue(toDate.toISOString());

    this.filter.pageIndex = 0;
    this.filter.pageSize = this.pageSize;

    this.getFleetBizPartnerList(this.filter);
  }

  paginatorEvent(event) {
    let pageIndex = ((event.pageIndex) * event.pageSize);
    this.filter.pageIndex = pageIndex;
    this.filter.pageSize = event.pageSize;
    this.getFleetBizPartnerList(this.filter);
  }

  getFleetBizPartnerList(filter: CriterialFilter) {
    this.loading = true;
    this.dataSourceFleetBizPartner.data = [];

    this.fleetBizPartnerService.getFleetBizPartnerList(filter).subscribe(res => {
      this.tblFleetBizPartner.renderRows();
      this.loading = false;
      if (res.status == StatusCode.success && res.body.length > 0) {
        const result = res.body[0];
        this.dataSourceFleetBizPartner.data = result.data;
        this.pageLength = result.total;

      } else if (res.status == StatusCode.logic_error) {
        console.log(res.body.toString());
      }
    })
  }

  onLoadPredata() {
    this.predataService.getPreDefinedsByCriterial(Criterial.fleetBizPartnerStatus).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.statusUpdateList = res.body;
        const all = new PreData();
        all.ID = Criterial.allValue;
        all.value = Criterial.all;
        this.statusUpdateList.unshift(all);
        this.filterForm.get('statusID').setValue(Criterial.allValue);
      }
    })

    this.businessPartnerService.getAllBusinessPartners().subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.businessPartnerList = res.body;
        this.filterBizPartnerEdit = res.body;
      }
    })
  }

  onFilterBizPartner(event: KeyboardEvent) {
    const value = (event.target as HTMLInputElement).value;
    this.filterBizPartnerEdit = this.businessPartnerList.filter(biz => biz.name.toLowerCase().includes(value.toLowerCase()));
  }

  displayFnBusinessPartnerFilter(biz: BusinessPartnerModel) { return biz ? biz.name : undefined }

  initializeGlobalSearch() {
    this.search$
      .pipe(
        debounceTime(400),
        distinctUntilChanged()
      )
      .subscribe(value => {
        this.onClick_Search(value);
      });
  }

  applyFilter(event: any) {
    const filterValue = (event.target as HTMLInputElement).value.trim();
    this.dataSourceFleetBizPartner.filter = filterValue.toLowerCase();

    if (filterValue === '') {
      this.initFilter();
      return;
    }

    // global search
    this.search$.next(filterValue);
  }

  refreshData(value: string) {
    this.dataSourceFleetBizPartner.filter = value;
    this.initFilter();
  }

  onClick_Search(criterial: string) {
    this.filter.criterial = criterial?.trim();
    this.dataSourceFleetBizPartner.data = [];
    this.pageLength = 0;
    this.loading = true;
    this.isSearching = true;

    this.fleetBizPartnerService.getFleetBizPartnerBySearch(this.filter).subscribe(res => {
      this.loading = false;
      this.isSearching = false;

      if (res.status == StatusCode.success) {
        const result = res.body[0];
        this.dataSourceFleetBizPartner.data = result.data;
        this.pageLength = result.total;
      }
    });
  }

  onFilter() {
    const { fromDate, toDate, statusID } = this.filterForm.value;
    this.filter.fromDate = this.datePip.transform(fromDate, 'yyyy-MM-dd');
    this.filter.toDate = this.datePip.transform(toDate, 'yyyy-MM-dd');
    this.filter.statusID = statusID;

    this.loading = true;
    this.dataSourceFleetBizPartner.data = [];
    this.pageLength = 0;

    this.fleetBizPartnerService.getFleetBizPartnerByFilter(this.filter).subscribe(res => {
      this.loading = false;

      if (res.status == StatusCode.success) {
        const result = res.body[0];
        this.dataSourceFleetBizPartner.data = result.data;
        this.pageLength = result.total;

      } else {
        this.dataSourceFleetBizPartner.data = [];
      }
    });
  }

  onClick_Revoke(fleetBiz: FleetBizPartnerModel) {
    let container = new ContainerModel;
    container.ID = fleetBiz.containerID;
    container.bizPartnerID = null;
    container.modify_by = this.user.ID;
    container.modify_date = new Date();
    let fleetStatus = this.statusUpdateList.find(el => el.value.toLowerCase().includes(Criterial.status_pending.toLowerCase()));
    fleetBiz.status = fleetStatus;
    fleetBiz.statusID = fleetStatus.ID;
    fleetBiz.isActive = 0;

    swal({
      title: "Are you sure ?",
      text: "You won't be able to revert this!",
      type: 'warning',
      showCancelButton: true,
      confirmButtonClass: 'btn btn-info',
      cancelButtonClass: 'btn btn-default',
      confirmButtonText: 'Yes',
      buttonsStyling: false
    }).then((result) => {
      if (result.value) {
        this.containerService.onAssignBizPartner(container).subscribe(async res => {
          if (res.status == StatusCode.success) {
            await this.deleteMessage(fleetBiz);
            await this.onUpdateFleetBiz(fleetBiz);
            this.initFilter();
            this.matSnackbar.open(res.status, res.status, {
              duration: 4000,
            });
          } else {
            console.log(res.body);
            this.matSnackbar.open(res.status.toString(), "Close");
          }
        })
      }
    });
  }

  deleteMessage(fleetBiz: FleetBizPartnerModel): Promise<void> {
    return new Promise(resolve => {
      let filter = {
        "chatId": fleetBiz.container.bizpartner?.groupChatID,
        "serviceID": fleetBiz.serviceID
      }

      this.telegramService.deleteTelegramMessage(filter).subscribe(res => {
        if (res.status == StatusCode.logic_error) {
          console.log(res.body);
        }
      })
      resolve();
    });
  }

  onClick_remove(fleetBiz: FleetBizPartnerModel) {
    swal({
      title: "Are you sure to delete?",
      text: "You won't be able to revert this!",
      type: 'warning',
      showCancelButton: true,
      confirmButtonClass: 'btn btn-info',
      cancelButtonClass: 'btn btn-default',
      confirmButtonText: 'Yes',
      buttonsStyling: false
    }).then((result) => {
      if (result.value) {
        this.fleetBizPartnerService.removeFleetBizPartnerByID(fleetBiz.ID).subscribe(res => {
          if (res.status == StatusCode.success) {
            let indexArray = this.dataSourceFleetBizPartner.data.indexOf(fleetBiz);
            this.dataSourceFleetBizPartner.data[indexArray].isActive = 0;
            this.dataSourceFleetBizPartner.data = this.dataSourceFleetBizPartner.data.filter(el => el.isActive == 1);
            this.matSnackbar.open(res.status, "Success", {
              duration: 4000,
            });
          } else {
            this.matSnackbar.open(res.status.toString(), "Success", {
              duration: 4000,
            });
          }
        });
      }
    })
  }

  //select checkbox
  isAllSelected() {
    const numSelected = this.selection.selected.length;
    const numRows = this.dataSourceFleetBizPartner.filteredData.filter(row => this.isSelectable(row)).length;
    return numSelected === numRows;
  }

  /** Selects all rows if they are not all selected; otherwise clear selection. */
  masterToggle() {
    this.isAllSelected() ? this.selection.clear() : this.dataSourceFleetBizPartner.filteredData.forEach(row => {
      if (this.isSelectable(row)) { // Check if the row is selectable
        this.selection.select(row);
      }
    });
  }

  // check billing status is disabled
  isSelectable(element: FleetBizPartnerModel): boolean {
    let status = true;
    if (element.status.value.toLowerCase().includes(Criterial.status_approved.toLowerCase())) {
      status = false;
    }

    return status;
  }

  async onApproveMulti() {
    const result = await swal({
      title: "Are you sure to Approve?",
      text: "You won't be able to revert this!",
      type: 'warning',
      showCancelButton: true,
      confirmButtonClass: 'btn btn-info',
      cancelButtonClass: 'btn btn-default',
      confirmButtonText: 'Yes',
      buttonsStyling: false
    })

    if (result.value) {
      this.truckInvalid = "";
      const updatePromises = this.selection.selected.map(async fleetBiz => {
        let plateNo = fleetBiz.plateNo.trim();
        let truck = await this.getTruckByName(plateNo);
        let container = new ContainerModel();
        container.ID = fleetBiz.containerID;
        container.truckID = truck?.ID;
        container.truck = truck;
        container.driverTel = fleetBiz.driverTel;
        container.driverName = fleetBiz.driverName;
        container.modify_date = new Date();
        container.modify_by = this.user.ID;
        let fleetStatus = this.statusUpdateList.find(el => el.value.toLowerCase().includes(Criterial.status_approved.toLowerCase()));
        fleetBiz.status = fleetStatus;
        fleetBiz.statusID = fleetStatus.ID;

        let status = this.onValidation(container);
        if (status) {
          this.containerService.onUpdateContainerBizPartner(container).subscribe(async res => {
            if (res.status == StatusCode.success) {
              await this.onUpdateFleetBiz(fleetBiz);
            } else {
              this.matSnackbar.open(res.body[0].toString(), res.status, { duration: 4000 });
            }
          })

        } else {
          this.truckInvalid = this.truckInvalid += fleetBiz.plateNo + ", ";
        }
      })

      // await Promise.all(updatePromises);
      Promise.all(updatePromises).then(async () => {
        if (this.truckInvalid) {
          this.truckInvalid = this.truckInvalid.slice(0, -2);
          this.matSnackbar.open("Invalid PlateNo: " + this.truckInvalid, "Close");
        }
        this.selection.clear();
        this.initFilter();
      })
    }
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

  onSaveTruck(plateNo: any): Promise<TruckModel> {
    return new Promise(resolve => {
      let truck = new TruckModel();
      truck.plateNo = plateNo;

      this.truckService.saveTruck(truck).subscribe(res => {
        if (res.status == StatusCode.success && (res.body.length > 0 && res.body[0] != null)) {
          let result = res.body[0];
          resolve(result);
        } else {
          resolve(truck);
        }
      })
    });
  }

  async onClickApprove(fleetBiz: FleetBizPartnerModel) {
    // check is row editing
    if (fleetBiz.editing) {
      this.matSnackbar.open("Please Save Edit Row Before Approve!", "Close");
    } else {
      // check is truck exist
      let plateNo = fleetBiz.plateNo?.trim();
      let checkTruck = await this.getTruckByName(plateNo);
      let truck = checkTruck ? checkTruck : await this.onSaveTruck(plateNo);

      let container = new ContainerModel();
      container.ID = fleetBiz.containerID;
      container.truckID = truck?.ID;
      container.truck = truck;
      container.driverTel = fleetBiz.driverTel;
      container.driverName = fleetBiz.driverName;
      container.modify_date = new Date();
      container.modify_by = this.user.ID;
      container.containerStatusID = Criterial.containerStatus_Confirmed;

      let status = this.onValidation(container);
      if (status) {
        this.containerService.onUpdateContainerBizPartner(container).subscribe(async res => {
          if (res.status == StatusCode.success) {
            let fleetStatus = this.statusUpdateList.find(el => el.value.toLowerCase().includes(Criterial.status_approved.toLowerCase()));
            fleetBiz.status = fleetStatus;
            fleetBiz.statusID = fleetStatus.ID;
            await this.onUpdateFleetBiz(fleetBiz);
            this.matSnackbar.open(res.status, res.status, { duration: 4000 });
          } else {
            this.matSnackbar.open(res.body[0].toString(), res.status);
          }
        })
      } else {
        this.matSnackbar.open("PlateNo is not existed: " + fleetBiz.plateNo, "Close");
      }
    }
  }

  onRightClick(event: MouseEvent, row: any): void {
    event.preventDefault();
    if (!this.selection.isSelected(row)) {
      this.selection.clear();
      this.selection.select(row);
    }

    // Position the menu at cursor
    this.menuTop = `${event.clientY}px`;
    this.menuLeft = `${event.clientX}px`;

    // Open the menu
    setTimeout(() => this.matMenuTrigger.openMenu(), 0);
  }

  onHeaderRightClick(event: MouseEvent): void {
    event.preventDefault();
    this.dataSourceFleetBizPartner.data.forEach(row => this.selection.select(row));

    // Position your context menu if needed
    this.menuTop = `${event.clientY}px`;
    this.menuLeft = `${event.clientX}px`;

    setTimeout(() => this.matMenuTrigger.openMenu(), 0);
  }

  onAssignBizPartner(biz: BusinessPartnerModel): void {
    this.assignBizPartner = biz.name;
    let text = "You won't be able to revert this " + this.selection.selected.length + " containers!";
    swal({
      title: "Are you sure to Assign?",
      text: text,
      type: 'warning',
      showCancelButton: true,
      confirmButtonClass: 'btn btn-info',
      cancelButtonClass: 'btn btn-default',
      confirmButtonText: 'Yes',
      buttonsStyling: false
    }).then(async (result) => {
      if (result.value) {
        let newDate = this.datePip.formatdate(new Date(), 'yyyy-MM-dd hh:mm aa');
        // set value to variable
        let groupName = biz.groupName ? biz.groupName : "";
        let groupChatID = biz.groupChatID ? Number.parseInt(biz.groupChatID) : "";
        let containerList = [];
        let isFleetBiz = this.selection.selected.find(fleetBiz => fleetBiz.serviceID != null);
        await this.deleteMessage(isFleetBiz);

        const assignPromises = this.selection.selected.map(fleetBiz => {
          let con = fleetBiz.container;
          let status = this.onValidationAssignPartner(con);
          if (status) {
            con.modify_date = newDate;
            con.modify_by = this.user.ID;
            con.bizPartnerID = biz.ID;
            con.bizpartner = biz;

            // format container
            let container = {
              "ID": con.ID,
              "fleetBiz": fleetBiz,
              "CKSNFile": con.booking.CKSNFile,
              "shippingMode": con.booking.mode?.value,
              "consignee": con.booking.consignee?.name,
              "containerNo": con.containerNo,
              "containerSize": con.containerSize,
              "pickUpDate": this.datePip.formatdate(con.pickUpDate, 'dd-MM-yyyy'),
              "ladenDepo": con.ladenDepo,
              "destination": con.multiDelivery[0]?.address,
              "emptyDepo": con.emptyDepo,
              "plateNo": "",
              "driverTel": ""
            }

            containerList.push(container);

            return new Promise<void>((resolve) => {
              try {
                this.containerService.onAssignBizPartner(con).subscribe(res => {
                  if (res.status == StatusCode.success) {
                    this.matSnackbar.open(res.status, res.status, { duration: 3000 });
                  } else {
                    this.matSnackbar.open(res.body[0].toString(), "Close");
                  }
                  resolve();
                }, () => {
                  this.matSnackbar.open("Update failed", "Close");
                  resolve();
                });

              } catch (err) {
                this.matSnackbar.open(`Update failed ${err}`, "Close");
                resolve();
              }
            });
          }
        });

        // check isValid Form
        if (this.isValidForm) {
          Promise.all(assignPromises).then(async () => {
            let message = {
              "group_name": groupName,
              "chatId": groupChatID,
              "containers": containerList
            }

            await this.onSendMessage(message);
            this.selection.clear();
            this.assignBizPartner = null;
            this.initFilter();
            this.matMenuTrigger.closeMenu();
          });
        }
      }
    })
  }

  onSendMessage(message: any): Promise<void> {
    return new Promise(async resolve => {
      // remove duplicate value
      const planList = await this.getRemoveDuplicate(message.containers);
      // get container info & send plan
      planList.forEach(async con => {
        let containerList = message.containers.filter(item =>
          item.CKSNFile == con.CKSNFile &&
          item.pickUpDate == con.pickUpDate &&
          item.emptyDepo == con.emptyDepo &&
          item.ladenDepo == con.ladenDepo
        );

        let serviceID = ComponentUtilities.UUID();
        let text = await this.getPlanFormat(containerList);

        let order = {
          "chatId": message.chatId,
          "text": text,
          "parseMode": "HTML",
          "disableWebPagePreview": true,
          "serviceID": serviceID
        }

        try {
          this.telegramService.sendFleetOrder(order).subscribe(res => {
            if (res.status == StatusCode.success) {
              this.matSnackbar.open("Fleet Order has sent to telegram group.", res.status, {
                duration: 4000
              });

              this.onSaveFleetOrder(res.body[0].result, serviceID);
              const updatePromises = containerList.map(async container => {
                container.fleetBiz.serviceID = serviceID;
                let fleetStatus = this.statusUpdateList.find(el => el.value.toLowerCase().includes(Criterial.status_pending.toLowerCase()));
                container.fleetBiz.status = fleetStatus;
                container.fleetBiz.statusID = fleetStatus.ID;
                await this.onUpdateFleetBiz(container.fleetBiz);
              })

              Promise.all(updatePromises).then(() => {
                resolve();
              });

            } else {
              console.log(res.body);
              this.matSnackbar.open("Fleet Order has send failed!", "Close");
              resolve();
            }
          })

        } catch (err) {
          this.matSnackbar.open(`Send plan failed! ${err}`, "Close");
          resolve();
        }
      });
    })
  }

  getRemoveDuplicate(containers: any): Promise<any[]> {
    return new Promise<any[]>((resolve) => {
      // remove duplicate value
      const planList = [
        ...new Map(
          containers.map(con => [
            con.CKSNFile +
            "|" + con.pickUpDate +
            "|" + con.emptyDepo +
            "|" + con.ladenDepo,
            con
          ])
        ).values()
      ];

      resolve(planList);
    })
  }

  getPlanFormat(containers: any): Promise<any> {
    return new Promise(async resolve => {
      const containerList = containers.map((con, index) => `${index + 1}. ${con.containerNo}, ${con.containerSize}`).join('\n');
      const container = containers[0];

      let textFormat = `<b>Pickup Date:</b> ${container.pickUpDate}
<b>Shipping Mode:</b> ${container.shippingMode}
<b>File Number:</b> ${container.CKSNFile}
<b>Consignee:</b> ${container.consignee}

<b>Containers:</b>
${containerList}

ទំលាក់ទំនិញ: ${container.destination}
លើកសាច់:  ${container.ladenDepo}
ទំលាក់សំបក:  ${container.emptyDepo}`;

      resolve(textFormat);
    });
  }

  onSaveFleetOrder(order: any, orderId: string) {
    let fleetOrder = new FleetOrderModel();
    fleetOrder.chat_id = order.chat.id;
    fleetOrder.message_id = order.message_id;
    fleetOrder.order_id = orderId;
    fleetOrder.user_id = order.from.id;
    fleetOrder.username = order.from.username;
    fleetOrder.status = Criterial.status_pending;

    this.telegramService.onSaveFleetOrder(fleetOrder).subscribe(res => {
      if (res.status == StatusCode.logic_error) {
        this.matSnackbar.open(res.status.toString(), "Close");
      }
    });
  }

  onUpdateFleetBiz(fleetBiz: FleetBizPartnerModel): Promise<void> {
    return new Promise(async resolve => {
      fleetBiz.modifyDate = new Date();
      fleetBiz.modify_by = this.user.firstName + " " + this.user.lastName;
      // console.log(fleetBiz);

      this.fleetBizPartnerService.onSaveFleetBizPartner(fleetBiz).subscribe(res => {
        if (res.status == StatusCode.logic_error) {
          this.matSnackbar.open(res.status.toString(), "Close");
        }
        resolve();
      })
    });
  }

  onValidationAssignPartner(container: ContainerModel) {
    let status = true;
    if (!container.booking.consignee) {
      status = false;
      this.matSnackbar.open("Consignee can't be empty!", "Close");
    }

    if (!container.booking.mode) {
      status = false;
      this.matSnackbar.open("Shipping mode can't be empty!", "Close");
    }

    if (!container.multiDelivery?.[0]?.address) {
      status = false;
      this.matSnackbar.open("Destination can't be empty!", "Close");
    }

    if (!container.ladenDepo) {
      status = false;
      this.matSnackbar.open("Pickup_location can't be empty!", "Close");
    }

    if (!container.emptyDepo) {
      status = false;
      this.matSnackbar.open("Drop_off_empty can't be empty!", "Close");
    }

    if (!container.pickUpDate) {
      status = false;
      this.matSnackbar.open("Pickup date can't be empty!", "Close");
    }

    this.isValidForm = status;
    return status;
  }

  onRevokeMulti() {
    let text = "You won't be able to revert this " + this.selection.selected.length + " containers!";
    swal({
      title: "Are you sure ?",
      text: text,
      type: 'warning',
      showCancelButton: true,
      confirmButtonClass: 'btn btn-info',
      cancelButtonClass: 'btn btn-default',
      confirmButtonText: 'Yes',
      buttonsStyling: false
    }).then(async (result) => {
      if (result.value) {
        let fleetBiz = this.selection.selected[0];
        const updatePromises = this.selection.selected.map(async fleetBiz => {
          let container = new ContainerModel;
          container.ID = fleetBiz.containerID;
          container.bizPartnerID = null;
          container.modify_by = this.user.ID;
          container.modify_date = new Date();
          let fleetStatus = this.statusUpdateList.find(el => el.value.toLowerCase().includes(Criterial.status_pending.toLowerCase()));
          fleetBiz.status = fleetStatus;
          fleetBiz.statusID = fleetStatus.ID;
          fleetBiz.isActive = 0;

          return new Promise<void>((resolve) => {
            this.containerService.onAssignBizPartner(container).subscribe(async res => {
              if (res.status == StatusCode.success) {
                await this.onUpdateFleetBiz(fleetBiz);
              } else if (res.status == StatusCode.logic_error) {
                this.matSnackbar.open(res.status.toString(), "Close");
              }
              resolve();
            })
          })
        })

        // Wait for all promises to resolve
        Promise.all(updatePromises).then(async () => {
          await this.deleteMessage(fleetBiz);
          this.matSnackbar.open("Success", "Success", {
            duration: 4000,
          });
          this.selection.clear();
          this.initFilter();
          this.matMenuTrigger.closeMenu();
        });
      }
    })
  }

  rowSelected: FleetBizPartnerModel;
  startEdit(row: FleetBizPartnerModel) {
    if (this.rowSelected == undefined) {
      this.rowSelected = row;
    }

    if (this.rowSelected == row) {
      this.rowSelected.editing = true;
    } else {
      this.rowSelected.editing = false;
      row.editing = true;
      this.rowSelected = row;
    }
  }

  onCellClick(row: FleetBizPartnerModel) {
    if (this.rowSelected != undefined) {
      if (this.rowSelected.editing == true && row != this.rowSelected) {
        this.rowSelected.editing = false;
        this.saveRow(this.rowSelected);
      }
    }
  }

  // save row
  saveRow(row: FleetBizPartnerModel) {
    row.modifyDate = new Date();
    row.modify_by = this.user.firstName + " " + this.user.lastName;
    this.fleetBizPartnerService.onUpdateFleetBizPartner(row).subscribe(res => {
      if (res.status == StatusCode.success) {
        this.matSnackbar.open(res.status, res.status, { duration: 3000 });
      } else {
        this.matSnackbar.open(res.status.toString(), "Close");
      }
    })

    row.editing = false;
  }

  onDeleteMultiple() {
    let text = "You won't be able to revert this " + this.selection.selected.length + " containers!";
    swal({
      title: "Are you sure to Delete?",
      text: text,
      type: 'warning',
      showCancelButton: true,
      confirmButtonClass: 'btn btn-info',
      cancelButtonClass: 'btn btn-default',
      confirmButtonText: 'Yes',
      buttonsStyling: false
    }).then(async (result) => {
      if (result.value) {
        const updatePromises = this.selection.selected.map(async fleetBiz => {
          return new Promise<void>((resolve) => {
            this.fleetBizPartnerService.removeFleetBizPartnerByID(fleetBiz.ID).subscribe(res => {
              if (res.status == StatusCode.logic_error) {
                this.matSnackbar.open(res.status.toString(), "Close");
              }
              resolve();
            })
          })
        })

        // Wait for all promises to resolve
        Promise.all(updatePromises).then(() => {
          this.matSnackbar.open("Success", "Success", {
            duration: 4000,
          });
          this.selection.clear();
          this.initFilter();
        });
      }
    })
  }

}
