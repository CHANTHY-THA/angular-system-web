import { Component, OnInit, ViewChild, AfterViewInit, HostListener } from "@angular/core";
import { CdkDragDrop, moveItemInArray, transferArrayItem } from "@angular/cdk/drag-drop";
import { CriterialFilter } from "../../../model/filter/criterialFilter";
import { ComponentUtilities } from "../../../utilities/componentUtilities";
import { Criterial } from "../../../services/predata/criterial";
import { StatusCode } from "../../../utilities/StatusCode";
import { DateFormatPipe } from "../../../utilities/DateFormatPipe";
import { PredataService } from "../../../services/predata/predata.service";
import { Router } from "@angular/router";
import { UserModel } from "../../../model/user.model";
import { BaseComponent } from "../../baseComponent";
import { ContainerService } from "../../../services/container/container.service";
import { PreData } from "../../../model/pre.data";
import { TruckModel } from "../../../model/truck.model";
import { Observable, of, Subject, forkJoin } from "rxjs";
import { TruckService } from "../../../services/truck/truck.service";
import { FormBuilder, FormControl, FormGroup, Validators } from "@angular/forms";
import { startWith, map, debounceTime, filter } from "rxjs/operators";
import { ContainerModel } from "../../../model/container.model";
import { AskForConfirmationDialogComponent } from "../../ask-for-confirmation-dialog/ask-for-confirmation-dialog.component";
import { BookingService } from "../../../services/booking/booking.service";
import { SelectionModel } from "@angular/cdk/collections";
import { MailService } from "../../../services/mail/mail.service";
import { EmailModel } from "../../../model/email.model";
import { MultipleDelivery } from "../../../model/multipleDelivery.model";
import { MatTableDataSource } from "@angular/material/table";
import { MatTable } from "@angular/material/table";
import { MatSort } from "@angular/material/sort";
import { PageEvent } from "@angular/material/paginator";
import { MatSnackBar } from "@angular/material/snack-bar";
import { MatDialog } from "@angular/material/dialog";
import { BusinessPartnerService } from "src/app/services/business/business-partner.service";
import { BusinessPartnerModel } from "src/app/model/businesspartner.model";
import * as XLSX from "xlsx";
import { GroupBorderService } from "src/app/services/group/group-border.service";
import { GroupBorderModel } from "src/app/model/group-border.model";
import { GroupBorderTypeModel } from "src/app/model/group-border-type.model";
import { TruckDetailDialogComponent, TruckDetailResult } from "./truck-detail-dialog/truck-detail-dialog.component";
import { FleetViewService } from "src/app/services/fleet_view/fleet_view.service";
import { FleetViewModel } from "src/app/model/fleet_view.model";
import { FleetViewGroupModel } from "src/app/model/fleet_view_group.model";
import swal from "sweetalert2";
import { MatMenuTrigger } from "@angular/material/menu";
import { FleetBizPartnerModel } from "src/app/model/fleet_bizPartner";
import { FleetBizPartnerService } from "src/app/services/fleet_bizPartner/fleet-biz-partner.service";
import { FleetOrderModel } from "src/app/model/fleet_order.model";
import { TelegramService } from "src/app/services/telegram/telegram.service";
import { ContainerCostModel } from "src/app/model/container_cost.model";
import { ContainerDieselModel } from "src/app/model/container_diesel.model";
import { BookingModel } from "src/app/model/booking.model";
import { DieselService } from "src/app/services/container/container_diesel.service";
import { DieselLocationModel } from "src/app/model/diesel_location.model";
import { DieselLocationService } from "src/app/services/diesel-location/diesel_location.service";
import { CostServiceItem } from "src/app/services/cost_service/cost_service.service";
import { CostServiceItemModel } from "src/app/model/cost_service_item.model";
import { CostServiceModel } from "src/app/model/cost_service.model";
import { CostService } from "src/app/services/container/container_cost.service";
import { BookingAssetService } from "src/app/services/asset-tracking/asset-tracking.service";

declare const $: any;

export const DateTimeValidator = (fc: FormControl) => {
  const date = new Date(fc.value);
  const isValid = !Number.isNaN(date.valueOf());
  return isValid
    ? null
    : {
      isValid: {
        valid: false,
      },
    };
};

@Component({
  selector: "app-container",
  templateUrl: "./container.component.html",
  styleUrls: ["./container.component.scss"],
})
export class ContainerComponent extends BaseComponent implements OnInit, AfterViewInit {
  // All available columns in default order — Checkbox/Action always first, Status always last
  defaultDisplayedColumns: string[] = [
    "Checkbox", "Action",
    "PlateNo", "BizPartner", "Driver", "TrailerNo",
    "ContainerNo", "FileNo", "PickUpDate", "ETA_Border", "ClearanceDate", "DeliveryDate",
    "Location", "ContactName", "Customer", "Shipper", "Consignee",
    "NotifyParty", "Commodity", "MBL_No", "Gw",
    "DropOffEmpty", "DropOffLaden", "Booking_number",
    "Port", "Size", "Shipping_mode", "User",
    "Status",
  ];

  // Columns hidden by default (available but not shown until user adds them)
  private readonly defaultHiddenColumns = new Set([
    'ETA_Border', 'ClearanceDate', 'DeliveryDate', 'ContactName',
    'Customer', 'Shipper', 'Consignee', 'NotifyParty', 'Commodity',
    'MBL_No', 'Gw', 'DropOffEmpty', 'DropOffLaden', 'Booking_number',
  ]);

  private readonly fixedColumns = new Set(['Checkbox', 'Action', 'Status']);
  private readonly storageKey = 'container_columns';

  // All toggleable columns with display labels
  readonly columnOptions: { key: string; label: string }[] = [
    { key: 'PlateNo', label: 'Plate No' },
    { key: 'BizPartner', label: 'Biz Partner' },
    { key: 'Driver', label: 'Driver' },
    { key: 'TrailerNo', label: 'Trailer No' },
    { key: 'ContainerNo', label: 'Container No' },
    { key: 'FileNo', label: 'File No' },
    { key: 'PickUpDate', label: 'Pickup Date' },
    { key: 'ETA_Border', label: 'ETA Border' },
    { key: 'ClearanceDate', label: 'Clearance Date' },
    { key: 'DeliveryDate', label: 'Delivery Date' },
    { key: 'Location', label: 'Location' },
    { key: 'ContactName', label: 'Contact Name' },
    { key: 'Customer', label: 'Customer' },
    { key: 'Shipper', label: 'Shipper' },
    { key: 'Consignee', label: 'Consignee' },
    { key: 'NotifyParty', label: 'Notify Party' },
    { key: 'Commodity', label: 'Commodity' },
    { key: 'MBL_No', label: 'MBL No' },
    { key: 'Gw', label: 'GW' },
    { key: 'DropOffEmpty', label: 'Drop Off Empty' },
    { key: 'DropOffLaden', label: 'Drop Off Laden' },
    { key: 'Booking_number', label: 'Booking Number' },
    { key: 'Port', label: 'Port' },
    { key: 'Size', label: 'Size' },
    { key: 'Shipping_mode', label: 'Shipping Mode' },
    { key: 'User', label: 'User' },
  ];

  displayedColumns: string[] = [];
  hiddenColumns = new Set<string>();
  showColumnPanel = false;
  public currentDate: Date = new Date();

  dataSourceContainer: MatTableDataSource<ContainerModel> = new MatTableDataSource();
  @ViewChild("tblContainer", { static: true }) tblContainer: MatTable<any>;
  @ViewChild(MatSort, { static: true }) sort: MatSort;
  @ViewChild(MatMenuTrigger, { static: true }) matMenuTrigger!: MatMenuTrigger;

  pageLength = 0;
  pageSize = 30;
  pageSizeOptions: number[] = [30, 50, 100];
  pageEvent: PageEvent;
  filter = new CriterialFilter();
  criterial = "";
  loading = false;
  isSearching = false;
  isFiltering = false;
  isFocused: boolean = false;
  container: ContainerModel;
  selection = new SelectionModel<ContainerModel>(true, []);
  selectStatus: PreData;
  selectedStatuses: number[] = [];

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

  // diesel status
  dieselPendingStatus = Criterial.dieselPendingStatus;
  dieselPaidStatus = Criterial.dieselPaidStatus;

  costCtrl = new FormControl();
  editCostCtrl = new FormControl();
  filteredCostServiceItems: Observable<CostServiceItemModel[]>;
  filteredCostServiceItemsEdit: Observable<CostServiceItemModel[]>;


  manualOrder = [
    Criterial.containerStatus_Pending,
    Criterial.containerStatus_Checking,
    Criterial.containerStatus_Confirmed,
    Criterial.containerStatus_Received,
    Criterial.containerStatus_Canceled,
    Criterial.containerStatus_Reject,
    Criterial.containerStatus_DONE,
  ];

  containerStatuses: PreData[] = [];
  containerStatusList: PreData[] = [];
  containerStatusEditList: PreData[] = [];
  containerStatusFilterList: PreData[] = [];
  containerStatusIDSelected: any;
  containerReport: any[] = [];
  borderList: GroupBorderModel[];
  det_due_warning_day: number;
  truck: TruckModel;
  bizPartner: BusinessPartnerModel;
  truckList: TruckModel[];
  filteredTruck: Observable<TruckModel[]>;
  filteredTruckEdit: TruckModel[] = [];
  truckFrmControl: FormControl;
  deliveryDateFrmControl: FormControl;
  CustomerToReceiveFrmControl: FormControl;
  CustomerReceivedContactFrmControl: FormControl;
  destinationFrmControl: FormControl;
  containerStatusFrmControl: FormControl;
  DriverPhoneContactFrmControl: FormControl;
  detentionFrmControl: FormControl;
  dateDetDueFrmControl: FormControl;
  detFreeLeftFrmControl: FormControl;
  extraFeeChargeFrmControl: FormControl;
  dlvFrmControl: FormControl;
  emptyNotifyAgentFrmControl: FormControl;
  agentPickedEmptyFrmControl: FormControl;
  emptyReturnFrmControl: FormControl;
  containerFormEditor: FormGroup;
  driverList: UserModel[] = [];
  businessPartnerList: BusinessPartnerModel[];
  businessPartnerfilter: BusinessPartnerModel[];
  filteredbusinessPartner: Observable<BusinessPartnerModel[]>;
  filterBizPartner: Observable<BusinessPartnerModel[]>;
  filterBizPartnerEdit: BusinessPartnerModel[] = [];
  filteredBroker: Observable<BusinessPartnerModel[]>;
  filteredDriver: Observable<UserModel[]>;
  driver: UserModel;
  driverFrmControl: FormControl = new FormControl();
  departmentType: string;
  sortDirection: "asc" | "desc" = "desc";
  menuOpen = false;
  user: UserModel;
  groupBorderList: GroupBorderTypeModel[] = [];
  borderID: number;
  selectedPortIDs: number[] = [];
  fleetView: FleetViewModel = new FleetViewModel();
  statusUpdateList: PreData[] = [];
  dieselContainerList = [];
  dieselStatusList: PreData[] = [];
  costStatusList: PreData[] = [];

  costRequest = new ContainerCostModel();
  containerDieselData: ContainerDieselModel[] = [];
  dataSource: ContainerDieselModel[] = [];

  // multi drop
  editCacheMultiDelivery: any = {};
  multiDropStatusTypeList: PreData[];
  filteredFileNoOptions: Observable<string[]> = of([]);

  menuTop = "0px";
  menuLeft = "0px";
  assignBizPartner: any;
  isValidForm: boolean = true;
  dieselDetailForm: FormGroup;
  cksnfileList: BookingModel[] = [];
  filterCKSNFile: Observable<BookingModel[]>;
  dieselLocationList: DieselLocationModel[] = [];
  costServiceItems: CostServiceItemModel[] = [];
  filterDieselLocation: Observable<DieselLocationModel[]>;
  fileSelected = true;
  isSave = true;
  isSaving = false;
  isEditMode = false;
  costDetailForm: FormGroup;
  search$ = new Subject<string>();

  constructor(
    private readonly businessPartnerService: BusinessPartnerService,
    private readonly datePip: DateFormatPipe,
    private readonly mailService: MailService,
    private readonly predataService: PredataService,
    private readonly truckService: TruckService,
    public router: Router,
    private readonly bookingService: BookingService,
    private readonly matSnackbar: MatSnackBar,
    private readonly _dateFormatPipe: DateFormatPipe,
    private readonly dialog: MatDialog,
    private readonly containerService: ContainerService,
    private readonly groupBorderService: GroupBorderService,
    private readonly fleetViewService: FleetViewService,
    private readonly fleetBizService: FleetBizPartnerService,
    private readonly telegramService: TelegramService,
    private readonly formBuilder: FormBuilder,
    private readonly dieselService: DieselService,
    private readonly dieselLocationService: DieselLocationService,
    private readonly costService: CostService,
    private readonly costServiceItem: CostServiceItem,
    private readonly assetService: BookingAssetService
  ) {
    super(router);
  }

  filterForm = new FormGroup({
    fromDate: new FormControl(),
    toDate: new FormControl(),
    containerStatusID: new FormControl(),
    broker: new FormControl(),
    bizPartner: new FormControl(),
  });

  formGroup: FormGroup;
  dateModel: Date = new Date();
  assetOf: any = "CKSN";

  ngOnInit() {
    this.user = this.session.getLoginSession() as UserModel;
    this.dataSourceContainer.sort = this.sort;
    this.permission = this.user.group.groupPermission.find((res) => res.pageID == Criterial.containerPageID);
    this.departmentType = this.user.group.department ? this.user.group.department.departmentType ? this.user.group.department.departmentType.value.toLowerCase() : "" : "";

    if (this.permission?.isView) {
      this.initFormCost();
      this.loadColumnPreferences();
      this.getPredata();
      this.initFilter();
      this.initEditForm();
      this.initForm();
      this.loadBookingFile();
      this.onLoadPreData();
      this.initializeGlobalSearch();

    } else {
      ComponentUtilities.showNotification("Permission Denied", Criterial.warningNotify);
    }
  }

  initFormCost() {
    this.costDetailForm = this.formBuilder.group({
      costService: [''],
      amount: [0],
      remark: ['']
    });
  }


  getListOfCostServiceItem() {
    this.costServiceItem.getListOfCostServiceItem().subscribe({
      next: (res) => {
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.costServiceItems = res.body;

          this.filteredCostServiceItems = this.costCtrl.valueChanges.pipe(
            startWith(''),
            map((value: string | CostServiceItemModel) => this._filterCostService(value))
          );
        }
      }
    });
  }

  private _filterCostService(value: string | CostServiceItemModel): CostServiceItemModel[] {
    if (!value) {
      return this.costServiceItems;
    }

    const filterValue = typeof value === 'string'
      ? value.toLowerCase()
      : `${value?.serviceEnglish ?? ''} ${value?.serviceKhmer ?? ''}`.toLowerCase();

    return this.costServiceItems.filter(item =>
      item.serviceEnglish?.toLowerCase().includes(filterValue) ||
      item.serviceKhmer?.toLowerCase().includes(filterValue)
    );
  }

  onFilterCostServiceItems(value: string): CostServiceItemModel[] {
    const filterValue = value.toLowerCase();
    return this.costServiceItems.filter(cost =>
      cost.serviceEnglish.toLowerCase().includes(filterValue) ||
      cost.serviceKhmer.toLowerCase().includes(filterValue)
    );
  }

  displayCostService = (serviceItem?: CostServiceItemModel): string => {
    return serviceItem ? `${serviceItem.serviceEnglish} - ${serviceItem.serviceKhmer} ` : '';
  };

  addCostService() {
    const selectedCostService = this.costCtrl.value;

    // Validate service selection
    if (!selectedCostService || typeof selectedCostService === 'string') {
      this.matSnackbar.open('Please select a valid cost service', 'Close', { duration: 2000 });
      return;
    }

    // Duplicate check
    const isDuplicate = this.costRequest.costServices.some(
      cost => cost.costServiceItemID === selectedCostService.ID
    );

    if (isDuplicate) {
      this.matSnackbar.open('This cost service already exists in the list', 'Close', { duration: 3000 });
      this.costCtrl.setValue('');
      return;
    }

    const formValue = this.costDetailForm.value;
    const amount = Number(formValue.amount);

    // Amount validation
    if (!amount || amount <= 0) {
      this.matSnackbar.open('Amount must be greater than 0', 'Close', {
        duration: 3500,
        panelClass: ['error-snackbar']
      });
      return;
    }

    const newCost: CostServiceModel = {
      ID: 0,
      costID: 0,
      costServiceItemID: selectedCostService.ID,
      amount: amount,
      remark: formValue.remark,
      createdDate: new Date(),
      isActive: true,
      costServiceItem: selectedCostService,
      editing: false
    };

    this.costRequest.costServices.push(newCost);

    this.matSnackbar.open('Cost service added successfully', 'Close', {
      duration: 2000
    });

    // Reset form correctly
    this.costDetailForm.reset();
    this.costCtrl.setValue('');
    this.costCtrl.setErrors(null);
  }

  onEditCost(row: any) {
    row.editing = true;

    if (row.editFormControl) {
      row.editFormControl.setValue(row.costServiceItem);
    } else {
      row.editFormControl = new FormControl(row.costServiceItem);

      row.filteredCostServiceItemsEdit = row.editFormControl.valueChanges.pipe(
        startWith(row.costServiceItem || ''),
        map((value: string | CostServiceItemModel) => this._filterCostService(value))
      );
    }
  }

  onSaveCost(row: any) {
    if (row.editFormControl) {
      const newCostServiceItem = row.editFormControl.value;

      // Check for duplicate (excluding the current row)
      const isDuplicate = this.costRequest.costServices.some(
        (cost) =>
          cost.costServiceItemID === newCostServiceItem?.ID &&
          cost !== row
      );

      if (isDuplicate) {
        this.matSnackbar.open('This cost service already exists in the list', 'Close', {
          duration: 3000
        });
        return;
      }

      row.costServiceItem = newCostServiceItem;
      row.costServiceItemID = newCostServiceItem?.ID;
    }
    row.editing = false;
  }

  onDeleteCost(row: CostServiceModel) {
    const index = this.costRequest.costServices.indexOf(row);
    if (index > -1) {
      this.costRequest.costServices.splice(index, 1);
    }
  }

  get totalAmount(): number {
    return this.costRequest.costServices.reduce((sum, row) => sum + (row.amount || 0), 0);
  }

  ngAfterViewInit(): void {
    this.loadBusinessPartners();
    this.onLoadBusinessPartners();
    this.loadTruckData();

    let fromDate = new Date();
    fromDate.setDate(fromDate.getDate());
    this.filterForm.get("fromDate").setValue(fromDate);
    this.filterForm.get("toDate").setValue(new Date().toISOString());
  }

  onClickSaveCost(container: ContainerModel): void {
    let newDate = this.datePip.formatdate(new Date(), 'yyyy-MM-dd hh:mm aa');
    let containerCost = new ContainerCostModel();
    containerCost.ID = this.costRequest.ID;
    containerCost.containerID = container.ID;
    containerCost.statusID = this.costRequest.statusID;
    containerCost.userID = this.user.ID;
    containerCost.costServices = this.costRequest.costServices.map(service => {
      return {
        ...service,
        costID: containerCost.ID
      };
    });
    containerCost.totalAmount = this.totalAmount;
    containerCost.createdDate = newDate;
    containerCost.modifyDate = newDate;
    containerCost.modifyBy = this.user.lastName.toUpperCase() + " " + this.user.firstName[0].toUpperCase() + this.user.firstName.substring(1).toLowerCase();

    if (!containerCost.statusID) {
      let costStatus = this.costStatusList.find(status => status.value.toLowerCase().includes(Criterial.costPendingStatus.toLowerCase()));
      containerCost.statusID = costStatus.ID;
      containerCost.status = costStatus;
    }

    // console.log(containerCost);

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
        this.costService.saveContainerCost(containerCost).subscribe({
          next: (res) => {
            this.isSaving = false;
            if (res.status === StatusCode.success) {
              this.matSnackbar.open('Cost saved successfully', 'Close', { duration: 3000 });
            } else {
              this.matSnackbar.open('Failed to save cost', 'Close');
            }
          },
          error: (err) => {
            this.isSaving = false;
            this.matSnackbar.open('Failed to save cost (Server error)', 'Close');
          },
        });

        // if (container && container.ID) {
        //   this.costRequest.containerID = container.ID;

        //   if (container.cost && container.cost.ID) {
        //     this.costRequest.ID = container.cost.ID;
        //   }
      }
    });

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

  onAssignBizPartner(biz: BusinessPartnerModel): void {
    this.assignBizPartner = biz.name;
    let text =
      "You won't be able to revert this " +
      this.selection.selected.length +
      " containers!";
    swal({
      title: "Are you sure?",
      text: text,
      type: "warning",
      showCancelButton: true,
      confirmButtonClass: "btn btn-info",
      cancelButtonClass: "btn btn-default",
      confirmButtonText: "Yes",
      buttonsStyling: false,
    }).then((result) => {
      if (result.value) {
        let newDate = this.datePip.formatdate(
          new Date(),
          "yyyy-MM-dd hh:mm aa"
        );
        // set value to variable
        let groupName = biz.groupName ? biz.groupName : "";
        let groupChatID = biz.groupChatID ? Number.parseInt(biz.groupChatID) : "";
        let containerList = [];
        const assignPromises = this.selection.selected.map((con) => {
          let status = this.onValidation(con);
          if (status) {
            con.modify_date = newDate;
            con.modify_by = this.user.ID;
            con.bizPartnerID = biz.ID;
            con.bizpartner = biz;

            // format container
            let container = {
              ID: con.ID,
              CKSNFile: con.booking.CKSNFile,
              shippingMode: con.booking.mode?.value,
              consignee: con.booking.consignee?.name,
              containerNo: con.containerNo,
              containerSize: con.containerSize,
              pickUpDate: this.datePip.formatdate(con.pickUpDate, "dd-MM-yyyy"),
              ladenDepo: con.ladenDepo,
              destination: con.multiDelivery[0]?.address,
              emptyDepo: con.emptyDepo,
              plateNo: "",
              driverTel: "",
            };

            containerList.push(container);

            return new Promise<void>((resolve) => {
              this.containerService.onAssignBizPartner(con).subscribe(
                (res) => {
                  if (res.status === StatusCode.success) {
                    this.matSnackbar.open(res.status, res.status, { duration: 3000 });
                  } else {
                    this.matSnackbar.open(res.body[0].toString(), "Close");
                  }
                  resolve();
                },
                () => {
                  this.matSnackbar.open("Update failed", "Close");
                  resolve();
                }
              );
            });
          }
        });

        // check isValid Form
        if (this.isValidForm) {
          Promise.all(assignPromises).then(async () => {
            let message = {
              group_name: groupName,
              chatId: groupChatID,
              containers: containerList,
            };

            await this.onSendMessage(message);
            this.selection.clear();
            this.assignBizPartner = null;
            this.initFilter();
            this.matMenuTrigger.closeMenu();
          });
        }
      }
    });
  }

  onSendMessage(message: any): Promise<void> {
    return new Promise(async (resolve) => {
      // remove duplicate value
      const planList = await this.getRemoveDuplicate(message.containers);
      // get container info & send plan
      planList.forEach(async (con) => {
        let containerList = message.containers.filter(
          (item) =>
            item.CKSNFile == con.CKSNFile &&
            item.pickUpDate == con.pickUpDate &&
            item.emptyDepo == con.emptyDepo &&
            item.ladenDepo == con.ladenDepo
        );

        let serviceID = ComponentUtilities.UUID();
        let text = await this.getPlanFormat(containerList);

        let order = {
          chatId: message.chatId,
          text: text,
          parseMode: "HTML",
          disableWebPagePreview: true,
          serviceID: serviceID,
          // "replyMarkup": {
          //   "inline_keyboard": [
          //     [
          //       { "text": "✅ Confirm", "callback_data": "confirm", "url": `${partner_url}/fleet/${container.serviceID}/Confirm` },
          //       { "text": "❌ Reject", "callback_data": "reject", "url": `${partner_url}/fleet/${container.serviceID}/Reject` }
          //     ]
          //   ]
          // }
        };

        this.telegramService.sendFleetOrder(order).subscribe(
          (res) => {
            if (res.status === StatusCode.success) {
              this.matSnackbar.open(
                "Fleet Order has sent to telegram group.",
                res.status,
                { duration: 4000 }
              );
              this.onSaveFleetOrder(res.body[0].result, serviceID);
              containerList.forEach((container) => {
                this.onSaveFleetBiz(container, serviceID);
              });
              resolve();
            } else {
              this.matSnackbar.open("Fleet Order has send fail!", "Close");
              resolve();
            }
          },
          () => {
            this.matSnackbar.open("Send plan failed!", "Close");
            resolve();
          }
        );
      });
    });
  }

  getRemoveDuplicate(containers: any): Promise<any[]> {
    return new Promise<any[]>((resolve) => {
      // remove duplicate value
      const planList = [
        ...new Map(
          containers.map((con) => [
            con.CKSNFile +
            "|" +
            con.pickUpDate +
            "|" +
            con.emptyDepo +
            "|" +
            con.ladenDepo,
            con,
          ])
        ).values(),
      ];

      resolve(planList);
    });
  }

  getPlanFormat(containers: any): Promise<any> {
    return new Promise(async (resolve) => {
      const containerList = containers
        .map(
          (con, index) =>
            `${index + 1}. ${con.containerNo}, ${con.containerSize}`
        )
        .join("\n");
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

    // console.log("Fleet Order: ", fleetOrder);
    this.telegramService.onSaveFleetOrder(fleetOrder).subscribe((res) => {
      if (res.status == StatusCode.logic_error) {
        this.matSnackbar.open(res.status.toString(), "Close");
      }
    });
  }

  onValidation(container: ContainerModel) {
    let status = true;
    if (!container.booking.consignee) {
      status = false;
      this.matSnackbar.open("Consignee can't be empty!", "Close");
    }

    if (!container.booking.mode) {
      status = false;
      this.matSnackbar.open("Shipping mode can't be empty!", "Close");
    }

    if (!container.multiDelivery[0]?.address) {
      status = false;
      this.matSnackbar.open("destination can't be empty!", "Close");
    }

    if (!container.ladenDepo) {
      status = false;
      this.matSnackbar.open("pickup_location can't be empty!", "Close");
    }

    if (!container.emptyDepo) {
      status = false;
      this.matSnackbar.open("drop_off_empty can't be empty!", "Close");
    }

    if (!container.pickUpDate) {
      status = false;
      this.matSnackbar.open("pickup date can't be empty!", "Close");
    }

    this.isValidForm = status;
    return status;
  }

  checkEXistFleetBizPartner(fleetBiz: FleetBizPartnerModel): Promise<any> {
    return new Promise((resolve) => {
      this.fleetBizService.checkDataExist(fleetBiz).subscribe((res) => {
        let result = res.body[0] as FleetBizPartnerModel;
        resolve(result);
      });
    });
  }

  async onSaveFleetBiz(container: any, serviceID: string) {
    let fleetBiz = new FleetBizPartnerModel();
    fleetBiz.containerNo = container.containerNo;
    fleetBiz.CKSNFile = container.CKSNFile;
    fleetBiz.containerID = container.ID;
    fleetBiz.modifyDate = new Date();
    fleetBiz.modify_by = this.user.firstName + " " + this.user.lastName;
    let status = this.statusUpdateList.find((el) =>
      el.value.toLowerCase().includes(Criterial.status_pending.toLowerCase())
    );
    fleetBiz.statusID = status?.ID;
    fleetBiz.status = status;
    let fleet = await this.checkEXistFleetBizPartner(fleetBiz);
    fleetBiz.serviceID = serviceID;
    fleetBiz.ID = fleet?.ID;

    // console.log("Fleet Biz: ", fleetBiz);
    this.fleetBizService.onSaveFleetBizPartner(fleetBiz).subscribe((res) => {
      if (res.status == StatusCode.logic_error) {
        this.matSnackbar.open(res.status.toString(), "Close");
      }
    });
  }

  onPlateNoSelected(element: ContainerModel, truck: TruckModel) {
    element.truck = truck;
    element.truckID = truck.ID;
    element.plateNumber = truck.plateNo;
  }

  onClickPlateNo(event: MouseEvent, container: ContainerModel): void {
    event.stopPropagation();
    const dialogRef = this.dialog.open(TruckDetailDialogComponent, {
      width: '800px',
      data: {
        latitude: container.pickUpLatitude ?? 10.6456,
        longitude: container.pickUpLongitude ?? 103.5085,
        currentTruckID: container.truckID ?? null,
        plateNumber: container.plateNumber ?? '',
        driverName: container.driverName ?? '',
        driverTel: container.driverTel ?? '',
        trailerNo: container.trailerNo ?? ''
      }
    });

    dialogRef.afterClosed().subscribe((result: TruckDetailResult) => {
      if (!result) { return; }

      if (result.action === 'cancel') {
        const oldTruckID = container.truckID;
        container.truckID = null;
        container.plateNumber = '';
        container.brand = '';
        container.model = '';
        container.driverName = '' as any;
        container.driverTel = '' as any;
        container.trailerNo = '';
        if (oldTruckID) {
          this.updateAssetStatus(oldTruckID, Criterial.asset_status_available);
        }
        this.saveRow(container);
        return;
      }

      if (result.action === 'assign') {
        // const truckChanged = result.truck.id !== container.truckID;

        container.truckID = result.truck.id;
        container.plateNumber = result.plateNumber;
        container.brand = result.brand;
        container.model = result.model;
        container.driverName = result.driverName as any;
        container.driverTel = result.driverTel as any;
        // container.trailerNo = result.trailerNo;

        console.log(container);

        // if (truckChanged) {
        this.updateAssetStatus(result.truck.id, Criterial.asset_status_in_use);
        // }
        this.saveRow(container);
      }
    });
  }

  onBizPartnerSelected(element: ContainerModel, biz: BusinessPartnerModel) {
    element.bizpartner = biz;
    element.bizPartnerID = biz.ID;
  }

  rowSelectedCon: ContainerModel;
  startEdit(row: ContainerModel) {
    if (this.rowSelectedCon == undefined) {
      this.rowSelectedCon = row;
    }

    if (this.rowSelectedCon == row) {
      this.rowSelectedCon.editing = true;
    } else {
      this.rowSelectedCon.editing = false;
      row.editing = true;
      this.rowSelectedCon = row;
    }
  }

  onCellClickCon(row: ContainerModel) {
    if (this.rowSelectedCon != undefined) {
      if (this.rowSelectedCon.editing == true && row != this.rowSelectedCon) {
        this.rowSelectedCon.editing = false;
        this.saveRow(this.rowSelectedCon);
      }
    }
  }

  // save row
  saveRow(row: ContainerModel): void {
    const lockedStatuses = [this.doneStatusID, this.canceledStatusID, this.rejectStatusID];
    if (row.plateNumber && !lockedStatuses.includes(row.containerStatusID)) {
      row.containerStatus = this.containerStatusList.find(s => s.ID == this.confirmedStatusID);
      row.containerStatusID = this.confirmedStatusID;
    }

    this.containerService.saveTheContainer(row).subscribe({
      next: (res) => {
        row.editing = false;
        if (res.status === StatusCode.success) {
          this.matSnackbar.open('Saved successfully', 'OK', { duration: 3000 });
          // if container has truck, create the first diesel row
          if (row.plateNumber) {
            this.onSaveDieselLocation(row);
          }
        } else {
          this.matSnackbar.open('Save failed: ' + (res.body?.[0] ?? 'Unknown error'), 'Close', { duration: 4000 });
        }
      },
      error: (err) => {
        row.editing = false;
        this.matSnackbar.open('Save failed: server error', 'Close', { duration: 4000 });
        console.error('[saveRow] error:', err);
      }
    });
  }

  async onSaveDieselLocation(container: ContainerModel) {
    let diesel = new ContainerDieselModel();
    diesel.CKSNFile = container.booking?.CKSNFile;
    diesel.booking = container.booking;
    diesel.bookingID = container.bookingID;
    diesel.containerID = container.ID;
    diesel.litter = 0;
    diesel.extraLitter = 0;
    await this.getDieselByContainerID(container.ID);

    if (this.dieselContainerList.length == 0) {
      this.dieselService.saveContainerDiesel(diesel).subscribe(res => {
        if (res.status == StatusCode.success) {
          this.matSnackbar.open("You have link with diesel", res.status, {
            duration: 3000,
          });
        }
      })
    }
  }

  getDieselByContainerID(id: number): Promise<void> {
    return new Promise(async (resolve) => {
      this.dieselService.getDieselByContainerID(id).subscribe(res => {
        if (res.status == StatusCode.success) {
          this.dieselContainerList = res.body;
        }
        resolve();
      });
    });
  }

  onStatusChange() {
    let pre = this.filterForm.value;
    this.filter.fromDate = this._dateFormatPipe.formatdate(
      pre.fromDate,
      "yyyy-MM-dd"
    );
    this.filter.toDate = this._dateFormatPipe.formatdate(
      pre.toDate,
      "yyyy-MM-dd"
    );
    this.filter.selectedStatuses = this.selectedStatuses;

    this.containerService
      .getContainerByStatusFilter(this.filter)
      .subscribe((res) => {
        this.dataSourceContainer.data = [];
        this.selection.clear();
        this.pageLength = res.body.length;
        if (res.status == StatusCode.success) {
          res.body.forEach((el) => {
            let con = el as ContainerModel;
            if (con.deliveryDate != null) {
              con.deliveryDate = this.datePip.formatdate(
                con.deliveryDate,
                "dd-MMM-yyyy hh:mm aa"
              );
            }

            if (con.booking != null) {
              con.demDue = con.booking.demDue;
              con.booking.demDue = this.datePip.formatdate(
                con.booking.demDue,
                "dd-MM-yy"
              );
            }

            if (con.emptyNotifyAgent != null) {
              con.emptyNotifyAgent = this.datePip.formatdate(
                con.emptyNotifyAgent,
                "dd-MM-yy"
              );
            }

            if (con.emptyReturn != null) {
              con.emptyReturn = this.datePip.formatdate(
                con.emptyReturn,
                "dd-MM-yy"
              );
            }

            if (con.agentPickUpEmpty != null) {
              con.agentPickUpEmpty = this.datePip.formatdate(
                con.agentPickUpEmpty,
                "dd-MM-yy"
              );
            }

            if (con.booking != null) {
              con.booking.detDue = this.datePip.formatdate(
                con.booking.detDue,
                "dd-MM-yy"
              );
            }

            if (con.booking.operationID) {
              con["user"] =
                con.booking.operation.lastName.toUpperCase() +
                " " +
                con.booking.operation.firstName[0].toUpperCase() +
                con.booking.operation.firstName.substring(1).toLowerCase();
            }

            if (con.booking.border) {
              con.booking.border.value = con.booking.border.value.toUpperCase();
            }

            con.bookingFile = con.booking ? con.booking.CKSNFile : "";

            el = con;
          });

          this.dataSourceContainer.data = res.body;
        }
      });
  }

  onClick_OpenBooking(element: ContainerModel) {
    let id = element.bookingID;
    this.router.navigate(["/booking-form", id]);
  }

  loadColumnPreferences(): void {
    this.fleetViewService.getFleetViewByID(this.user.ID).subscribe({
      next: res => {
        const dbView = res.body?.find(v => v != null && v.pageID === Criterial.containerPageID);
        if (dbView?.fleetGroup?.length) {
          this.fleetView = dbView;
          const visibleCols = dbView.fleetGroup
            .filter(g => g.isView)
            .map(g => g.header)
            .filter(h => this.defaultDisplayedColumns.includes(h));
          this.displayedColumns = ['Checkbox', 'Action', ...visibleCols.filter(c => c !== 'Checkbox' && c !== 'Action' && c !== 'Status'), 'Status'];
          this.hiddenColumns = new Set(
            this.columnOptions.map(c => c.key).filter(k => !this.displayedColumns.includes(k))
          );
          localStorage.setItem(this.storageKey, JSON.stringify(this.displayedColumns));
        } else {
          this._loadColumnFromStorage();
        }
      },
      error: () => this._loadColumnFromStorage()
    });
  }

  private _loadColumnFromStorage(): void {
    const saved = localStorage.getItem(this.storageKey);
    if (saved) {
      const savedCols: string[] = JSON.parse(saved);
      this.displayedColumns = savedCols.filter(c => this.defaultDisplayedColumns.includes(c));
      this.hiddenColumns = new Set(
        this.columnOptions.map(c => c.key).filter(k => !this.displayedColumns.includes(k))
      );
    } else {
      this.hiddenColumns = new Set(this.defaultHiddenColumns);
      this.displayedColumns = this.defaultDisplayedColumns.filter(c => !this.hiddenColumns.has(c));
    }
  }

  private saveColumnPreferences(): void {
    localStorage.setItem(this.storageKey, JSON.stringify(this.displayedColumns));

    const existingGroups = this.fleetView?.fleetGroup ?? [];
    const fleetView = new FleetViewModel();
    fleetView.ID = this.fleetView?.ID;
    fleetView.userID = this.user.ID;
    fleetView.pageID = Criterial.containerPageID;
    fleetView.status = 1;
    fleetView.fleetGroup = this.columnOptions.map(col => {
      const existing = existingGroups.find(g => g.header === col.key);
      const group = new FleetViewGroupModel();
      group.ID = existing?.ID;
      group.fleetViewID = this.fleetView?.ID;
      group.header = col.key;
      group.isView = this.displayedColumns.includes(col.key);
      group.status = 1;
      return group;
    });

    this.fleetViewService.addFleetView(fleetView).subscribe({
      next: res => {
        if (res.status === 'Success') {
          // Re-fetch to get DB-generated IDs for subsequent saves
          this.fleetViewService.getFleetViewByID(this.user.ID).subscribe({
            next: r => {
              const saved = r.body?.find(v => v != null && v.pageID === Criterial.containerPageID);
              if (saved) this.fleetView = saved;
            }
          });
        }
      },
      error: err => console.error('Failed to save column preferences:', err)
    });
  }

  toggleColumn(key: string): void {
    if (this.hiddenColumns.has(key)) {
      this.hiddenColumns.delete(key);
      const idx = this.displayedColumns.indexOf('Status');
      this.displayedColumns = [
        ...this.displayedColumns.slice(0, idx),
        key,
        ...this.displayedColumns.slice(idx),
      ];
    } else {
      this.hiddenColumns.add(key);
      this.displayedColumns = this.displayedColumns.filter(c => c !== key);
    }
    this.saveColumnPreferences();
  }

  isColumnVisible(key: string): boolean {
    return !this.hiddenColumns.has(key);
  }

  resetColumns(): void {
    this.hiddenColumns = new Set(this.defaultHiddenColumns);
    this.displayedColumns = this.defaultDisplayedColumns.filter(c => !this.hiddenColumns.has(c));
    this.fleetView = new FleetViewModel();
    localStorage.removeItem(this.storageKey);
    this.saveColumnPreferences();
  }

  onColumnDrop(event: CdkDragDrop<string[]>): void {
    const draggable = this.displayedColumns.filter(c => !this.fixedColumns.has(c));

    if (event.previousContainer === event.container) {
      // Reorder within visible list
      moveItemInArray(draggable, event.previousIndex, event.currentIndex);
      this.displayedColumns = ['Checkbox', 'Action', ...draggable, 'Status'];

    } else if (event.previousContainer.id === 'hiddenList') {
      // Hidden → Visible: show column at dropped position
      const key = this.hiddenColumnOptions[event.previousIndex]?.key;
      if (key) {
        this.hiddenColumns.delete(key);
        draggable.splice(event.currentIndex, 0, key);
        this.displayedColumns = ['Checkbox', 'Action', ...draggable, 'Status'];
      }

    } else {
      // Visible → Hidden: hide column
      const key = this.visibleColumnOptions[event.previousIndex]?.key;
      if (key) {
        this.hiddenColumns.add(key);
        this.displayedColumns = this.displayedColumns.filter(c => c !== key);
      }
    }

    this.saveColumnPreferences();
  }

  get visibleColumnOptions(): { key: string; label: string }[] {
    return this.displayedColumns
      .filter(c => !this.fixedColumns.has(c))
      .map(k => this.columnOptions.find(o => o.key === k))
      .filter(Boolean);
  }

  get hiddenColumnOptions(): { key: string; label: string }[] {
    return this.columnOptions.filter(c => this.hiddenColumns.has(c.key));
  }

  @HostListener('document:click')
  onDocumentClick(): void {
    this.showColumnPanel = false;
  }

  initFilter() {
    this.filter.containerStatusID = Criterial.allValue;
    let fromDate = new Date();
    fromDate.setDate(fromDate.getDate() - 7);
    this.filter.fromDate = this.datePip.formatdate(fromDate, "yyyy-MM-dd");
    let toDate = new Date();
    toDate.setDate(toDate.getDate());
    this.filter.toDate = this.datePip.formatdate(toDate, "yyyy-MM-dd");
    this.filter.isViewAll = this.permission.isViewAll;
    this.filter.userID = this.permission.isViewAll ? Criterial.allValue : this.user.ID;
    this.filter.groupID = this.user.groupID;
    this.filter.pageIndex = 0;
    this.filter.pageSize = this.pageSize;
    this.isFiltering = false;
    this.groupBorderList = this.user.group.border ? this.user.group.border.borderType : [];
    this.groupBorderList = this.groupBorderList.filter(border => border.isActive == 1);
    this.filter.selectionDate = "pick_date";

    this.selectedPortIDs = this.groupBorderList.map(b => b.predataID);
    this.filter.selectedPortIDs = [...this.selectedPortIDs];

    this.getListContainers(this.filter);
  }

  initEditForm() {
    let user = this.session.getLoginSession() as UserModel;
    let groupID = user.group.ID;

    this.truckFrmControl = new FormControl();
    //  this.truckPlateNo = new FormControl()
    this.deliveryDateFrmControl = new FormControl();
    this.CustomerToReceiveFrmControl = new FormControl();
    this.CustomerReceivedContactFrmControl = new FormControl();
    this.destinationFrmControl = new FormControl();
    this.containerStatusFrmControl = new FormControl();
    this.DriverPhoneContactFrmControl = new FormControl();
    this.detentionFrmControl = new FormControl();
    this.dateDetDueFrmControl = new FormControl();
    this.detFreeLeftFrmControl = new FormControl();
    this.emptyReturnFrmControl = new FormControl();
    this.emptyNotifyAgentFrmControl = new FormControl();
    this.agentPickedEmptyFrmControl = new FormControl();
    this.extraFeeChargeFrmControl = new FormControl();
    this.dlvFrmControl = new FormControl();

    this.containerFormEditor = new FormGroup({
      truck: this.truckFrmControl,
      activeEndDate: new FormControl(),
      deliveryDate: this.deliveryDateFrmControl,
      CustomerToReceive: this.CustomerToReceiveFrmControl,
      CustomerReceiveContact: this.CustomerReceivedContactFrmControl,
      destination: this.destinationFrmControl,
      containerStatus: this.containerStatusFrmControl,
      DriverPhoneContact: this.DriverPhoneContactFrmControl,
      detention: this.detentionFrmControl,
      dateDetDue: this.dateDetDueFrmControl,
      detFreeLeft: this.detFreeLeftFrmControl,
      emptyReturn: this.emptyReturnFrmControl,
      emptyNotifyAgent: this.emptyNotifyAgentFrmControl,
      agentPickUpEmpty: this.agentPickedEmptyFrmControl,
      pickUpDate: new FormControl(),
      pickUpFrom: new FormControl(),
      emptyDepo: new FormControl(),
      detDue: new FormControl(),
      dlv: this.dlvFrmControl,
      driver: this.driverFrmControl,
      extraFeeCharge: this.extraFeeChargeFrmControl,
      bizPartner: new FormControl(),
      driverName: new FormControl(),
      driverTel: new FormControl(),
      trailerNo: new FormControl(),
      plateNo: new FormControl()
    });

    if (groupID == Criterial.group_operation) {
      this.DriverPhoneContactFrmControl.disable();
      this.detFreeLeftFrmControl.disable();
      this.dlvFrmControl.disable();
      this.containerFormEditor.controls["emptyDepo"].disable();
      this.containerFormEditor.controls["detDue"].disable();
      this.containerFormEditor.controls["driver"].disable();
    }

    this.initModel();
  }

  initModel() {
    this.container = new ContainerModel();
    this.truck = new TruckModel();
    this.driver = new UserModel();
  }

  bookingFile: any;
  bookingID: any;
  detDue: any;
  containerNo: any;
  GW: any;
  gwType: any;
  commodity: any;
  containerSize: any;
  bizName: any;
  bizTel: any;
  pickupDate: any;

  // edit container modal
  onClick_Edit(container: ContainerModel) {
    Object.assign(this.container, container);
    this.bookingFile = container.booking?.CKSNFile;
    this.bookingID = container.booking?.ID;
    this.detDue = container.booking?.detDue;
    this.containerNo = container.containerNo;
    this.containerSize = container.containerSize;
    this.GW = container.gw;
    this.commodity = container?.booking?.commodity;

    this.container = container;
    this.container.pickUpFrom = this.container.booking?.border?.value;
    this.gwType = this.container.gwUnitType?.value;
    this.container.pickUpDate = new Date(this.container.pickUpDate);
    this.container.deliveryDate = new Date(this.container.deliveryDate);

    this.containerStatusFrmControl.setValue(this.container.containerStatus?.ID);
    this.truckFrmControl.setValue(this.container?.truck);
    this.containerFormEditor.get("bizPartner").setValue(this.container.bizpartner);
    this.containerFormEditor.get("detDue").setValue(container.booking?.detDue);

    this.loadBusinessPartners();

    $("#editorModal").modal("toggle", function () {
      $(document).off("focusin.modal");
    });
  }

  // save update container
  onClick_save() {
    this.container.containerStatus = this.containerStatuses.find((res) => res.ID == this.container.containerStatusID);
    this.container.modify_by = this.session.getUID();
    this.container.modify_date = this.datePip.formatdate(new Date(), "dd/MM/yyyy hh:mm");
    this.containerService.saveTheContainer(this.container).subscribe((res) => {
      if (res.status == StatusCode.success) {
        this.tblContainer.renderRows();

        // if all container are done then update status done booking file
        // if dataNotDone == 0 mean container is delivered then we update status done in booking
        let dataNotDone = this.dataSourceContainer.data.filter((res) =>
          res.booking.CKSNFile == this.bookingFile &&
          res.containerStatus.ID != Criterial.containerStatus_DONE
        );

        // Update booking Status if all container is Done
        if (dataNotDone.length == 0) {
          this.bookingService.updateBookingStatus(this.bookingID, Criterial.booking_status_done).subscribe((res) => {
            if (res.status == StatusCode.success) {
              this.matSnackbar.open(res.status, res.status, {
                duration: 3000,
              });
            }
          });
        }

        this.matSnackbar.open(res.status, res.status, {
          duration: 3000,
        });

        const assetTruckingID = this.container.truckID ? this.container.truckID : null;
        const status = "IN_USE";

        this.updateAssetStatus(assetTruckingID, status);
        this.initFilter();
        this.initModel();
        $("#editorModal").modal("toggle");

      } else {
        this.matSnackbar.open(res.status, res.status, {
          duration: 3000,
        });
      }
    });
  }

  onClick_remove(element) {
    const dialogRef = this.dialog.open(AskForConfirmationDialogComponent, {
      width: "270px",
      data: { message: "Are you sure ?", title: "Remove" },
    });
    dialogRef.afterClosed().subscribe((result) => {
      if (result == 1) {
        this.containerService
          .removeContainerByID(element.ID)
          .subscribe((res) => {
            if (res.status == StatusCode.success) {
              this.matSnackbar.open(res.body[0].toString(), res.status, {
                duration: 2000,
              });
              this.dataSourceContainer.data.splice(
                this.dataSourceContainer.data.indexOf(element),
                1
              );
              this.dataSourceContainer.sort = this.sort;
              this.tblContainer.renderRows();
            } else {
              this.matSnackbar.open(res.body[0].toString(), res.status, {
                duration: 2000,
              });
            }
          });
      }
    });
  }

  initializeGlobalSearch(): void {
    this.search$
      .pipe(
        debounceTime(400),
        filter(value => value.trim() !== '')
      )
      .subscribe(value => {
        this.onClick_Search(value);
      });
  }

  applyFilter(event: any): void {
    this.selection.clear();
    const filterValue = (event.target as HTMLInputElement).value.trim();
    this.dataSourceContainer.filter = filterValue.toLowerCase();

    if (filterValue === '') {
      this.search$.next('');
      this.initFilter();
      return;
    }

    // global search
    this.search$.next(filterValue);
  }

  refreshData(): void {
    this.search$.next('');
    this.initFilter();
    this.selection.clear();
  }

  clearFilter(): void {
    const allBiz = this.businessPartnerfilter[0];

    this.filterForm.patchValue({
      fromDate: new Date(),
      toDate: new Date(),
      containerStatusID: Criterial.allValue,
      broker: allBiz,
      bizPartner: allBiz,
    });

    this.filter.bizPartnerID = undefined;
    this.filter.brokerID = undefined;
    this.containerReport = [];
    this.initFilter();
  }

  // on click filter container
  onClick_Filter(): void {
    const pre = this.filterForm.value;

    this.filter.fromDate = this._dateFormatPipe.formatdate(pre.fromDate, 'yyyy-MM-dd');
    this.filter.toDate = this._dateFormatPipe.formatdate(pre.toDate, 'yyyy-MM-dd');
    this.filter.bizPartnerID = pre.bizPartner?.ID;
    this.filter.brokerID = pre.broker?.ID;
    this.filter.containerStatusID = pre.containerStatusID;


    this.isFiltering = true;
    this.loadContainerFiler(this.filter);
  }

  private loadContainerFiler(filter: CriterialFilter): void {
    this.dataSourceContainer.data = [];
    this.loading = true;

    this.containerService.getContainerFiler(filter).subscribe({
      next: res => {
        this.selection.clear();
        this.loading = false;

        if (res.status !== StatusCode.success || !res.body[0]) {
          this.pageLength = 0;
          return;
        }

        this.onExport_Container(filter);

        const { data, total } = res.body[0];
        this.pageLength = total ?? 0;

        const containers = (data as ContainerModel[]).map(el => {
          const con = el as ContainerModel;
          this.formatFilterContainerDates(con);
          con.bookingFile = con.booking?.CKSNFile ?? '';
          return con;
        });

        this.dataSourceContainer = new MatTableDataSource(containers);
      },
      error: err => {
        this.loading = false;
        console.error('getContainerFiler error', err);
      }
    });
  }

  private formatFilterContainerDates(con: ContainerModel): void {
    const fmt = (val: any) => this.datePip.formatdate(val, 'dd-MM-yy');
    const fmtDt = (val: any) => this.datePip.formatdate(val, 'dd-MMM-yyyy hh:mm aa');

    if (con.pickUpDate) con.pickUpDate = fmtDt(con.pickUpDate);
    if (con.deliveryDate) con.deliveryDate = fmtDt(con.deliveryDate);

    if (con.booking) {
      con.demDue = con.booking.demDue;
      con.booking.demDue = fmt(con.booking.demDue);
      con.booking.detDue = fmt(con.booking.detDue);

      if (con.booking.operationID && con.booking.operation) {
        const op = con.booking.operation;
        con['user'] =
          op.lastName.toUpperCase() + ' ' +
          op.firstName[0].toUpperCase() +
          op.firstName.slice(1).toLowerCase();
      }
    }

    if (con.emptyNotifyAgent) con.emptyNotifyAgent = fmt(con.emptyNotifyAgent);
    if (con.emptyReturn) con.emptyReturn = fmt(con.emptyReturn);
    if (con.agentPickUpEmpty) con.agentPickUpEmpty = fmt(con.agentPickUpEmpty);
  }

  paginatorEvent(event) {
    const pageIndex = event.pageIndex * event.pageSize;
    this.filter.pageIndex = pageIndex;
    this.filter.pageSize = event.pageSize;
    this.selection.clear();

    if (this.isFiltering) {
      this.loadContainerFiler(this.filter);
    } else {
      this.getListContainers(this.filter);
    }
  }

  getListContainers(filter: CriterialFilter): void {
    this.dataSourceContainer.data = [];
    this.loading = true;

    this.containerService.getListContainers(filter).subscribe({
      next: res => {
        this.loading = false;

        if (res.status !== StatusCode.success || !res.body?.length) return;

        const { data, total } = res.body[0];
        this.pageLength = total ?? 0;

        const containers = (data as ContainerModel[]).map(el => {
          this.formatSearchContainerDates(el);
          if (el.booking?.border) {
            el.booking.border.value = el.booking.border.value.toUpperCase();
          }
          el.bookingFile = el.booking?.CKSNFile ?? '';
          return el;
        });

        this.dataSourceContainer = new MatTableDataSource(containers);
      },
      error: err => {
        this.loading = false;
        console.error('Error loading containers:', err);
      }
    });
  }

  // get container by status
  getContainerByStatus(containerStatusID: number) {
    this.filter.containerStatusID = containerStatusID;

    if (this.isFiltering) {
      this.loadContainerFiler(this.filter);

    } else {
      this.getListContainers(this.filter);
    }
  }


  getPredata(): void {
    forkJoin({
      detDueWarning: this.predataService.getPreDefinedsByCriterial(Criterial.det_due_warning),
      multiDrop: this.predataService.getPreDefinedsByCriterial(Criterial.multiDropStatus),
      containerStatus: this.predataService.getPreDefinedsByCriterial(Criterial.containerStatus),
      borders: this.groupBorderService.getListGroupBorder(),
      fleetStatus: this.predataService.getPreDefinedsByCriterial(Criterial.fleetBizPartnerStatus),
      dieselStatus: this.predataService.getPreDefinedsByCriterial(Criterial.diesel_status),
      costStatus: this.predataService.getPreDefinedsByCriterial(Criterial.cost_status),
    }).subscribe(({ detDueWarning, multiDrop, containerStatus, borders, fleetStatus, dieselStatus, costStatus }) => {

      if (detDueWarning.status === StatusCode.success && detDueWarning.body.length) {
        this.det_due_warning_day = Number.parseInt(detDueWarning.body[0].value, 10);
      }

      if (multiDrop.status === StatusCode.success && multiDrop.body.length) {
        this.multiDropStatusTypeList = multiDrop.body;
      }

      if (containerStatus.status === StatusCode.success && containerStatus.body.length) {
        const sorted = [...containerStatus.body].sort(
          (a, b) => this.manualOrder.indexOf(a.ID) - this.manualOrder.indexOf(b.ID)
        );

        const allPre = new PreData();
        allPre.ID = Criterial.allValue;
        allPre.value = Criterial.all;
        this.containerStatuses = [allPre, ...sorted];
        this.filterForm.get('containerStatusID').setValue(allPre.ID);

        this.containerStatusList = containerStatus.body;
        this.containerStatusEditList = sorted.filter(s => s.ID !== this.canceledStatusID);
        this.selectStatus = this.containerStatusEditList[1];
        this.containerStatusFilterList = sorted;
        this.selectedStatuses.push(Criterial.containerStatus_Pending);
      }

      if (borders.status === StatusCode.success && borders.body.length) {
        this.borderList = borders.body as GroupBorderModel[];
        this.borderList.forEach(b => {
          b.borderType = b.borderType.filter(el => el.isActive === 1);
        });

        if (this.permission.isViewAll || this.permission.isDepartment) {
          const allBorder = new GroupBorderModel();
          allBorder.ID = Criterial.allValue;
          allBorder.name = Criterial.all;
          this.borderList.unshift(allBorder);
        }
      }

      if (fleetStatus.status === StatusCode.success && fleetStatus.body.length) {
        this.statusUpdateList = fleetStatus.body;
      }

      if (dieselStatus.status === StatusCode.success && dieselStatus.body.length) {
        this.dieselStatusList = dieselStatus.body;
      }

      if (costStatus.status === StatusCode.success && costStatus.body.length) {
        this.costStatusList = costStatus.body;
      }
    });
  }

  enableEdit: boolean = true;
  onDeliveryDate_change(date) {
    try {
      this.container.deliveryDate = new Date(date);
      //  console.log(date)
      if (date) {
        if (this.container.emptyReturn) {
          let emptyDate = new Date(
            this.datePip.transform(this.container.emptyReturn)
          );
          let deliveryDate = new Date(this.datePip.transform(date));
          if (deliveryDate.getTime() > emptyDate.getTime()) {
            this.enableEdit = false;
            this.matSnackbar.open(
              "Delivery Date must smaller then Empty Return",
              "invalid",
              { duration: 3000 }
            );
          } else {
            this.enableEdit = true;
          }
        }
      }
    } catch {
      // invalid date comparison — ignore
    }
  }

  onEmptyReturn_change(type, event) {
    let deliveryDate = new Date(
      this.datePip.transform(this.container.deliveryDate)
    );
    if (deliveryDate) {
      if (this.container.emptyReturn.getTime() < deliveryDate.getTime()) {
        this.matSnackbar.open(
          "Empty Return must greater then Delivery Date",
          "invalid",
          { duration: 3000 }
        );
        this.enableEdit = false;
      } else {
        this.enableEdit = true;
      }
    } else {
      this.matSnackbar.open("Invalid Delivery Date", "invalid", {
        duration: 3000,
      });
      this.container.emptyReturn = null;
    }
  }

  onEmptyNotifyAgent_change(type, event) {
    if (this.container.emptyReturn) {
      let emptyReturn = new Date(
        this.datePip.transform(this.container.emptyReturn)
      );
      let emptyNotifyAgent = new Date(
        this.datePip.transform(this.container.emptyNotifyAgent)
      );
      if (emptyReturn.getTime() > emptyNotifyAgent.getTime()) {
        this.matSnackbar.open(
          "Empty Notify Agent must greater then Empty Return Date",
          "invalid",
          { duration: 3000 }
        );
        this.enableEdit = false;
      } else {
        this.enableEdit = true;
      }
    } else {
      this.matSnackbar.open("Invalid Empty Date", "invalid", {
        duration: 3000,
      });
      this.container.emptyReturn = null;
      this.enableEdit = false;
    }
  }

  onEmptyAgentPickedUp_change(type, event) {
    if (this.container.emptyNotifyAgent) {
      let agentPickup = new Date(
        this.datePip.transform(this.container.agentPickUpEmpty)
      );
      let emptyNotifyAgent = new Date(
        this.datePip.transform(this.container.emptyNotifyAgent)
      );
      if (agentPickup.getTime() < emptyNotifyAgent.getTime()) {
        this.matSnackbar.open(
          "Empty Notify Agent must smaller then Agent picked up Date",
          "invalid",
          { duration: 3000 }
        );
        this.enableEdit = false;
      } else {
        this.enableEdit = true;
      }
    } else {
      this.matSnackbar.open("Invalid Empty Notify Agent Date", "invalid", {
        duration: 3000,
      });
      this.container.emptyReturn = null;
      this.enableEdit = false;
    }
  }

  updateAssetStatus(truckID: number, status: string) {
    this.assetService.updateAssetStatus(truckID, status).subscribe(res => {
      console.log(res?.status === false);

      if (res?.status === false) {
        this.matSnackbar.open('Failed to update truck status', 'Close', { duration: 4000 });
      }
    });
  }

  loadTruckData() {
    this.truckService.getAllTruck().subscribe((res) => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.truckList = res.body;
        this.filteredTruckEdit = res.body;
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
          console.log(`invalid filter truck ${error}`);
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

  onFilterPlateNo(event: KeyboardEvent) {
    const value = (event.target as HTMLInputElement).value;
    this.filteredTruckEdit = this.truckList.filter((truck) =>
      truck?.plateNo?.toLowerCase().includes(value?.toLowerCase())
    );
  }

  displayFnTruckFilter(truck: TruckModel) {
    return truck ? truck.plateNo : undefined;
  }

  onSelectionTruckChanged(event) {
    if (event.option.value) {
      this.truck = event.option.value;
      this.container.truck = this.truck;
      this.container.truckID = this.truck.ID;
    }
  }

  // onFilterDriver(name: String): UserModel[] { return this.driverList.filter(d => (d.firstName + d.lastName).toLowerCase().includes(name.toLowerCase()) == true) }
  // displayFnDriver(driver: UserModel) { return driver ? (driver.lastName + driver.firstName) : undefined }
  // onSelectionDriverChanged(event: MatAutocompleteSelectedEvent) {
  //   if (event.option.value) {
  //     this.driver = event.option.value as UserModel
  //     this.container.driver = this.driver
  //     this.container.driverID = this.driver.ID
  //   }
  // }

  /**
   *  load shipper , seller ,exporter , customer
   */
  // loadAllDriver() {
  //   this.userService.getListUserByPosition(Criterial.driver).subscribe(res => {
  //     // console.log(res)
  //     if (res.status == StatusCode.success && res.body.length > 0) {
  //       try {
  //         this.driverList = res.body
  //         this.filteredDriver = this.driverFrmControl.valueChanges.pipe(
  //           startWith(''),
  //           map(value => typeof value === 'string' ? value : value ? value.name : ''),
  //           map(name => name ? this.onFilterDriver(name) : this.driverList.slice())
  //         )
  //       } catch (error) {
  //         console.log(error)
  //       }
  //     }
  //   })
  // }

  loadBusinessPartners() {
    this.businessPartnerService.getAllBusinessPartners().subscribe((res) => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.businessPartnerList = res.body;
        this.filterBizPartnerEdit = res.body;

        this.filteredbusinessPartner = this.containerFormEditor
          .get("bizPartner")
          .valueChanges.pipe(
            startWith(""),
            map((value) =>
              typeof value === "string" ? value : value ? value.name : ""
            ),
            map((name) =>
              name
                ? this.onfilteredBusinessPartner(name)
                : this.businessPartnerList.slice()
            )
          );
      }
    });
  }

  onfilteredBusinessPartner(val: string): BusinessPartnerModel[] {
    return this.businessPartnerList.filter((biz) =>
      biz.name.toLowerCase().includes(val.toLowerCase())
    );
  }

  displayFnBusinessPartner(biz: BusinessPartnerModel) {
    return biz
      ? biz.company == null
        ? biz.name
        : biz.name + " (Company " + biz.company + ")"
      : undefined;
  }

  onSelectionBusinessPartnerChanged(event) {
    if (event.option.value) {
      this.bizPartner = event.option.value;
      this.container.bizpartner = this.bizPartner;
      this.container.bizPartnerID = this.bizPartner.ID;
    }
  }

  onLoadBusinessPartners() {
    this.businessPartnerService.getAllBusinessPartners().subscribe((res) => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        // console.log(res.body);
        this.businessPartnerfilter = res.body;
        let pre = new BusinessPartnerModel();
        pre.ID = Criterial.allValue;
        pre.name = Criterial.all;
        this.businessPartnerfilter.unshift(pre);

        this.filterBizPartner = this.filterForm
          .get("bizPartner")
          .valueChanges.pipe(
            startWith(""),
            map((value) =>
              typeof value === "string" ? value : value ? value.name : ""
            ),
            map((name) =>
              name
                ? this.filteredBusinessPartner(name)
                : this.businessPartnerfilter.slice()
            )
          );

        this.filteredBroker = this.filterForm.get("broker").valueChanges.pipe(
          startWith(""),
          map((value) =>
            typeof value === "string" ? value : value ? value.name : ""
          ),
          map((name) =>
            name
              ? this.filteredBusinessPartner(name)
              : this.businessPartnerfilter.slice()
          )
        );

        this.filterForm.get("bizPartner").setValue(pre);
        this.filterForm.get("broker").setValue(pre);
      }
    });
  }

  filteredBusinessPartner(val: string): BusinessPartnerModel[] {
    return this.businessPartnerfilter.filter((biz) =>
      biz.name.toLowerCase().includes(val.toLowerCase())
    );
  }

  onFilterBizPartner(event: KeyboardEvent) {
    const value = (event.target as HTMLInputElement).value;
    this.filterBizPartnerEdit = this.businessPartnerList.filter((biz) =>
      biz?.name?.toLowerCase().includes(value?.toLowerCase())
    );
  }

  displayFnBusinessPartnerFilter(biz: BusinessPartnerModel) {
    return biz ? biz.name : undefined;
  }

  isAllSelected() {
    const numSelected = this.selection.selected.length;
    const numRows = this.dataSourceContainer.filteredData.length;
    return numSelected === numRows;
  }

  masterToggle() {
    this.isAllSelected()
      ? this.selection.clear()
      : this.dataSourceContainer.data.forEach((row) => {
        this.selection.select(row);
      });
  }

  emailText: string;
  emailTo: string;
  emailSubject: string;
  emptyDepo: string;
  emailReference: any[] = [];

  onClick_OpenMailDialog() {
    this.emailReference = [];
    if (this.selection.selected.length > 0) {
      let isEqual = true;
      // check if user select the cotainer in the file

      this.selection.selected.forEach((row) => {
        if (
          this.selection.selected[0].booking.CKSNFile != row.booking.CKSNFile
        ) {
          isEqual = false;
          return;
        }
      });

      if (isEqual == true) {
        let containerDescription = "";
        let nullDepo = null;
        this.emailTo = this.selection.selected[0].booking.businessPartner
          ? this.selection.selected[0].booking.businessPartner.email
          : null;

        if (this.emailTo == null) {
          this.matSnackbar.open("The agent email is not defined", "invalid", {
            duration: 2000,
          });
        } else {
          this.selection.selected.forEach((row) => {
            if (row.emptyDepo == undefined) {
              nullDepo =
                "File : " +
                row.booking.CKSNFile +
                " container no : " +
                row.containerNo;
            }
            this.emailReference.push({ containerID: row.ID });
            containerDescription =
              containerDescription +
              "\t\tContainer No: " +
              row.containerNo +
              " Container Size: " +
              row.containerSize +
              ", Empty Depo: " +
              row.emptyDepo +
              "\n";
          });

          let isNullEmptyDepo: any;
          let listEmptyDepo: ContainerModel[] = this.selection.selected.filter(
            (res) => res.emptyDepo == null || res.emptyDepo == undefined
          ); //|| res.emptyDepo == ''
          let descritpionErr = "";

          listEmptyDepo.forEach((element) => {
            descritpionErr = element.containerNo + "\n";
            ComponentUtilities.showNotification(
              "Empty Depo is not defined (" +
              nullDepo +
              ") in container no " +
              descritpionErr,
              Criterial.dangerNotify
            );
            isNullEmptyDepo = true;
          });
          if (isNullEmptyDepo == true) {
            return;
          }

          this.emailText =
            "The below containers are already return back to you \n" +
            containerDescription;

          $("#myModalEmail").modal("toggle");
        }
      } else {
        this.matSnackbar.open(
          "You can't select container with different file number",
          "invalid",
          { duration: 2000 }
        );
      }
    } else {
      this.matSnackbar.open("Please select container", "invalid", {
        duration: 2000,
      });
    }
  }

  // onSendEmail
  onClick_SendEmail() {
    let emailModel = new EmailModel();
    try {
      emailModel.to = [this.emailTo];
      emailModel.text = [this.emailText];
      emailModel.subject = this.emailSubject;
      emailModel.byUser = Number(this.session.getUID());
      emailModel.reference = JSON.stringify(this.emailReference);
      if (emailModel.subject === undefined) {
        this.matSnackbar.open("Subject Required", "required", { duration: 2000 });
        return;
      }
    } catch {
      this.matSnackbar.open("Somthing wrong", "Failed", { duration: 2000 });
      return;
    }

    this.mailService.sendMail(emailModel).subscribe((res) => {
      if (res.status == StatusCode.success) {
        let notifyDate = new Date(res.body[0]);
        this.emailReference.forEach((ele) => {
          if (ele.containerID) {
            this.containerService
              .saveContainer({
                ID: ele.containerID,
                emptyNotifyAgent: notifyDate,
              })
              .subscribe((res) => {
                //  console.log(res)
                if (res.status == StatusCode.success) {
                  this.matSnackbar.open(
                    "Update container notify date  ",
                    res.status,
                    { duration: 2000 }
                  );
                } else {
                  this.matSnackbar.open(
                    "Update container notify date  ",
                    res.status,
                    { duration: 2000 }
                  );
                }
              });
          }
          this.dataSourceContainer.data.find(
            (fil) => fil.ID == Number(ele.containerID)
          ).emptyNotifyAgent = this.datePip.transform(notifyDate);
          this.tblContainer.renderRows();
        });

        $("#myModalEmail").modal("toggle");
      }
      this.matSnackbar.open("Email sent", res.status, { duration: 2000 });
    });
  }

  multiDeliverys: MultipleDelivery[] = [];
  refCon: any;
  onClickContainerDetail(container: ContainerModel) {
    // this.dialog.open(ContainerDetailComponent, {
    //   width: '100%',
    //   height: '95vh',
    //   disableClose: false,
    //   data: {
    //     message: "Are you sure to create new Billing",
    //     title: "Container Details",
    //     container: container
    //   }
    // });

    this.getListOfCostServiceItem();
    this.container = container;
    // this.containerNo = container.containerNo;

    // console.log(this.container);

    // Reset to avoid showing old data
    // this.containerCostData = new ContainerCostModel();

    $("#multiDropDialog").modal("toggle");

    // this.containerService.getContainerByID(container.ID).subscribe((res) => {
    //   console.log(res)
    //   if (res.status == StatusCode.success && res.body[0]) {
    //     // Use existing cost data or create new instance
    //     this.containerCostData = res.body[0].cost || new ContainerCostModel();
    //   }
    // });

    this.costService.getCostByContainerID(this.container.ID).subscribe({
      next: (res) => {
        this.isLoading = false;
        if (res.status === StatusCode.success && res.body.length > 0 && res.body[0] != null) {
          this.costRequest = res.body[0] as ContainerCostModel;
        }
      },
      error: () => {
        this.isLoading = false;
        this.matSnackbar.open('Failed to load cost data', 'Close');
      }
    });

    this.dieselService.getDieselByContainerID(container.ID).subscribe(res => {
      if (res.status == StatusCode.success) {
        this.containerDieselData = res.body || [];
      }
    });
  }

  editDeliveryDate: any;
  startEditMultiDelivery(key) {
    this.editCacheMultiDelivery[key].edit = true;
    this.editDeliveryDate = this.editCacheMultiDelivery[key].data.deliveryDate;
    //this.editCacheMultiDelivery[key].data.deliveryDate = this._dateFormatPipe.formatdate(this.editCacheMultiDelivery[key].data.deliveryDate,"ddMM-yyyy")
    // this.multiDeliverys[key].deliveryDate = this._dateFormatPipe.formatdate(this.editCacheMultiDelivery[key].deliveryDate,"dd-MM-yyyy")
  }

  onClick_saveEditMultiDelivery(key) {
    const index = this.multiDeliverys.findIndex((item) => item.key == key);
    this.container.multiDelivery[index] = this.editCacheMultiDelivery[key].data;
    this.container.multiDelivery[index].deliveryStatus =
      this.multiDropStatusTypeList.find(
        (ele) => ele.ID == this.container.multiDelivery[index].deliveryStatusID
      );
    this.editCacheMultiDelivery[key].edit = false;
    //this.editCacheMultiDelivery[key].data.deliveryDate = this._dateFormatPipe.formatdate(this.editCacheMultiDelivery[key].data.deliveryDate,"dd-MM-yyyy")
  }

  onClick_cancelEditMultiDelivery(key) {
    const index = this.multiDeliverys.findIndex((item) => item.key == key);
    this.container.multiDelivery[index] = this.editCacheMultiDelivery[key].data;
    this.editCacheMultiDelivery[key].edit = false;
  }

  updateEditCacheMultiDelivery(mKey): void {
    this.container.multiDelivery.forEach((item) => {
      if (!this.editCacheMultiDelivery[item.key]) {
        this.editCacheMultiDelivery[item.key] = {
          edit: false,
          data: item,
        };
      }
    });

  }

  onClick_deleteMultiDelivery(row: MultipleDelivery) {
    this.multiDeliverys.splice(this.multiDeliverys.indexOf(row), 1);
    this.container.multiDelivery.filter((res) => {
      if (res.ID == undefined) {
        this.container.multiDelivery.splice(
          this.container.multiDelivery.indexOf(row),
          1
        );
      } else {
        row.isActive = 0;
        if (res.key == row.key) {
          res.isActive = 0;
        }
      }
    });
  }

  onClick_savePostMultiDrop() {
    this.containerService
      .saveMultiDrop(this.container.multiDelivery)
      .subscribe((res) => {
        if (res.status == StatusCode.success) {
          // ComponentUtilities.showNotification("Saved Multi Delivery", Criterial.primaryNotify)
          this.matSnackbar.open("Saved Multi Delivery", res.status, {
            duration: 3000,
          });

          // ================Close dialog model==============
          $("#multiDropDialog").modal("toggle");
        } else {
          // ComponentUtilities.showNotification("Multi Delivery Save failed", Criterial.warningNotify)
          this.matSnackbar.open("Multi Delivery Save failed", res.status, {
            duration: 3000,
          });
        }
      });
  }

  openModal() {
    $("#importDropDialog").modal("toggle");
    // this.eventBus.cast("app:modelopen", "1");
  }

  /** On filter CKSNFile or container by name */
  onClick_Search(criterial: string): void {
    this.filter.criterial = criterial.trim();
    this.isSearching = true;
    this.dataSourceContainer.data = [];
    this.pageLength = 0;
    this.selection.clear();

    this.containerService.getContainerByName(this.filter).subscribe({
      next: res => {
        this.isSearching = false;

        if (res.status !== StatusCode.success || !res.body?.length) {
          this.pageLength = 0;
          return;
        }

        const containers = (res.body as ContainerModel[]).map(el => {
          this.formatSearchContainerDates(el);
          el.bookingFile = el.booking?.CKSNFile ?? '';
          return el;
        });

        this.pageLength = containers.length;
        this.dataSourceContainer = new MatTableDataSource(containers);
      },
      error: err => {
        this.isSearching = false;
        console.error('Error searching containers:', err);
      }
    });
  }

  private formatSearchContainerDates(con: ContainerModel): void {
    const fmt = (val: any) => this.datePip.formatdate(val, 'dd-MM-yy');

    if (con.booking) {
      con.demDue = con.booking.demDue;
      con.booking.demDue = fmt(con.booking.demDue);
      con.booking.detDue = fmt(con.booking.detDue);

      if (con.booking.operationID && con.booking.operation) {
        const op = con.booking.operation;
        con['user'] =
          op.lastName.toUpperCase() + ' ' +
          op.firstName[0].toUpperCase() +
          op.firstName.slice(1).toLowerCase();
      }
    }

    if (con.emptyNotifyAgent) con.emptyNotifyAgent = fmt(con.emptyNotifyAgent);
    if (con.emptyReturn) con.emptyReturn = fmt(con.emptyReturn);
    if (con.agentPickUpEmpty) con.agentPickUpEmpty = fmt(con.agentPickUpEmpty);
  }

  // filter and export container
  onExport_Container(filter: CriterialFilter) {
    this.containerService.getExportContainer(filter).subscribe((res) => {
      this.containerReport = [];
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.containerReport = res.body;
      }
    });
  }

  onClick_export() {
    let data = this.containerReport;
    let fileNameReport = "Container_Report";

    const ws: XLSX.WorkSheet = XLSX.utils.json_to_sheet(data);
    /* generate workbook and add the worksheet */
    const wb: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Sheet1");
    /* save to file */
    let fileName =
      fileNameReport + " " + this._dateFormatPipe.transform(new Date());
    XLSX.writeFile(wb, fileName + ".xlsx");
  }

  // update container status by using checkbox
  async onClick_updateStatus() {
    let title = "Are you sure to " + this.selectStatus.value + " ?";
    let text = "You won't be able to revert this " + this.selection.selected.length + " containers!";
    const result = await swal({
      title: title,
      text: text,
      type: "warning",
      showCancelButton: true,
      confirmButtonClass: "btn btn-info",
      cancelButtonClass: "btn btn-default",
      confirmButtonText: "Yes",
      buttonsStyling: false,
    });

    if (result.value) {
      let newDate = this.datePip.formatdate(new Date(), "yyyy-MM-dd hh:mm aa");
      const updatePromises = this.selection.selected.map(async (con) => {
        con.modify_date = newDate;
        con.modify_by = this.user.ID;
        con.containerStatus = this.selectStatus;
        con.containerStatusID = this.selectStatus.ID;

        if (
          con.containerStatusID == this.canceledStatusID ||
          con.containerStatusID == this.rejectStatusID
        ) {
          con.isActive = 0;
        }

        if (con.containerStatusID === this.doneStatusID && con.plateNumber && con.truckID) {
          this.updateAssetStatus(con.truckID, Criterial.asset_status_available);
        }

        this.containerService
          .onUpdateStatusContainer(con)
          .subscribe(
            (res) => {
              if (res.status === StatusCode.success) {
                this.matSnackbar.open(res.status, res.status, { duration: 3000 });
              } else {
                this.matSnackbar.open(res.body[0].toString(), res.status, { duration: 4000 });
              }
            },
            () => {
              this.matSnackbar.open("Update failed", "Error", { duration: 4000 });
            }
          );
      });

      await Promise.all(updatePromises);

      // this.initFilter();
      this.selection.clear();
    }
  }

  toggleSort() {
    this.sortDirection = this.sortDirection === "asc" ? "desc" : "asc";
  }

  onMenuClosed() {
    this.sortDirection = "desc";
  }

  // Method to check if a column is visible
  isColumnDisplayed(column: string): boolean {
    return this.displayedColumns.includes(column);
  }

  onClick_Details(id: number) {
    this.router.navigate(["/fleet-form", id]);
  }

  // Fleet Container Detail (DIESEL tab)
  isLoading = false;

  // Store original values for cancel functionality
  get sumTotal(): number {
    return this.dataSource.reduce(
      (acc, row) =>
        acc + ((Number(row.litter) || 0) + (Number(row.extraLitter) || 0)),
      0
    );
  }

  addNewItem() {
    // if (this.containerDieselData.calculatedTotalLitter > 0) {
    const newItem = new ContainerDieselModel();
    // Copy properties from input form
    Object.assign(newItem, this.containerDieselData);

    // Add additional properties needed for the table
    (newItem as any).no = this.dataSource.length + 1;
    (newItem as any).createdDate = new Date();
    (newItem as any).editing = false;

    this.dataSource.push(newItem);

    // Reset the input model
    // this.containerDieselData = new ContainerDieselModel();
    // } else {
    //   // Provide user feedback (e.g., a MatSnackBar notification)
    //   console.warn("Please enter a litter amount before adding.");
    // }
  }

  onEditItem(row: any) {
    if (!row._backup) {
      row._backup = { ...row };
    }
    row.editing = true;
  }

  onEnterKey(row: any) {
    this.saveItem(row);
  }

  saveItem(row: any) {
    row.totalLitter =
      (Number(row.litter) || 0) + (Number(row.extraLitter) || 0);
    row.editing = false;
    if (row._backup) {
      delete row._backup;
    }
    this.matSnackbar.open("Item updated", "Close", { duration: 2000 });
  }

  cancelEdit(row: any) {
    if (row._backup) {
      Object.assign(row, row._backup);
      delete row._backup;
    }
    row.editing = false;
  }

  updateItemById(id: number) {
    const row = this.dataSource.find((r) => r.ID === id);
    if (row) {
      this.onEditItem(row);
    }
  }

  removeItemById(row: any) {
    this.dataSource = this.dataSource.filter((r) => r !== row);
    this.matSnackbar.open("Remove success", "close", { duration: 2000 });
  }

  getTotalLitter(): number {
    return this.dataSource.reduce((sum, row) => {
      const litter = row.litter || 0;
      const extraLitter = row.extraLitter || 0;
      return sum + litter + extraLitter;
    }, 0);
  }

  onClickSave_FLEET() {
    // console.log("Data save to backend API:", this.container);
  }

  onClickCancel_FLEET() {
    this.container = new ContainerModel();
    // console.log("data reset");
  }

  // Diesel Information
  initForm() {
    let ckfile = new FormControl('', { validators: Validators.compose([Validators.required]) })
    this.dieselDetailForm = this.formBuilder.group(
      {
        CKSNFile: ckfile,
        fileEdit: ckfile,
        location: new FormControl(),
        locationEdit: new FormControl(),
        litter: new FormControl(),
        extraLitter: new FormControl(),
        unitPrice: new FormControl(),
        remark: new FormControl(),
        date: new FormControl()
      }
    );

  }

  loadBookingFile() {
    let filter = new CriterialFilter();
    let fromDate = new Date();
    fromDate.setDate(fromDate.getDate() - 30);
    filter.fromDate = this.datePip.formatdate(fromDate, "yyyy-MM-dd");
    let toDate = new Date();
    toDate.setDate(toDate.getDate() + 1) // to the next day
    filter.toDate = this.datePip.formatdate(toDate, "yyyy-MM-dd");
    filter.isViewAll = this.permission.isViewAll;
    filter.isDepartment = this.permission.isDepartment;
    filter.operationID = this.user.ID;
    filter.groupID = this.user.group.ID;
    filter.departmentID = this.user.group.departmentID;
    this.bookingService.getNewBooking(filter).subscribe(res => {
      this.cksnfileList = [];
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.cksnfileList = res.body;
        if (this.fileSelected) {
          this.filterCKSNFile = this.dieselDetailForm.get('CKSNFile').valueChanges.pipe(
            startWith(''),
            map(value => typeof value === 'string' ? value : value ? value.name : ''),
            map(name => name ? this.onFilterCKSNFile(name) : this.cksnfileList.slice())
          )
        } else {
          this.filterCKSNFile = this.dieselDetailForm.get('fileEdit').valueChanges.pipe(
            startWith(''),
            map(value => typeof value === 'string' ? value : value ? value.name : ''),
            map(name => name ? this.onFilterCKSNFile(name) : this.cksnfileList.slice())
          )
        }
      }
    })
  }

  onFilterCKSNFile(val: string): BookingModel[] { return this.cksnfileList.filter(tem => tem.CKSNFile.toLowerCase().includes(val.toLowerCase())) }

  displayFnCKSNFile(cksnfile: BookingModel) { return cksnfile?.CKSNFile }

  onLoadPreData() {
    this.dieselLocationService.getAllDieselLocationList().subscribe(res => {
      if (res.status == StatusCode.success) {
        this.dieselLocationList = res.body;
        if (this.fileSelected) {
          this.filterDieselLocation = this.dieselDetailForm.get('location').valueChanges.pipe(
            startWith(''),
            map(value => typeof value === 'string' ? value : value ? value.name : ''),
            map(name => name ? this.onFilterDieselLocation(name) : this.dieselLocationList.slice())
          )
        } else {
          this.filterDieselLocation = this.dieselDetailForm.get('locationEdit').valueChanges.pipe(
            startWith(''),
            map(value => typeof value === 'string' ? value : value ? value.name : ''),
            map(name => name ? this.onFilterDieselLocation(name) : this.dieselLocationList.slice())
          )
        }
      }
    })
  }

  onFilterDieselLocation(val: string): DieselLocationModel[] { return this.dieselLocationList.filter(el => el.location.toLowerCase().includes(val.toLowerCase())) }

  displayDieselLocation(location: DieselLocationModel) { return location?.location }

  onSelectionFileChanged(event: any, row: ContainerDieselModel) {
    if (event.option.value) {
      let booking = event.option.value as BookingModel;
      row.CKSNFile = booking.CKSNFile;
      row.bookingID = booking.ID;
      row.booking = booking;
    }
  }

  onSelectLocationChanged(event: any, row: ContainerDieselModel) {
    if (event.option.value) {
      let dieselLocation = event.option.value as DieselLocationModel;
      row.locationID = dieselLocation.ID;
      row.dieselLocation = dieselLocation;
    }
  }

  addNewDiesel() {
    const formValues = this.dieselDetailForm.value;
    if (!formValues.CKSNFile) {
      this.matSnackbar.open("Please select File#", "Close");
      return;
    }

    let bookingID: number;
    let diesel = new ContainerDieselModel();
    formValues.CKSNFile == undefined ? undefined : bookingID = formValues.CKSNFile.ID;
    diesel.CKSNFile = formValues.CKSNFile == undefined ? '' : formValues.CKSNFile.CKSNFile;
    diesel.booking = formValues.CKSNFile;
    diesel.bookingID = bookingID;
    diesel.containerID = this.container.ID;
    diesel.locationID = formValues.location.ID;
    diesel.dieselLocation = formValues.location;
    diesel.litter = formValues.litter;
    diesel.extraLitter = formValues.extraLitter;
    diesel.remark = formValues.remark;
    diesel.date = formValues.date;

    let isExist = this.containerDieselData.filter(res => res.bookingID == bookingID && res.isActive == true);
    if (isExist.length > 0) {
      this.matSnackbar.open("This File# is already exist.", "Close", {
        duration: 3000,
      });
      return;
    }

    this.containerDieselData.push(diesel);
    this.matSnackbar.open("success", "Close", {
      duration: 3000,
    });
    this.dieselDetailForm.reset();
  }

  rowSelected = new ContainerDieselModel();
  onEditEven(row: ContainerDieselModel) {
    if (this.isSave) {
      this.isSave = false;
      this.fileSelected = false;
      // this.loadBookingFile();
      row.date = this.datePip.formatdate(row.date, 'yyyy-MM-ddThh:mm');

      if (this.rowSelected == undefined) {
        this.rowSelected = row;
      }

      if (this.rowSelected == row) {
        this.rowSelected.editing = true;
      }
      else {
        this.rowSelected.editing = false;
        row.editing = true;
        this.rowSelected = row;
      }
    }
  }

  async onEnter(row: ContainerDieselModel) {
    if (this.rowSelected == undefined) {
      this.rowSelected = row;
    }
    this.isSave = true;
    this.fileSelected = true;
    if (this.rowSelected == row) {
      this.rowSelected.editing = true;
      row.editing = false;
      this.rowSelected = row;
    }
    else {
      this.rowSelected.editing = false;
    }

    // this.getTotalLiters();
  }

  onCellClick(row: ContainerDieselModel) {
    this.containerDieselData.filter(el => {
      if (el != row) {
        this.isSave = true;
        el.editing = false;
      }
    })
  }

  onClick_delete(row: ContainerDieselModel) {
    let indexArray = this.containerDieselData.indexOf(row)
    if (this.containerDieselData[indexArray].ID == undefined) {
      this.containerDieselData.splice(indexArray, 1)
      this.matSnackbar.open("Deleted", "success", {
        duration: 4000,
      });
    }
    else {
      swal({
        title: "Are you sure to delete?",
        html: "You won't be able to revert this!",
        type: 'warning',
        showCancelButton: true,
        confirmButtonClass: 'btn btn-info',
        cancelButtonClass: 'btn btn-default',
        confirmButtonText: 'Yes',
        buttonsStyling: false
      }).then((result) => {
        if (result.value) {
          this.dieselService.deleteDieselByID(row.ID).subscribe(res => {
            this.isSaving = false;
            if (res.status == StatusCode.success) {
              this.containerDieselData[indexArray].isActive = false;
              this.containerDieselData = this.containerDieselData.filter(res => res.isActive == true);
              this.matSnackbar.open("Diesel has been deleted", res.status, {
                duration: 4000,
              });
            } else {
              // console.log(res.body);
            }
          })
        }
      });
    }
  }

  getTotalLiters(): number {
    return this.containerDieselData.reduce((total, item) => {
      return total + (item.litter || 0) + (item.extraLitter || 0);
    }, 0);
  }

  onClickSave_Diesel() {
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
        const savePromise = this.containerDieselData.map(diesel => {
          return new Promise<void>((resolve) => {
            try {
              if (!diesel.statusID) {
                const dieselStatus = this.dieselStatusList.find(
                  s => s.value.toLowerCase().includes(Criterial.dieselPendingStatus.toLowerCase())
                );
                diesel.statusID = dieselStatus.ID;
                diesel.status = dieselStatus;
              }
            } catch {
              this.matSnackbar.open("Update failed", "Close");
              resolve();
              return;
            }

            this.dieselService.saveContainerDiesel(diesel).subscribe(
              res => {
                this.isSaving = false;
                if (res.status === StatusCode.success) { }
                resolve();
              },
              () => {
                this.isSaving = false;
                this.matSnackbar.open("Update failed", "Close");
                resolve();
              }
            );
          });
        })

        Promise.all(savePromise).then(async () => {
          this.matSnackbar.open("Success", "Success", {
            duration: 3000,
          });
        });
      }
    })
  }

  // Edit mode methods for inline editing
  onEditClick() {
    this.isEditMode = true;

    this.containerFormEditor.patchValue({
      bizPartner: this.container.bizpartner,
      truck: this.container.truck,
      driverTel: this.container.driverTel,
      trailerNo: this.container.trailerNo
    });
  }

  onSaveClick() {
    if (this.container) {

      const formValues = this.containerFormEditor.value;
      this.container.bizpartner = formValues.bizPartner;
      this.container.bizPartnerID = formValues.bizPartner?.ID;
      this.container.truck = formValues.truck;
      this.container.truckID = formValues.truck?.ID;
      this.container.driverTel = formValues.driverTel;
      this.container.trailerNo = formValues.trailerNo;

      this.containerService.saveTheContainer(this.container).subscribe((res) => {
        if (res.status == StatusCode.success) {
          this.matSnackbar.open("Container updated successfully", "Success", {
            duration: 3000,
          });
          this.isEditMode = false;
          // Refresh the data
          this.initFilter();
        } else {
          this.matSnackbar.open("Failed to update container", "Error", {
            duration: 3000,
          });
        }
      });
    }
  }

  onCancelClick() {
    this.isEditMode = false;
    this.containerFormEditor.reset();
    // Optionally reload the container data to revert changes
    if (this.container && this.container.ID) {
      this.containerService.getContainerByID(this.container.ID).subscribe((res) => {
        if (res.status == StatusCode.success && res.body.length > 0) {
          this.container = res.body[0];
        }
      });
    }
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
        this.containerService.saveTheContainer(this.container).subscribe((res) => {
          if (res.status == StatusCode.success) {
            this.matSnackbar.open("Container updated successfully", "Success", {
              duration: 3000,
            });
          }
          else {
            this.matSnackbar.open("Failed to update container", "Error", {
              duration: 3000,
            });
          }
          this.isSaving = false;
        });
      }
      else {
        this.matSnackbar.open("Failed to save fleet", "Close", {
          duration: 3000,
        });
      }
    });
  }

  statusClassMap: Record<number, string> = {
    [this.pendingStatusID]: 'badge-pending',
    [this.receivedStatusID]: 'badge-received',
    [this.rejectStatusID]: 'badge-reject',
    [this.checkingStatusID]: 'badge-checking',
    [this.confirmedStatusID]: 'badge-confirmed',
    [this.canceledStatusID]: 'badge-canceled',
    [this.doneStatusID]: 'badge-done'
  };

  getContainerByPort(border: any) {
    const id: number = border?.predataID;
    if (id == null) return;

    const idx = this.selectedPortIDs.indexOf(id);
    if (idx === -1) {
      this.selectedPortIDs.push(id);
    } else {
      this.selectedPortIDs.splice(idx, 1);
    }

    this.filter.selectedPortIDs = [...this.selectedPortIDs];
    this.filter.pageIndex = 0;
    this.getListContainers(this.filter);
  }

  isPortSelected(border: any): boolean {
    return this.selectedPortIDs.includes(border?.predataID);
  }

  clearPortFilter(): void {
    this.selectedPortIDs = [];
    this.filter.selectedPortIDs = [];
    this.filter.pageIndex = 0;
    this.getListContainers(this.filter);
  }

  isAllPortsSelected(): boolean {
    return this.groupBorderList.length > 0 &&
      this.selectedPortIDs.length === this.groupBorderList.length;
  }

  toggleSelectAllPorts(): void {
    this.selectedPortIDs = this.isAllPortsSelected()
      ? []
      : this.groupBorderList.map(b => b.predataID);

    this.filter.selectedPortIDs = [...this.selectedPortIDs];
    this.filter.pageIndex = 0;
    this.getListContainers(this.filter);
  }

}
