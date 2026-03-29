import { Component, OnInit, OnDestroy, ViewChild, NgZone, ElementRef, Input, HostListener } from '@angular/core';
import { CdkTextareaAutosize } from '@angular/cdk/text-field';
import { take, startWith, map, takeUntil } from 'rxjs/operators';
import { FormGroup, FormControl, Validators } from '@angular/forms';
import { Observable, Subject } from 'rxjs';
import { MatSnackBar } from '@angular/material/snack-bar';
import { BookingModel } from '../../../model/booking.model';
import { CustomerModel } from '../../../model/customer.model';
import { PreData } from '../../../model/pre.data';
import { BusinessPartnerModel } from '../../../model/businesspartner.model';
import { CarrierModel } from '../../../model/carrier.model';
import { UserModel } from '../../../model/user.model';
import { PortModel } from '../../../model/port.model';
import { CustomerService } from '../../../services/customer/customer.service';
import { BusinessPartnerService } from '../../../services/business/business-partner.service';
import { CarrierService } from '../../../services/carrier/carrier.service';
import { PredataService } from '../../../services/predata/predata.service';
import { PortService } from '../../../services/port/port.service';
import { BookingService } from '../../../services/booking/booking.service';
import { DateFormatPipe } from '../../../utilities/DateFormatPipe';
import { ActivatedRoute, Router } from '@angular/router';
import { StatusCode } from '../../../utilities/StatusCode';
import { BookingModelRequest } from '../../../model/request/booking.request';
import { Criterial } from '../../../services/predata/criterial';
import { ContainerModel } from '../../../model/container.model';
import { ComponentUtilities } from '../../../utilities/componentUtilities';
import { NgxPicaService, NgxPicaErrorInterface } from 'ngx-pica';
import { DocumentModel } from '../../../model/document.model';
import { DocumentService } from '../../../services/document/documen.service';
import { BaseComponent } from '../../baseComponent';
import { Api } from '../../../utilities/api';
import { TruckModel } from '../../../model/truck.model';
import { ContainerService } from '../../../services/container/container.service';
import { CustomerComponent } from '../../customer/customer-component/customer.tag';
import { PrintPageComponentService } from '../../print-page-component/print-page-component';
import { BillingModuleRequest } from 'src/app/model/billing.model';
import { BillingTagComponent } from '../../billing/billing-tag/billing-tag.component';
import { Permission } from 'src/app/model/permission.model';
import { MatDialog } from '@angular/material/dialog';
import { BillingTypeDialogComponent } from '../../billing/billing-form/billing-type-dialog/billing-type-dialog.component';
import { ExchangeRateService } from 'src/app/services/exchange_rate/exchange_rate.service';
import { BillingService } from 'src/app/services/billing/billing.service';
import { BillingPrintPageService } from '../../print-page-component/billing-print-page';
import { SubCustomerModel } from 'src/app/model/sub_customer.model';
import { Clipboard } from '@angular/cdk/clipboard';
import swal from 'sweetalert2';
import { DutyTaxModel } from 'src/app/model/duty_tax.model';
import { DutyTaxService } from 'src/app/services/duty_tax/duty_tax.service';
import { DutyTaxRateService } from 'src/app/services/duty_tax/duty_tax_rate.service';
import { DepartmentModel } from 'src/app/model/department.model';
import { MandatoryCustomerModel } from 'src/app/model/mandatory_customer.model';
import { AlertService } from 'src/app/shared/alert/alert.service';

declare const $: any;
declare const L: any;

@Component({
  selector: 'app-booking-form',
  templateUrl: './booking-form.component.html',
  styleUrls: ['./booking-form.component.scss'],
})
export class BookingFormComponent extends BaseComponent implements OnInit, OnDestroy {
  @ViewChild('autosize', { static: false }) autosize: CdkTextareaAutosize;
  @ViewChild('viewCustomer', { static: false }) viewCustomer: CustomerComponent
  @ViewChild('viewExpShSel', { static: false }) viewExpShSel: CustomerComponent
  @ViewChild('viewNotifyParty', { static: false }) viewNotifyParty: CustomerComponent
  @ViewChild('viewConsignee', { static: false }) viewConsignee: CustomerComponent
  @ViewChild('viewBilling', { static: false }) viewBilling: BillingTagComponent

  booking: BookingModel
  cksnFileFormat: any
  bookingDetailForm: FormGroup
  businessPartnerList: BusinessPartnerModel[]
  filteredbusinessPartner: Observable<BusinessPartnerModel[]>
  carrierList: CarrierModel[]
  filteredCarrier: Observable<CarrierModel[]>
  brokerList: BusinessPartnerModel[]
  filteredBroker: Observable<BusinessPartnerModel[]>
  filteredBroker2: Observable<BusinessPartnerModel[]>
  operationList: UserModel[]
  truckList: TruckModel[]
  filteredTruck: Observable<TruckModel[]>
  filteredPOL: Observable<PortModel[]>
  POLList: PortModel[]
  filteredPOD: Observable<PortModel[]>
  PODList: PortModel[]
  distinationList: PreData[]

  subShipper: SubCustomerModel[] = []
  subConsignee: SubCustomerModel[] = []
  subNotify: SubCustomerModel[] = []
  filteredShipper: Observable<CustomerModel[]>
  filteredNotify: Observable<CustomerModel[]>
  filteredConsignee: Observable<CustomerModel[]>
  subcustomers: CustomerModel[] = []
  subshipper = "";
  subnotify = "";
  subconsignee = "";

  borderList: PreData[]
  modeList: PreData[]
  incotermList: PreData[];
  permitByList: BusinessPartnerModel[] = [];
  bookingStatusList: PreData[];
  cksnFileExtFormatList: PreData[] = [];

  isBilling: boolean = false;
  isDisabled: boolean = false;
  truck: TruckModel;
  businessPartner: BusinessPartnerModel;

  quantityUnitTypeID: number;
  quantityUnitTypeList: PreData[];
  containerSizeList: PreData[];
  gwUnitTypeList: PreData[];
  gwUnitTypeID: number;
  gw: number;

  cbmUnitTypeList: PreData[];
  cbmUnitTypeID: number;
  cbm: number;

  pickupDate: any
  conDeliveryDate: any
  containerNo: string
  containerSize: string
  quantity: number
  dem_due_warning_day: number
  det_due_warning_day: number
  limit_file_upload: number = 0
  selectedTab: number = 0

  CKSNFile: any;
  isClone: boolean = false;
  billingPermission: Permission
  isEdit = "0";
  isSaving = false;
  showCopy = false;
  user: UserModel;
  department: DepartmentModel;

  @ViewChild('fileUpload', { static: false })
  fileUpload: ElementRef

  documents: DocumentModel[] = []
  invisbleImageLoading = true;

  @Input()
  multiple

  editCache = {};
  editCacheMultiDelivery: any = {};
  isEditingStatus = false;

  contactName: string = 'N/A';
  phoneContact: string = '0';
  deliveryAddress: string = 'Add';
  multipleDeliverDate: Date | null = null;
  emptyDepo: string;

  fileSource: string;
  fileSourceExt: string;
  fileSourceName: string;
  viewType: string;

  private readonly destroy$ = new Subject<void>();
  groupContainerControl: FormGroup;

  // billing
  showDeliveryPlaceList: PreData[] = [];
  showInvoiceBillingList: PreData[] = [];
  mandatoryData: MandatoryCustomerModel[] = [];
  isCustomerMaersk: MandatoryCustomerModel[] = [];
  billingFormatList: PreData[] = [];
  isTruckingFormat: boolean = false;
  module = "Billing";
  billingFormat = "billingFormat";

  billingStatusDraftID = Criterial.billing_status_draft
  billingStatusRejecttID = Criterial.billing_status_reject
  billingStatusSubmitID = Criterial.billing_status_submitted
  billingStatusApproveID = Criterial.billing_status_approved
  billingStatusCompleteID = Criterial.billing_status_completed
  exchangeRate: number
  billingStatus: any

  // ── Location / Map ────────────────────────────────────────────
  newLatitude: number = null;
  newLongitude: number = null;
  isLocating: boolean = false;
  isMapOpen: boolean = false;
  mapTitle: string = '';
  mapAddress: string = '';
  isGeocodingAddress: boolean = false;
  private _map: any = null;
  private _marker: any = null;

  constructor(
    private readonly _ngZone: NgZone,
    private readonly customerService: CustomerService,
    private readonly businessPartnerService: BusinessPartnerService,
    private readonly carrierService: CarrierService,
    private readonly predataService: PredataService,
    private readonly bookingService: BookingService,
    private readonly portService: PortService,
    private readonly _dateFormatPipe: DateFormatPipe,
    private readonly activateRoute: ActivatedRoute,
    public router: Router,
    private readonly matSnackbar: MatSnackBar,
    private readonly alertService: AlertService,
    private readonly _ngxPicaService: NgxPicaService,
    private readonly documentService: DocumentService,
    private readonly containerService: ContainerService,
    private readonly printBookingPage: PrintPageComponentService,
    private readonly dialog: MatDialog,
    private readonly exchangeRateService: ExchangeRateService,
    private readonly billingService: BillingService,
    private readonly printBillingService: BillingPrintPageService,
    private readonly clipboard: Clipboard,
    private readonly dutyTaxService: DutyTaxService,
    private readonly dutyTaxRateService: DutyTaxRateService,
  ) {
    super(router);
  }

  ngOnInit(): void {
    this.user = this.session.getLoginSession() as UserModel;
    this.department = this.user.group.department;
    this.permission = this.user.group.groupPermission.find(res => res.pageID === Criterial.bookingsPageID);
    this.billingPermission = this.user.group.groupPermission.find(res => res.pageID === Criterial.billingsummaryID);

    if (this.permission?.isView) {
      this.checkModifyPermission();
      this.initModel();
      this.initForm();
      this.loadPredata();
      this.loadBusinessPartners();
      this.loadCarrier();
      this.loadPort();
      this.onLoadData();
      this.loadListCustomers();
      this.booking.operationID = this.user.ID;
    } else {
      ComponentUtilities.showNotification('Permission Denied', Criterial.warningNotify);
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this._destroyMap();
  }

  loadListCustomers(): void {
    this.customerService.getCustomerByType(Criterial.type_of_shipper_exporter_seller)
      .pipe(takeUntil(this.destroy$))
      .subscribe(res => {
        if (res.status !== StatusCode.success || !res.body.length) return;
        this.subcustomers = res.body;
        const toValue = (value: any) => typeof value === 'string' ? value : value?.name ?? '';
        const filter = (name: string) => name ? this.onfiltered(name) : this.subcustomers.slice();
        this.filteredShipper = this.bookingDetailForm.get('subShipper').valueChanges.pipe(startWith(''), map(toValue), map(filter));
        this.filteredNotify = this.bookingDetailForm.get('subNotify').valueChanges.pipe(startWith(''), map(toValue), map(filter));
        this.filteredConsignee = this.bookingDetailForm.get('subConsignee').valueChanges.pipe(startWith(''), map(toValue), map(filter));
      });
  }

  // event listener
  displayCustomer(customer: CustomerModel) { return customer ? (customer.name) : undefined }
  onfiltered(name: String): CustomerModel[] { return this.subcustomers.filter(cust => (cust.name).toLowerCase().includes(name.toLowerCase()) == true) }

  onClickAddSubShipper() {
    let subShipper = this.bookingDetailForm.get("subShipper").value
    let status = this.onValidateAddSub(subShipper, this.subShipper);
    if (status) {
      let postSubCustomer = new SubCustomerModel();
      postSubCustomer.bookingID = this.booking.ID
      postSubCustomer.customerID = subShipper.ID
      postSubCustomer.customerTypeID = Criterial.type_of_shipper_exporter_seller
      postSubCustomer.subcustom = subShipper
      postSubCustomer.modify_date = this._dateFormatPipe.formatdate(new Date(), 'yyyy-MM-dd hh:mm aa');

      this.subShipper.push(postSubCustomer)
      this.bookingDetailForm.get("subShipper").setValue(undefined);

    }

  }
  onClickAddSubNotify() {
    let subNotify = this.bookingDetailForm.get("subNotify").value
    let status = this.onValidateAddSub(subNotify, this.subNotify);
    if (status) {
      let postSubCustomer = new SubCustomerModel();
      postSubCustomer.bookingID = this.booking.ID
      postSubCustomer.customerID = subNotify.ID
      postSubCustomer.customerTypeID = Criterial.type_of_notify_party
      postSubCustomer.subcustom = subNotify
      postSubCustomer.modify_date = this._dateFormatPipe.formatdate(new Date(), 'yyyy-MM-dd hh:mm aa');

      this.subNotify.push(postSubCustomer)
      this.bookingDetailForm.get("subNotify").setValue(undefined);

    }

  }
  onClickAddSubConsignee() {
    let subConsignee = this.bookingDetailForm.get("subConsignee").value
    let status = this.onValidateAddSub(subConsignee, this.subConsignee);
    if (status) {
      let postSubCustomer = new SubCustomerModel();
      postSubCustomer.bookingID = this.booking.ID
      postSubCustomer.customerID = subConsignee.ID
      postSubCustomer.customerTypeID = Criterial.type_of_consignee
      postSubCustomer.subcustom = subConsignee
      postSubCustomer.modify_date = this._dateFormatPipe.formatdate(new Date(), 'yyyy-MM-dd hh:mm aa');

      this.subConsignee.push(postSubCustomer)
      this.bookingDetailForm.get("subConsignee").setValue(undefined);

    }

  }

  onValidateAddSub(subcustom: CustomerModel, subCustomList: SubCustomerModel[]): boolean {
    if (subcustom == null) {
      this.matSnackbar.open("Shipper is null can't add", 'Invalid', { duration: 4000 });
      return false;
    }
    if (subCustomList.length > 4) {
      this.matSnackbar.open('Can not add sub more than 5', 'Invalid', { duration: 4000 });
      return false;
    }
    if (subCustomList.some(sub => sub.customerID === subcustom.ID)) {
      this.matSnackbar.open('Data is existing!', 'Invalid', { duration: 4000 });
      return false;
    }
    return true;
  }

  onClickDeleteSubShipper(sub: SubCustomerModel) {
    let indexArray = this.subShipper.indexOf(sub)

    if (this.subShipper[indexArray].ID == undefined) {
      this.subShipper.splice(indexArray, 1)
      this.matSnackbar.open("Deleted", "success", {
        duration: 4000,
      });
    }
    else {
      this.subShipper[indexArray].isActive = 0
      this.subShipper = this.subShipper.filter(res => res.isActive == 1)
      this.matSnackbar.open("Deleted", "success", {
        duration: 4000,
      });
    }
  }

  onClickDeleteSubNotify(sub: SubCustomerModel) {
    let indexArray = this.subNotify.indexOf(sub)

    if (this.subNotify[indexArray].ID == undefined) {
      this.subNotify.splice(indexArray, 1)
      this.matSnackbar.open("Deleted", "success", {
        duration: 4000,
      });
    }
    else {
      this.subNotify[indexArray].isActive = 0
      this.subNotify = this.subNotify.filter(res => res.isActive == 1)
      this.matSnackbar.open("Deleted", "success", {
        duration: 4000,
      });
    }
  }

  onClickDeleteSubConee(sub: SubCustomerModel) {
    let indexArray = this.subConsignee.indexOf(sub)

    if (this.subConsignee[indexArray].ID == undefined) {
      this.subConsignee.splice(indexArray, 1)
      this.matSnackbar.open("Deleted", "success", {
        duration: 4000,
      });
    }
    else {
      this.subConsignee[indexArray].isActive = 0
      this.subConsignee = this.subConsignee.filter(res => res.isActive == 1)
      this.matSnackbar.open("Deleted", "success", {
        duration: 4000,
      });
    }
  }

  // ──────────────────────────────────────────────────────────────
  //  Location — GPS
  // ──────────────────────────────────────────────────────────────

  // onClick_GetCurrentLocation() {
  //   if (!navigator.geolocation) {
  //     this.matSnackbar.open('Geolocation is not supported by this browser.', 'Close', { duration: 3000 });
  //     return;
  //   }
  //   this.isLocating = true;
  //   navigator.geolocation.getCurrentPosition(
  //     (pos) => {
  //       this._ngZone.run(() => {
  //         this.newLatitude = +pos.coords.latitude.toFixed(7);
  //         this.newLongitude = +pos.coords.longitude.toFixed(7);
  //         this.isLocating = false;
  //         if (this.isMapOpen && this._map && this._marker) {
  //           this._marker.setLatLng([this.newLatitude, this.newLongitude]);
  //           this._map.setView([this.newLatitude, this.newLongitude], 16);
  //         }
  //         this._reverseGeocode(this.newLatitude, this.newLongitude);
  //         this.matSnackbar.open('Location captured!', 'OK', { duration: 2000 });
  //       });
  //     },
  //     (err) => {
  //       this._ngZone.run(() => {
  //         this.isLocating = false;
  //         this.matSnackbar.open('Cannot get location: ' + err.message, 'Close', { duration: 4000 });
  //       });
  //     }
  //   );
  // }

  // ──────────────────────────────────────────────────────────────
  //  Location — Map
  // ──────────────────────────────────────────────────────────────

  onClick_OpenMapForNewRow() {
    this.mapTitle = 'Booking Location';
    this.isMapOpen = true;
    const lat = this.newLatitude || 11.5564;
    const lng = this.newLongitude || 104.9282;
    if (this.newLatitude) {
      this._reverseGeocode(this.newLatitude, this.newLongitude);
    }
    setTimeout(() => this._initMap(lat, lng), 250);
  }

  onClick_CloseMap() {
    this._destroyMap();
    this.isMapOpen = false;
    this.mapTitle = '';
    this.mapAddress = '';
  }

  onClick_OpenInGoogleMaps() {
    if (this.newLatitude && this.newLongitude) {
      window.open(`https://www.google.com/maps?q=${this.newLatitude},${this.newLongitude}`, '_blank');
    }
  }

  onClick_ClearNewRowLocation() {
    this.newLatitude = null;
    this.newLongitude = null;
    this.mapAddress = '';
  }

  get currentMapLat(): number {
    return this.newLatitude;
  }

  get currentMapLng(): number {
    return this.newLongitude;
  }

  private _initMap(lat: number, lng: number) {
    if (!document.getElementById('booking-location-map')) return;
    this._destroyMap();
    this._map = L.map('booking-location-map', { zoomControl: true }).setView([lat, lng], 15);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>',
      maxZoom: 19
    }).addTo(this._map);

    const pinIcon = L.divIcon({
      html: `<span class="material-icons map-pin-icon">place</span>`,
      className: 'map-pin-wrapper',
      iconSize: [36, 36],
      iconAnchor: [18, 36],
      popupAnchor: [0, -36]
    });

    this._marker = L.marker([lat, lng], { draggable: true, icon: pinIcon }).addTo(this._map);
    this._marker.bindPopup('<b>Drag</b> or <b>click</b> on the map to pin location').openPopup();

    this._marker.on('dragend', (e: any) => {
      this._ngZone.run(() => {
        const pos = e.target.getLatLng();
        this.newLatitude = +pos.lat.toFixed(7);
        this.newLongitude = +pos.lng.toFixed(7);
        this._reverseGeocode(this.newLatitude, this.newLongitude);
      });
    });

    this._map.on('click', (e: any) => {
      this._ngZone.run(() => {
        this._marker.setLatLng(e.latlng);
        this.newLatitude = +e.latlng.lat.toFixed(7);
        this.newLongitude = +e.latlng.lng.toFixed(7);
        this._reverseGeocode(this.newLatitude, this.newLongitude);
      });
    });
  }

  private _reverseGeocode(lat: number, lng: number) {
    this.isGeocodingAddress = true;
    this.mapAddress = '';
    fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`)
      .then(res => res.json())
      .then(data => {
        this._ngZone.run(() => {
          this.mapAddress = data.display_name || '';
          this.isGeocodingAddress = false;
        });
      })
      .catch(() => {
        this._ngZone.run(() => {
          this.mapAddress = '';
          this.isGeocodingAddress = false;
        });
      });
  }

  private _destroyMap() {
    if (this._map) {
      this._map.remove();
      this._map = null;
      this._marker = null;
    }
  }

  // ──────────────────────────────────────────────────────────────

  triggerResize() {
    // Wait for changes to be applied, then trigger textarea resize.
    this._ngZone.onStable.pipe(take(1))
      .subscribe(() => this.autosize.resizeToFitContent(true));
  }

  initModel() {
    this.booking = new BookingModel()
    let port = new PortModel()
    this.booking.port = port
    this.businessPartner = new BusinessPartnerModel()
  }

  // loading booking
  onLoadData() {
    const id = this.activateRoute.snapshot.paramMap.get('id');
    const index = this.activateRoute.snapshot.paramMap.get('index');

    if (id) {
      this.isEdit = "1";
      this.selectedTab = Number(index);
      this.isBilling = this.selectedTab > 0;
      this.isSaving = true;
      this.bookingService.getBookingByID(id)
        .pipe(takeUntil(this.destroy$))
        .subscribe(res => {
          this.isSaving = false;
          if (res.status === StatusCode.success && res.body.length > 0) {
            this.booking = res.body[0] as BookingModel;
            this.CKSNFile = this.booking.CKSNFile;
            this.cksnFileFormat = this.booking.fileTypeID;
            // this.bookingDetailForm.get("cksnFileType").setValue(this.cksnFileExtFormatList?.filter(f => f.ID == this.cksnFileFormat)[0]?.ID);
            // this.bookingDetailForm.get("customer").setValue(this.booking.customer)
            // this.bookingDetailForm.get("shipperExporterSeller").setValue(this.booking.shipperExporterSeller)
            // this.bookingDetailForm.get("consignee").setValue(this.consignee)
            // this.bookingDetailForm.get("notifyParty").setValue(this.notifyParty)
            this.bookingDetailForm.get("pod").setValue(this.booking.pod);
            this.bookingDetailForm.get("carrier").setValue(this.booking.carrier);
            this.bookingDetailForm.get("broker").setValue(this.booking.broker);
            this.bookingDetailForm.get("broker2").setValue(this.booking.broker2);
            this.bookingDetailForm.get("consignee").setValue(this.booking.businessPartner);
            this.bookingDetailForm.get("agent").setValue(this.booking.businessPartner);
            this.bookingDetailForm.get("pol").setValue(this.booking.pol);
            this.booking.container = this.booking.container.filter(res => res.isActive == 1);

            this.booking.container.forEach(ele => {
              ele.key = ComponentUtilities.UUID();
            })

            // // Restore location pins
            // if (this.booking.latitude) {
            //   this.newLatitude = this.booking.latitude;
            //   this.newLongitude = this.booking.longitude;
            // }
            this.setLCLChange();
            this.onEditableDetention(this.booking.combileDetWithDem);
            // this.setDetentionInfo();
            this.onLoadDocument(this.booking.ID);
            this.setCustomerView();
          }
        })
    } else {
      // this.getGenerateCKSNCode(this.cksnFileFormat);
    }
  }

  setCustomerView() {
    setTimeout(() => {
      try {
        this.viewCustomer.customerControl.setValue(this.booking.customer)
        this.viewCustomer.customer = this.booking.customer
      }
      catch (e) { }

      try {
        this.viewExpShSel.customerControl.setValue(this.booking.shipperExporterSeller)
        this.viewExpShSel.customer = this.booking.shipperExporterSeller
        this.subShipper = this.booking.subCustomer.filter(sub => sub.customerTypeID == Criterial.type_of_shipper_exporter_seller && sub.isActive == 1);
      }
      catch (e) { }

      try {
        this.viewNotifyParty.customerControl.setValue(this.booking.notifyParty)
        this.viewNotifyParty.customer = this.booking.notifyParty
        this.subNotify = this.booking.subCustomer.filter(sub => sub.customerTypeID == Criterial.type_of_notify_party && sub.isActive == 1);
      }
      catch (e) { }

      try {
        this.viewConsignee.customerControl.setValue(this.booking.consignee)
        this.viewConsignee.customer = this.booking.consignee
        this.subConsignee = this.booking.subCustomer.filter(sub => sub.customerTypeID == Criterial.type_of_consignee && sub.isActive == 1);
      }
      catch (e) { }

    }, 1000);
  }

  onClick_save() {
    this.booking.subCustomer = [];
    this.booking.subCustomer.push(...this.subShipper, ...this.subConsignee, ...this.subNotify);

    this.booking.border = this.borderList.find(filter => filter.ID == this.booking.borderID);
    let postBooking = new BookingModelRequest();
    postBooking.operationID = this.booking.operationID;
    postBooking.ID = this.booking.ID;
    postBooking.fileTypeID = this.booking.fileTypeID;
    postBooking.customerID = this.booking.customerID;
    postBooking.CKSNFile = this.booking.CKSNFile;
    postBooking.shipperExporterSellerID = this.booking.shipperExporterSellerID;
    postBooking.notifyPartyID = this.booking.notifyPartyID;
    postBooking.consigneeID = this.booking.consigneeID;
    postBooking.consignee = this.booking.consignee;
    postBooking.mbl = this.booking.mbl == "" ? "N/A" : this.booking.mbl;
    postBooking.hbl = this.booking.hbl == "" ? "N/A" : this.booking.hbl;
    postBooking.bookingNumber = this.booking.bookingNumber;
    postBooking.carrierID = this.booking.carrierID;
    postBooking.agentID = this.booking.agentID;
    postBooking.container = this.booking.container;
    postBooking.gw = this.booking.gw;
    postBooking.cbm = this.booking.cbm;
    postBooking.dimension = this.booking.dimension == "" ? "N/A" : this.booking.dimension;
    postBooking.modeID = this.booking.modeID
    postBooking.incotermID = this.booking.incotermID
    postBooking.permitByID = this.booking.permitByID
    postBooking.commodity = this.booking.commodity == "" ? "N/A" : this.booking.commodity
    postBooking.brokerID = this.booking.brokerID
    postBooking.broker2ID = this.booking.broker2ID
    postBooking.selling = this.booking.selling
    postBooking.polID = this.booking.polID
    postBooking.podID = this.booking.podID
    postBooking.borderID = this.booking.borderID
    postBooking.combileDetWithDem = this.booking.combileDetWithDem
    postBooking.etdPOL = this._dateFormatPipe.transform(this.booking.etdPOL)
    postBooking.etaPOD = this._dateFormatPipe.transform(this.booking.etaPOD)
    postBooking.ETABorder = this._dateFormatPipe.transform(this.booking.ETABorder)
    postBooking.clearance = this._dateFormatPipe.transform(this.booking.clearance)
    postBooking.deliveryTimeArrival = this._dateFormatPipe.transform(this.booking.deliveryTimeArrival)
    postBooking.dateIssue = this._dateFormatPipe.transform(this.booking.dateIssue)
    postBooking.dem = this.booking.dem
    postBooking.det = this.booking.det
    postBooking.demDue = this._dateFormatPipe.transform(this.booking.demDue)
    postBooking.detDue = this._dateFormatPipe.transform(this.booking.detDue)
    postBooking.docSubmitDate = this._dateFormatPipe.transform(this.booking.docSubmitDate)
    postBooking.docRLSDate = this._dateFormatPipe.transform(this.booking.docRLSDate)
    postBooking.docBrokerDate = this._dateFormatPipe.transform(this.booking.docBrokerDate)
    postBooking.etaDestination = this._dateFormatPipe.transform(this.booking.etaDestination)
    postBooking.deliveryContactName = this.booking.deliveryContactName
    postBooking.deliveryAddress = this.booking.deliveryAddress
    postBooking.deliveryContactPhone1 = this.booking.deliveryContactPhone1
    postBooking.billTypeID = this.booking.billTypeID
    postBooking.remarks = this.booking.remarks
    postBooking.contractNo = this.booking.contractNo
    postBooking.bookingStatusID = this.booking.bookingStatusID
    postBooking.finalDestination = this.booking.finalDestination
    postBooking.modify_by = this.session.getUID();
    postBooking.modify_date = this._dateFormatPipe.formatdate(new Date(), 'yyyy-MM-dd hh:mm aa');
    postBooking.bookingremark = this.booking.bookingremark;
    postBooking.subCustomer = this.booking.subCustomer;
    postBooking.jobNumber = this.booking.jobNumber;
    postBooking.isBuyDutyTax = this.booking.isBuyDutyTax;
    postBooking.isBuyDutyTaxType = this.booking.isBuyDutyTaxType;
    postBooking.fileType = this.booking.fileType;

    // if (this.containerNo)
    // permission clone
    if (this.isClone) {
      delete postBooking.ID;
    }

    // let isConPickup = this.booking.container.filter(con => (con.pickUpDate != null && con.deliveryDate !== null) && this.booking.bookingStatusID != Criterial.booking_status_done);
    // if (isConPickup.length > 0) {
    //   postBooking.bookingStatusID = Criterial.booking_status_pending
    // }

    // move status to pending
    let container = postBooking.container.filter(con => con.isActive == 1);
    let moveStatusPending = ((postBooking.etdPOL != null || postBooking.etaPOD != null || container.length > 0) && this.booking.bookingStatusID != Criterial.booking_status_done);

    if (moveStatusPending) {
      postBooking.bookingStatusID = Criterial.booking_status_pending;
    }

    // console.log(postBooking);

    if (this.validateBookingData(postBooking)) {
      this.isSaving = true;
      this.bookingService.saveBooking(postBooking)
        .pipe(takeUntil(this.destroy$))
        .subscribe(res => {
          this.isSaving = false;
          if (res.status === StatusCode.success) {
            this.router.navigate(['/bookings']);
            this.matSnackbar.open(res.status, res.status, { duration: 3000 });
            if (this.booking.container) {
              this.onClick_removeCon(this.booking.container);
            }
            this.onLinkDutyTax(res.body[0]);
          } else {
            this.matSnackbar.open(res.body[0].toString(), 'Close');
          }
        });
    }
  }

  async onLinkDutyTax(booking: BookingModel) {
    // check exist duty & tax
    let dutyTaxExist = await this.getDutyTaxByBookingID(booking.ID);
    // create duty & tax
    if (booking.isBuyDutyTax && booking.isBuyDutyTaxType) {
      if (!dutyTaxExist) {
        let newDate = this._dateFormatPipe.formatdate(new Date(), 'yyyy-MM-dd');
        let dutyTax = new DutyTaxModel();
        dutyTax.bookingID = booking.ID;
        dutyTax.booking = booking;
        dutyTax.ID = dutyTaxExist?.ID;
        dutyTax.CKSNFile = booking.CKSNFile;
        dutyTax.dutyTaxStatusID = Criterial.dutyTax_status_draft;
        dutyTax.userID = this.user.ID;
        dutyTax.reimburseType = "LS";
        dutyTax.bankType = "E-Payment";
        dutyTax.modify_date = new Date();
        dutyTax.submit_date = newDate;
        dutyTax.modify_by = this.user.lastName + " " + this.user.firstName;
        dutyTax.vatNo = booking.consignee ? booking.consignee.VATNo : "";
        dutyTax.rateAmount = await this.getDutyTaxRateByDate(dutyTax);
        // console.log(dutyTax);

        this.dutyTaxService.saveDutyTaxRequest(dutyTax).subscribe(res => {
          this.isSaving = false;
          if (res.status === StatusCode.success) {
            this.matSnackbar.open('Draft Duty & Tax', 'Success', { duration: 3000 });
          } else {
            this.matSnackbar.open(res.body.toString(), 'Close');
          }
        });
      }

    } else {
      // remove duty & tax      
      if (dutyTaxExist && dutyTaxExist.dutyTaxStatusID == Criterial.dutyTax_status_draft && dutyTaxExist.dutyTaxService.length == 0) {
        this.dutyTaxService.removeDutyTaxByID(dutyTaxExist.ID).subscribe(res => {
          if (res.status === StatusCode.success) {
            this.matSnackbar.open('You have unlink Duty & Tax', 'Success', { duration: 3000 });
          } else {
            this.matSnackbar.open(res.body.toString(), 'Close');
          }
        });
      }
    }
  }

  getDutyTaxByBookingID(bookingID: number): Promise<DutyTaxModel> {
    return new Promise(resolve => {
      let result: DutyTaxModel;
      this.dutyTaxService.getDutyTaxByBookingID(bookingID).subscribe(res => {
        if (res.status == StatusCode.success) {
          result = res.body[0];
          resolve(result);
        } else {
          resolve(result);
        }
      });
    });
  }

  getDutyTaxRateByDate(dutyTaxRequest: DutyTaxModel): Promise<number> {
    return new Promise(resolve => {
      let filter = { "date": dutyTaxRequest.submit_date, "typeID": this.booking.fileType?.code };
      let rateAmount = 0;
      this.dutyTaxRateService.getDutyTaxRateByDate(filter).subscribe(res => {
        if (res.status == StatusCode.success && (res.body.length > 0 && res.body[0] != null)) {
          rateAmount = res.body[0].amount;
          resolve(rateAmount);
        } else {
          resolve(rateAmount);
        }
      })
    })
  }

  //======================Clone Booking File=================
  private getCloneResetFields(user: UserModel): Partial<BookingModel> {
    return {
      mbl: 'N/A',
      hbl: 'N/A',
      bookingNumber: 'N/A',
      jobNumber: '',
      isBuyDutyTax: false,
      isBuyDutyTaxType: false,
      agentID: null,
      container: [],
      selling: null,
      etdPOL: null,
      etaPOD: null,
      clearance: null,
      deliveryTimeArrival: null,
      dateIssue: null,
      demDue: null,
      detDue: null,
      dem: null,
      det: null,
      docSubmitDate: null,
      docRLSDate: null,
      docBrokerDate: null,
      etaDestination: null,
      bookingStatusID: Criterial.booking_status_new as number,
      finalDestination: null,
      bookingremark: null,
      remarks: null,
      operation: user,
      operationID: user.ID,
      subCustomer: [],
    };
  }

  onClick_CloneFile(): void {
    const user = this.session.getLoginSession() as UserModel;

    // Spread into a new object so the original ID is never mutated
    const { ID, ...cloned } = this.booking as any;
    this.booking = { ...cloned, ...this.getCloneResetFields(user) } as BookingModel;

    this.isClone = true;
    this.isEdit = '0';
    this.subShipper = [];
    this.subConsignee = [];
    this.subNotify = [];

    // set file type
    const fileType = this.cksnFileExtFormatList?.find(f => f.ID === Number.parseInt(this.cksnFileFormat));
    if (!fileType) {
      this.cksnFileFormat = this.cksnFileExtFormatList[0].ID;
      this.bookingDetailForm.get('cksnFileType').setValue(this.cksnFileFormat);
    }

    const parsedFileFormat = Number.parseInt(this.cksnFileFormat);
    this.getGenerateCKSNCode(parsedFileFormat);
    this.bookingDetailForm.get('cksnFileType').setValue(parsedFileFormat);

    this.alertService.success('Booking has been cloned!', { duration: 3000, position: 'bottom-center' });
  }

  // Remove inactive containers from DB after save
  onClick_removeCon(containerList: ContainerModel[]): void {
    containerList
      .filter(con => con.isActive === 0 && con.ID != null)
      .forEach(con => this.containerService.removeContainer(con.ID).subscribe());
  }

  validateBookingData(b: BookingModelRequest): boolean {
    let status = true;
    if (b.etaPOD != null && b.etdPOL != null) {
      if (b.etaPOD < b.etdPOL) {
        status = false;
        ComponentUtilities.showNotification('ETA POD date must greater than or equal ETD POL', Criterial.warningNotify);
      }
    }

    if (b.demDue != null && b.etaPOD != null) {
      if (b.demDue < b.etaPOD) {
        status = false;
        ComponentUtilities.showNotification("Demurage Due date must greater than or equal ETA POD", Criterial.warningNotify)
      }
    }

    if (b.detDue != null && b.etaPOD != null) {
      if (b.detDue < b.etaPOD) {
        status = false;
        ComponentUtilities.showNotification("Detention Due date  must  greater than or equal ETA POD", Criterial.warningNotify)
      }
    }
    if (b.docSubmitDate != null && b.etdPOL != null) {
      if (b.docSubmitDate < b.etdPOL) {
        status = false;
        ComponentUtilities.showNotification("Document Submit date  must  greater than or equal ETD POL", Criterial.warningNotify)
      }
    }

    if (b.docSubmitDate != null && b.docRLSDate != null) {
      if (b.docRLSDate < b.docSubmitDate) {
        status = false;
        ComponentUtilities.showNotification("Document Release date  must  greater than or equal Document Submit date", Criterial.warningNotify)
      }
    }

    if (b.docBrokerDate != null && b.docRLSDate != null) {
      if (b.docBrokerDate < b.docRLSDate) {
        status = false;
        ComponentUtilities.showNotification("Document To Broker date must greater than or equal Document Release date", Criterial.warningNotify)
      }
    }

    return status;
  }

  /**
   * file format cksn file
   */
  onCKSNFileType_Change(fileTypeID: number): void {
    this.getGenerateCKSNCode(fileTypeID);
  }

  getGenerateCKSNCode(ID: number): void {
    if (this.isEdit !== '0') return;

    const fileType = this.cksnFileExtFormatList?.find(res => res.ID === ID);
    if (!fileType) return;

    this.booking.fileTypeID = fileType.ID;
    this.booking.fileType = fileType;

    // Extract prefix before '#' — handles both "SEA(SNA26-#)" and "SNA26-#" formats
    const hashIdx = fileType.value?.indexOf('#') ?? -1;
    if (hashIdx === -1) return;

    const parenIdx = fileType.value.indexOf('(');
    this.CKSNFile = fileType.value.substring(parenIdx === -1 ? 0 : parenIdx + 1, hashIdx);
    this.booking.CKSNFile = this.CKSNFile;
  }

  /**
   *  load shipper , seller ,exporter , customer  
   */
  onCustomerValueChange(customer: CustomerModel, customerType: any) {
    if (customerType == Criterial.type_of_customer) {
      this.booking.customerID = customer.ID;
      this.booking.customer = customer;
    }
    else if (customerType == Criterial.type_of_shipper_exporter_seller) {
      this.booking.shipperExporterSellerID = customer.ID;
    }
    else if (customerType == Criterial.type_of_consignee) {
      this.booking.consigneeID = customer.ID;
      this.booking.consignee = customer;
    }
    else if (customerType == Criterial.type_of_notify_party) {
      this.booking.notifyPartyID = customer.ID;
    }
  }

  loadBusinessPartners(): void {
    this.businessPartnerService.getAllBusinessPartners()
      .pipe(takeUntil(this.destroy$))
      .subscribe(res => {
        if (res.status === StatusCode.success && res.body.length > 0) {
          res.body.forEach(el => el.name = el.name.toUpperCase());
          //businessPartners
          this.businessPartnerList = res.body
          this.filteredbusinessPartner = this.bookingDetailForm.get("agent").valueChanges.pipe(
            startWith(''),
            map(value => typeof value === 'string' ? value : value ? value.name : ''),
            map(name => name ? this.onFilteredBusinessPartner(name) : this.businessPartnerList.slice())
          )
          // broker1
          this.brokerList = res.body;
          this.filteredBroker = this.bookingDetailForm.get("broker").valueChanges.pipe(
            startWith(''),
            map(value => typeof value === 'string' ? value : value ? value.name : ""),
            map(name => name ? this.onFilteredBroker(name) : this.brokerList.slice())
          )

          // broker2
          this.filteredBroker2 = this.bookingDetailForm.get("broker2").valueChanges.pipe(
            startWith(''),
            map(value => typeof value === 'string' ? value : value ? value.name : ""),
            map(name => name ? this.onFilteredBroker(name) : this.brokerList.slice())
          )
        }
      })
  }

  // ============================Overseas Agent=============================
  onFilteredBusinessPartner(val: string): BusinessPartnerModel[] { return this.businessPartnerList.filter(biz => biz.name.toLowerCase().includes(val.toLowerCase())) }

  onFilteredBroker(val: string): BusinessPartnerModel[] { return this.brokerList.filter(us => (us.name).toLowerCase().includes(val.toLowerCase())) }

  displayFnAgent(business: BusinessPartnerModel) { return business ? business.name.toUpperCase() : undefined; }

  onSelectionAgentChanged(event) {
    if (event.option.value) {
      this.booking.businessPartner = event.option.value
      this.booking.agentID = this.booking.businessPartner.ID
    }
  }

  loadCarrier(): void {
    this.carrierService.getAllCarriers()
      .pipe(takeUntil(this.destroy$))
      .subscribe(res => {
        if (res.status === StatusCode.success && res.body.length > 0) {
          res.body.forEach(carrier => carrier.company = carrier?.company.toUpperCase());
          this.carrierList = res.body;
          this.filteredCarrier = this.bookingDetailForm.get("carrier").valueChanges.pipe(
            startWith(''),
            map(value => typeof value === 'string' ? value : value ? value.name : ''),
            map(name => name ? this.onFilteredCarrier(name) : this.carrierList.slice())
          )
        }
      })
  }

  onFilteredCarrier(val: string): CarrierModel[] { return this.carrierList.filter(car => car.company.toLowerCase().includes(val.toLowerCase())) }

  displayFnCarrier(carrier: CarrierModel) {
    return carrier ? carrier.iata ? carrier.iata + "-" + (carrier.code ? carrier.code : "") + "(" + carrier.company.toUpperCase() + ")" : carrier.company.toUpperCase() : "";
  }

  onSelectionCarrierChanged(event) {
    if (event.option.value) {
      this.booking.carrier = event.option.value
      this.booking.carrierID = this.booking.carrier.ID
    }
  }

  loadPort(): void {
    this.portService.getPortList(Criterial.seaPortType)
      .pipe(takeUntil(this.destroy$))
      .subscribe(res => {
        if (res.status === StatusCode.success && res.body.length > 0) {
          this.POLList = res.body
          this.PODList = res.body
          this.filteredPOL = this.bookingDetailForm.get("pol").valueChanges.pipe(
            startWith(''),
            map(value => typeof value === 'string' ? value : value ? value.name : ""),
            map(name => name == undefined ? this.POLList.slice() : this.onfilteredPOL(name))
          )
          this.filteredPOD = this.bookingDetailForm.get("pod").valueChanges.pipe(
            startWith(''),
            map(value => typeof value === 'string' ? value : value ? value.name : ""),
            map(name => name == undefined ? this.PODList.slice() : this.onfilteredPOD(name))
          )
        }
      })
  }

  onfilteredPOL(val: string): PortModel[] { return this.POLList.filter(p => (p.country + "" + p.port + "" + p.code).toLowerCase().includes(val.toLowerCase())) }

  displayFnPOL(port: PortModel) { return port ? port.code == null ? port.port : port.port + ' (' + port.code + ')' : undefined; }

  onSelectionPOLChanged(event) {
    if (event.option.value) {
      this.booking.pol = event.option.value
      this.booking.polID = this.booking.pol.ID
    }
  }

  onfilteredPOD(val: string): PortModel[] { return this.PODList.filter(port => (port.country + "" + port.port + "" + port.code).toLowerCase().includes(val.toLowerCase())) }

  displayFnPOD(port: PortModel) { return port ? port.code == null ? port.port : port.port + ' (' + port.code + ')' : undefined; }

  onSelectionPODChanged(event) {
    if (event.option.value) {
      this.booking.pod = event.option.value
      this.booking.podID = this.booking.pod.ID
    }
  }
  //#endregion port

  displayFnBroker(broker: BusinessPartnerModel) { return broker ? broker.name.toUpperCase() : undefined; }

  onSelectionBrokerChanged(event) {
    if (event.option.value) {
      this.booking.broker = event.option.value
      this.booking.brokerID = this.booking.broker.ID
    }
  }

  onSelectionBroker2Changed(event) {
    if (event.option.value) {
      this.booking.broker2 = event.option.value;
      this.booking.broker2ID = this.booking.broker2.ID;
    }
  }
  //#endregion loadBroker

  onClick_AddContainer() {
    let con = new ContainerModel();
    if (this.quantity == undefined || this.quantity <= 0) {
      this.matSnackbar.open("Quantity can't be zero", "Invalid", {
        duration: 4000,
      });
      return;
    }

    if (this.gw == undefined || this.gw <= 0) {
      this.matSnackbar.open("GW weight can't be zero", "Invalid", {
        duration: 4000,
      });
      return;
    }

    if (this.cbm == undefined || this.cbm <= 0) {
      this.matSnackbar.open("CBM can't be zero", "Invalid", {
        duration: 4000,
      });
      return;
    }

    if (this.containerNo &&
      this.containerSize &&
      this.quantityUnitTypeID &&
      this.gwUnitTypeID &&
      this.cbmUnitTypeID

    ) {
      con.containerNo = this.containerNo
      con.containerSize = this.containerSize
      con.quantity = this.quantity == undefined ? 0 : this.quantity
      con.key = ComponentUtilities.UUID()
      con.containerStatusID = 80
      con.quantityUnitTypeID = this.quantityUnitTypeID
      con.pickUpDate = this.pickupDate //!=undefined?this.pickupDate:new Date()
      // con.emptyDepo = this.emptyDepo
      con.quantityUnitType = this.quantityUnitTypeList.find(rs => rs.ID == this.quantityUnitTypeID)

      con.gwUnitTypeID = this.gwUnitTypeID
      con.gwUnitType = this.gwUnitTypeList.find(rs => rs.ID == this.gwUnitTypeID)
      con.gw = this.gw == undefined ? 0 : this.gw;

      con.cbmUnitTypeID = this.cbmUnitTypeID
      con.cbmUnitType = this.cbmUnitTypeList.find(res => res.ID == this.cbmUnitTypeID)
      con.cbm = this.cbm == undefined ? 0 : this.cbm
      con.deliveryDate = this.conDeliveryDate //!=null?this.conDeliveryDate:new Date()

      let isExistingData = this.booking.container.filter(fd => fd.containerNo == this.containerNo)
      if (isExistingData.length == 0) {
        this.booking.container.unshift(con)
        try {
          this.booking.container.forEach(ele => {
            if (this.booking.ID != null) {
              ele.bookingID = this.booking.ID
            }
          })
        }
        catch (ex) {
          // console.log(ex)
          this.matSnackbar.open("Something wrong when add container", "Invalid", {
            duration: 2000,
          });
        }
      }
      this.containerNo = ''
      this.quantity = 0
    }
    else {
      this.matSnackbar.open("Something wrong when add container", "Invalid", {
        duration: 4000,
      });
    }
  }

  onClick_deleteContainer(element: ContainerModel) {
    let indexArray = this.booking.container.indexOf(element)

    if (this.booking.container[indexArray].ID == undefined) {
      this.booking.container.splice(indexArray, 1)
    }
    else {
      // this.booking.container.splice(indexArray,1)
      this.booking.container[indexArray].isActive = 0
      this.booking.container = this.booking.container.filter(res => res.isActive == 1)
    }

  }

  getDepartmentPermission(): Promise<PreData[]> {
    return new Promise(resolve => {
      this.predataService.getPreDefinedsByCriterial(Criterial.mode_permission).subscribe(res => {
        let result: PreData[] = [];
        if (res.status == StatusCode.success && res.body.length > 0) {
          result = res.body;
          resolve(result);
        }
        resolve(result);
      })
    });
  }

  loadPredata() {
    this.predataService.getPreDefinedsByCriterial(Criterial.CKSNFILE).subscribe({
      next: async (res) => {
        if (res.status !== StatusCode.success || !res.body?.length) {
          return;
        }

        this.cksnFileExtFormatList = res.body;

        const departmentTypeValue = this.department?.departmentType?.value?.toLowerCase();
        if (!departmentTypeValue) return;

        const departmentModeList = await this.getDepartmentPermission();
        const joinGroupDepartment = this.user?.group?.groupDepartment ?? [];

        // Collect allowed department types
        const allowedDepartmentTypes = new Set<string>();

        // Main department
        allowedDepartmentTypes.add(departmentTypeValue);

        // Joined departments
        joinGroupDepartment.forEach(jd => {
          const joinType = jd?.department?.departmentType?.value?.toLowerCase();
          if (joinType) {
            allowedDepartmentTypes.add(joinType);
          }
        });


        // Check permission
        const hasPermission = departmentModeList.some(
          el =>
            el.value &&
            [...allowedDepartmentTypes].some(type =>
              el.value.toLowerCase().includes(type)
            )
        );

        if (hasPermission) {
          this.cksnFileExtFormatList = this.cksnFileExtFormatList.filter(el => {
            const fileType = el.type?.toLowerCase();
            return (
              fileType &&
              [...allowedDepartmentTypes].some(type =>
                fileType.includes(type)
              )
            );
          });
        }

        // Default select (create mode only)
        if (this.isEdit === '0' && this.cksnFileExtFormatList.length > 0) {
          this.cksnFileFormat = this.cksnFileExtFormatList[0].ID;
          this.getGenerateCKSNCode(this.cksnFileFormat);
        }
      },
      error: (err) => {
        console.error('Failed to load CKSN file formats', err);
      }
    });

    //pod
    this.predataService.getPreDefinedsByCriterial(Criterial.pod).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        //   this.podList = res.body
        this.distinationList = res.body;
      }
    })

    this.predataService.getPreDefinedsByCriterial(Criterial.container_size).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.containerSizeList = res.body;
      }
    })

    this.predataService.getPreDefinedsByCriterial(Criterial.quantity_unit_type).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.quantityUnitTypeList = res.body;
      }
    })

    this.predataService.getPreDefinedsByCriterial(Criterial.gw_unit_type).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.gwUnitTypeList = res.body;
      }
    })

    this.predataService.getPreDefinedsByCriterial(Criterial.cbm_unit_type).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.cbmUnitTypeList = res.body;
      }
    })

    this.predataService.getPreDefinedsByCriterial(Criterial.border).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.borderList = res.body;
      }
    })

    this.predataService.getPreDefinedsByCriterial(Criterial.booking_mode).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.modeList = res.body;
      }
    })

    this.predataService.getPreDefinedsByCriterial(Criterial.booking_status).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.bookingStatusList = res.body;
        if (!this.booking.bookingStatusID) {
          this.booking.bookingStatusID = Criterial.booking_status_new;
        }
      }
    })

    this.predataService.getPreDefinedsByCriterial(Criterial.dem_due_warning).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.dem_due_warning_day = Number.parseInt(res.body[0].value);
      }
    })

    this.predataService.getPreDefinedsByCriterial(Criterial.det_due_warning).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.det_due_warning_day = Number.parseInt(res.body[0].value);
      }
    })

    this.predataService.getPreDefinedsByCriterial(Criterial.incoterm).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.incotermList = res.body;
      }
    })

    this.businessPartnerService.getAllBusinessPartners().subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        let businessType = "Broker-PP";
        this.permitByList = res.body.filter(biz =>
          biz.userServiceID != null &&
          biz.businessType?.value.toLowerCase().includes(businessType.toLowerCase())
        );
      }
    })

    this.predataService.getPreDefinedsByCriterial(Criterial.limit_file_upload).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.limit_file_upload = Number(res.body[0].value);
      }
    })

    this.exchangeRateService.getExchangeRateList().subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.exchangeRate = res.body[0].rate;
      }
    })

    this.predataService.getPreDefinedsByCriterial(Criterial.billing_status).subscribe(res => {
      if (res.status == StatusCode.success && res.body.length > 0) {
        this.billingStatus = res.body.find(status => status.code == Criterial.billing_status_draft);
      }
    })
  }

  //#region  initFormControl and load Existing data
  initForm(): void {
    this.groupContainerControl = new FormGroup({})
    this.bookingDetailForm = new FormGroup(
      {
        cksnFileType: new FormControl(),
        customer: new FormControl(),
        custTelephone1: new FormControl(),
        custTelephone2: new FormControl(),
        custEmail1: new FormControl(),
        custEmail2: new FormControl(),
        custVAT: new FormControl(),
        custAddress: new FormControl(),
        consignee: new FormControl(),
        consigneeVATNo: new FormControl(),
        consigneeTelephone1: new FormControl(),
        consigneeEmail1: new FormControl(),
        consigneeAddress: new FormControl(),
        notifyParty: new FormControl(),
        notifyPartyVATNo: new FormControl(),
        notifyPartyTelephone1: new FormControl(),
        notifyPartyEmail1: new FormControl(),
        notifyPartyAddress: new FormControl(),
        shipperExporterSeller: new FormControl(),
        shExpSelVatNo: new FormControl(),
        shExpSelTelephone1: new FormControl(),
        shExpSelEmail: new FormControl(),
        shExpSelAddress: new FormControl(),
        CKSNFile: new FormControl(),
        operation: new FormControl(),
        BLNo: new FormControl(),
        HBLNo: new FormControl(),
        bookingNumber: new FormControl(),
        jobNumber: new FormControl(),
        groupContainer: this.groupContainerControl,
        lcl: new FormControl(),
        // quantity :   this. quantityFrmControl,
        gwTotal: new FormControl(),
        cbmTotal: new FormControl(),
        dimension: new FormControl(),
        commodity: new FormControl(),
        selling: new FormControl(),
        agent: new FormControl(),
        border: new FormControl(),
        port: new FormControl(),
        broker: new FormControl(),
        broker2: new FormControl(),
        mode: new FormControl(),
        incoterm: new FormControl(),
        permitBy: new FormControl(),
        carrier: new FormControl(),
        pol: new FormControl(),
        pod: new FormControl(),
        distination: new FormControl(),
        etaPOD: new FormControl(),
        etdPOL: new FormControl(),
        etaPNH: new FormControl(),
        etd: new FormControl(),
        etaPort: new FormControl(),
        etaBorder: new FormControl(),
        clearance: new FormControl(),
        // bookingTruckDate : this.bookingTruckDateFrmControl,
        cnee: new FormControl(),
        deliveryContactName: new FormControl(),
        deliveryAddress: new FormControl(),
        deliveryContactPhone1: new FormControl(),
        deliveryTimeArrival: new FormControl(),
        etaDestination: new FormControl(),
        dem: new FormControl(),
        demDue: new FormControl(),
        demFreeLeft: new FormControl(),
        combileDetWithDem: new FormControl(),
        dateIssue: new FormControl(),
        remark: new FormControl(),
        bookingremark: new FormControl(),
        bookingStatus: new FormControl(),
        docSubmitDate: new FormControl(),
        docRLSDate: new FormControl(),
        docBrokerDate: new FormControl(),
        billType: new FormControl(),
        contractNo: new FormControl(),
        driverName: new FormControl(),
        driverPhone1: new FormControl(),
        truckPlateNo: new FormControl(),
        extraFeeCharge: new FormControl(),
        dlv: new FormControl(),
        mtBorder: new FormControl(),
        mtNotifyAgent: new FormControl(),
        agentPickedContainer: new FormControl(),
        det: new FormControl(),
        dateDetDue: new FormControl(),
        detFreeLeft: new FormControl(),
        totalQuantity: new FormControl(),
        containerNo: new FormControl(),
        containerSize: new FormControl(),
        btnAddContainer: new FormControl(),
        quantity: new FormControl(),
        gw: new FormControl(),
        gwUnitType: new FormControl(),
        cbm: new FormControl(),
        cbmUnitType: new FormControl(),
        quantityUnitType: new FormControl(),
        conDeliveryDate: new FormControl(new Date()),
        pickupDateFrmControl: new FormControl(),
        emptyDepoFrmCtrl: new FormControl(),
        subShipper: new FormControl(),
        subNotify: new FormControl(),
        subConsignee: new FormControl(),
        isBuyDutyTax: new FormControl(),
        isBuyDutyTaxType: new FormControl(),
      }
    )
    // this.loadPredata();
    // this.booking.eta = new Date();
    // this.booking.dem = 1;
  }

  // onDateEtaPODChange() {
  //   this.setDemurrageInfo()
  // }

  onDateDemDueChange() {
    if (this.booking.combileDetWithDem == true) {
      this.booking.det = this.booking.dem
      this.booking.detDue = this.booking.demDue
    }
  }

  // onDemurrageChange(val) {
  //   this.setDemurrageInfo();
  //   if (this.booking.combileDetWithDem == true) {
  //     this.booking.det = this.booking.dem
  //     this.booking.detDue = this.booking.demDue
  //   }
  // }
  // setDemurrageInfo() {
  //   this.booking.demDue = this.booking.etaPOD
  //   // input dem must greater day warning day
  //   if (this.booking.dem > 0 && this.booking.etaPOD != null) {
  //     this.booking.demDue = this._dateFormatPipe.addDays(new Date(this.booking.etaPOD), this.booking.dem - 1)
  //   }
  // }

  onCheckCombileChange(event) {
    this.onEditableDetention(event.checked)
  }

  onEditableDetention(checked: boolean) {
    if (checked == true) {
      this.bookingDetailForm.get("det").disable()
      this.bookingDetailForm.get("dateDetDue").disable()
      this.booking.det = this.booking.dem
      this.booking.detDue = this.booking.demDue
    }
    else {

      // if (this.booking.ETABorder != undefined) {
      //   this.booking.det = 0
      //   this.booking.detDue = this._dateFormatPipe.addDays(new Date(this.booking.ETABorder), this.booking.det - 1)
      // }

      //}
      this.bookingDetailForm.get("det").enable()
      this.bookingDetailForm.get("dateDetDue").enable()
    }
  }

  // onDetentionChange(val) {

  //   if (this.booking.det != 0) {
  //     if (this.booking.ETABorder != null) {
  //       this.booking.detDue = this._dateFormatPipe.addDays(new Date(this.booking.ETABorder), this.booking.det - 1)
  //     }
  //   } else {
  //     this.booking.det = 0
  //   }


  // }

  // event
  onLCLChanged(event) {
    this.setLCLChange()
  }

  //method
  setLCLChange() {
    if (this.booking.lcl == true) {
      this.bookingDetailForm.get("quantity").setValidators([Validators.required])
      this.bookingDetailForm.get("groupContainer").disable()
    }
    else {
      this.bookingDetailForm.get("quantity").setValidators([])
      this.bookingDetailForm.get("groupContainer").enable()
    }
  }
  //#endregion 

  //#region File Upload
  onClick_browseFile(event) {
    if (this.limit_file_upload > this.documents.length) {
      if (this.fileUpload) {
        this.fileUpload.nativeElement.click()
      }
    }
    else {
      this.matSnackbar.open("File upload is limited", "warning", { duration: 4000, });
    }
  }

  onInput(event) {
    this.invisbleImageLoading = false
  }

  // file browse
  onFileSelected(event) {
    if (event.target.files[0]) {
      this.invisbleImageLoading = false
      let files: FileList = event.dataTransfer ? event.dataTransfer.files : event.target.files;

      for (let i = 0; i < files.length; i++) {
        //  let fileName:String = files[0].name.toString();
        // let  fileType = fniles[0].type
        let element: File = files[i]
        let fileName = element.name.toString();
        let fileType = element.type
        if (this.isImage(fileType) == true) {
          this._ngxPicaService.resizeImage(element, 1000, 800)
            .subscribe((imageResized: File) => {
              let reader: FileReader = new FileReader();
              reader.addEventListener('load', (res: any) => {
                let document = new DocumentModel()
                // const uuid = Guid.create(); 
                //     document.IDGenerate = uuid.toString();
                document.bookingID = this.booking.ID
                document.file = res.target.result

                document.ext = document.file.substring(11, document.file.indexOf(";"));
                document.file = document.file.substring(document.file.indexOf("base64,") + 7, document.file.length);
                document.fileName = fileName
                let existFile = this.documents.filter(file => "" + file.fileName + file.ext == "" + fileName + document.ext)
                existFile.length == 0 ? this.documents.push(document) : this.matSnackbar.open("File is existed", "warning", { duration: 2000, });

                this.invisbleImageLoading = true
              }, false);
              reader.readAsDataURL(imageResized);
            }, (err: NgxPicaErrorInterface) => {
              throw err.err;
            });
        }
        else {
          let reader: FileReader = new FileReader();
          reader.addEventListener('load', (res: any) => {
            let document = new DocumentModel()
            document.bookingID = this.booking.ID
            document.file = res.target.result
            //  console.log(fileType.toLowerCase().includes(".document"))

            if (fileType.toLowerCase().includes(".document")) {
              document.ext = "docx";
            }
            else {
              document.ext = fileType.substring(fileType.indexOf("/") + 1, fileType.length);
            }
            document.file = document.file.substring(document.file.indexOf("base64,") + 7, document.file.length);

            document.fileName = fileName
            let existFile = this.documents.filter(file => "" + file.fileName + file.ext == "" + fileName + document.ext)
            existFile.length == 0 ? this.documents.push(document) : this.matSnackbar.open("File is existed", "warning", { duration: 2000, });

            this.invisbleImageLoading = true
          }, false);
          reader.readAsDataURL(element);
        }

      }

    }
    else {
      this.invisbleImageLoading = true
    }

  }

  clearInputElement() {
    this.fileUpload.nativeElement.value = ''
  }


  isMultiple(): boolean {
    return this.multiple
  }

  isImage(fileType) {
    return fileType.split('/')[0] == 'image'//returns true or false
  }


  onClick_deleteDocument(doc: DocumentModel): void {
    this.documentService.deleteDocument(doc.IDGenerate)
      .pipe(takeUntil(this.destroy$))
      .subscribe(res => {
        if (StatusCode.success == res.status) {
          let indexArray = this.documents.indexOf(doc)
          this.documents.splice(indexArray, 1)
          this.matSnackbar.open("Doucment Remove", res.status, {
            duration: 2000,
          });
        }
      })
  }

  onLoadDocument(bookingID: number): void {
    this.documentService.getListDocuments(bookingID)
      .pipe(takeUntil(this.destroy$))
      .subscribe(res => {
        if (res.status === StatusCode.success && res.body.length > 0) {
          this.documents = res.body;
        }
      });
  }

  onClick_ViewFile(doc: DocumentModel): void {
    //   var image = new Image();
    //   let ext = '';
    this.viewType = doc.ext
    window.open(Api.url + "/" + doc.folder + "/" + doc.IDGenerate + "." + doc.ext, '_blank');
  }

  onClickDownload() {
    this.booking.isDownload = true;
    this.printBookingPage.onPrintBooking(this.booking);
  }

  // On Click Print Booking Page
  onClickPrint() {
    this.booking.isDownload = false;
    this.printBookingPage.onPrintBooking(this.booking);
  }

  // ================== print booking using key ==================
  @HostListener('document:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent): void {
    if (event.ctrlKey && (event.key === 'p' || event.key === 'P' || event.key === 'ផ' || event.key === 'ភ')) {
      if (!this.isBilling && !this.isSaving) {
        this.onClickPrint();
      }
      event.preventDefault();

    } else if (event.key === "Escape") {
      this.router.navigate(["./bookings"]);
    }
  }

  //#region create new billing request
  onAddBilling(event?: MouseEvent) {
    (event?.target as HTMLElement)?.blur();
    let fileTypeCode = this.booking.fileType?.code ? this.booking.fileType.code : null;
    let fileType = this.booking.fileType ? " - " + this.booking.fileType.value : "";
    const dialogRef = this.dialog.open(BillingTypeDialogComponent, {
      width: '450px',
      data: {
        message: "Are you sure to create new Billing",
        title: "Select Billing Type " + fileType,
        fileTypeCode: fileTypeCode
      }
    });
    dialogRef.afterClosed()
      .pipe(takeUntil(this.destroy$))
      .subscribe(result => {
        if (result != null) {
          if (result.id === 1) {
            let billing = new BillingModuleRequest();
            billing.billingTypeID = result.billingType.ID;
            billing.billingType = result.billingType;
            billing.bookingID = this.booking.ID;
            billing.CKSNFile = this.booking.CKSNFile;
            billing.booking = this.booking;
            billing.exchangeRate = this.exchangeRate;
            billing.billingStatus = this.billingStatus;

            this.booking.billing.push(billing);
          }
        }
      })
  }

  // hide show button in booking form
  onClickChangeTap($event) {
    $event.index == 2 ? this.isBilling = true : this.isBilling = false;
  }

  onClick_remove(_element: BillingModuleRequest): void {
    this.isDisabled = true;
    setTimeout(() => { this.isDisabled = false; }, 0);
  }

  //#region Print Billing
  onClick_printBilling(billing: BillingModuleRequest): void {
    this.isDisabled = true;
    setTimeout(() => { this.isDisabled = false; }, 0);
    this.billingService.getBillingRequestByID(billing.ID)
      .pipe(takeUntil(this.destroy$))
      .subscribe(res => {
        if (res.status == StatusCode.success) {
          let print_billing = res.body[0] as BillingModuleRequest;
          print_billing.booking.container = print_billing.booking.container.filter(res => res.isActive == 1);
          this.print_page(print_billing);
        }
      })
  }

  //#region print page
  print_page(billing: BillingModuleRequest): void {
    const customerName = billing.billingTo ? billing.billingTo.name : billing.customerName;
    const deliveryPlace = this.showDeliveryPlaceList.filter(ele => ele.value.toLowerCase().includes(customerName.toLowerCase()));
    const invoiceBilling = this.showInvoiceBillingList.filter(ele => ele.value.toLowerCase().includes(customerName.toLowerCase()));
    this.getMandatoryData(billing);

    billing.isDeliveryPlace = deliveryPlace.length > 0;
    billing.isInvoiceBilling = invoiceBilling.length > 0;

    let status = billing.billingType.value.trim();
    if (status == Criterial.billing_type_taxinvoice) {
      // billing format customer Maersk 
      if (this.isTruckingFormat && this.isCustomerMaersk.length > 0) {
        this.printBillingService.onPrintBillingMaersk(billing, 1);
      } else {
        this.printBillingService.onPrintBillingTaxinvoice(billing, 1);
      }

    } else if (status == Criterial.billing_type_debitnot) {
      this.printBillingService.onPrintBillingDebitnot(billing, 1);

    } else if (status == Criterial.billing_type_reimbursement) {
      // billing format customer Maersk
      if (this.isTruckingFormat && this.isCustomerMaersk.length > 0) {
        this.printBillingService.onPrintBillingMaersk(billing, 1);
      } else {
        this.printBillingService.onPrintBillingReimbusement(billing, 1);
      }

    } else if (status == Criterial.billing_type_creditnote) {
      this.printBillingService.onPrintBillingCreditnote(billing, 1);

    } else if (status == Criterial.billing_type_creditnotetax) {
      this.printBillingService.onPrintBillingCreditnotetax(billing, 1);

    } else if (status == Criterial.billing_type_creditnotereimbusment) {
      this.printBillingService.onPrintBillingCriditnotereimbusement(billing, 1);
    }
  }

  getMandatoryData(billing: BillingModuleRequest): void {
    this.mandatoryData = billing.billingTo.mandatoryData?.filter(
      el => el.module.toLowerCase().includes(this.module.toLowerCase()) && el.isActive === true
    );
    this.isCustomerMaersk = this.mandatoryData?.filter(
      el => el.name.toLowerCase().includes(this.billingFormat.toLowerCase()) && el.requiredItem === true
    );
    this.isTruckingFormat = billing.formatType
      ? billing.formatType.value.toLowerCase().includes(Criterial.format_trucking.toLowerCase())
      : false;
  }

  // copy text
  copyToClipboard(text: string) {
    if (text) {
      this.clipboard.copy(text);
      this.matSnackbar.open("Copied", "Sucess", { duration: 3000 });
    }
  }

  onBillingSaved(_billing: BillingModuleRequest): void {
    // Reserved for post-save refresh logic
  }

  clearBroker1(): void {
    this.bookingDetailForm.get('broker')?.reset(null);
    this.booking.broker = null;
    this.booking.brokerID = null;
  }

  clearBroker2(): void {
    this.bookingDetailForm.get('broker2')?.reset(null);
    this.booking.broker2 = null;
    this.booking.broker2ID = null;
  }


}
