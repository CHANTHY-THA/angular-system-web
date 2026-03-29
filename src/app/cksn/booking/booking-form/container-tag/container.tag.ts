import { OnInit, OnDestroy, Component, Input, ViewChild, ElementRef, AfterViewInit, ChangeDetectorRef } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ContainerModel } from 'src/app/model/container.model';
import { PreData } from 'src/app/model/pre.data';
import { ComponentUtilities } from 'src/app/utilities/componentUtilities';
import { PredataService } from '../../../../services/predata/predata.service';
import { StatusCode } from '../../../../utilities/StatusCode';
import { Criterial } from '../../../../services/predata/criterial';
import { Range, CellCursorDirective, DataPosition } from './cellCursor';
import { Observable, Subject } from 'rxjs';
import { startWith, map, takeUntil } from 'rxjs/operators';
import { DateFormatPipe } from '../../../../utilities/DateFormatPipe';
import { MultipleDelivery } from '../../../../model/multipleDelivery.model';
import { NumberFormat } from '../../../../utilities/number.format';
import { NgEventBus } from 'ng-event-bus';
import { FormBuilder, FormControl, FormGroup } from '@angular/forms';
import { DryportService } from '../../../../services/dryport/dryport.service';
import { DryPortModel } from 'src/app/model/dryport.model';
import { MatDialog } from '@angular/material/dialog';
import { MultipleDropComponent } from '../multiple-drop/multiple-drop.component';
import { CustomerModel } from 'src/app/model/customer.model';
import { MandatoryCustomerModel } from 'src/app/model/mandatory_customer.model';

declare const $: any;
declare const L: any;

@Component({
    selector: 'container-tag',
    templateUrl: './container.tag.html',
    styleUrls: ['./container.tag.scss']
})
export class ContainerTag implements OnInit, AfterViewInit, OnDestroy {
    @Input() dataSource: ContainerModel[];
    @Input() customer: CustomerModel;

    @ViewChild(CellCursorDirective) cellCursor: CellCursorDirective;
    @ViewChild('table') table: ElementRef;
    conLostFocus: boolean = false;
    editCache = {};
    editCacheMultiDelivery: any = {};
    isEditingStatus = true;
    isCoppy = false;
    notPaste = true;
    isOnMultipleDrop = true;
    isClickMultiple = false;
    isAllContainer = false;
    module = "Booking";

    quantityUnitType: string;
    quantityUnitTypeID: number;
    quantityUnitTypeList: PreData[];
    containerSize: string;
    containerStatusID: number;
    containerSizeList: PreData[];
    gwUnitTypeList: PreData[];
    mandatoryData: MandatoryCustomerModel[] = [];

    conDetailForm: FormGroup;
    dryportTruckList: DryPortModel[];
    filterDryportLaden: Observable<DryPortModel[]>;
    filterDryportEmpty: Observable<DryPortModel[]>;
    gwUnitTypeID: number;
    gw: number = 0;
    cbm: number = 0;

    truckHandle: boolean = false;
    etaborderDate: any
    pickupDate: any
    deliveryDate: any
    clearanceDate: any
    containerNo: string
    freightNo: string
    containerNoDialog: string
    gwUnitType: string
    cbmUnitType: string
    quantity: number = 0;
    totalQuantity: number = 0
    totalGW: number = 0
    totalCBM: number = 0
    backUpContainer = []
    ladenDepo: string
    emptyDepo: string

    contactName: string = '';
    phoneContact: string = '';
    deliveryAddress: string = '';
    multipleDeliverDate: any;
    currentFocus: DataPosition

    // Pick Up Location map
    pickUpLatitude: number = null;
    pickUpLongitude: number = null;
    pickUpTempLat: number = null;
    pickUpTempLng: number = null;
    pickUpMapTargetRow: ContainerModel = null;
    pickUpMapTargetLabel: string = 'New Row';
    private pickUpMap: any = null;
    private pickUpMarker: any = null;

    pickUpTempAddress: string = '';
    pickUpTempAddressLoading: boolean = false;
    private rowAddressCache = new Map<string, string>();

    private readonly destroy$ = new Subject<void>();

    constructor(
        private readonly matSnackbar: MatSnackBar,
        private readonly predataService: PredataService,
        private readonly _dateFormatPipe: DateFormatPipe,
        private readonly eventBus: NgEventBus,
        private readonly formBuilder: FormBuilder,
        private readonly dryportService: DryportService,
        private readonly dialog: MatDialog,
        private readonly cdr: ChangeDetectorRef
    ) { }

    ngOnInit(): void {
        this.loadPreData();
        this.onGetAllDryPortList();
        this.onClick();
        this.initForm();
        document.addEventListener('keydown', e => {
            switch (e.code) {
                // case 'ArrowUp':
                // case 'ArrowDown':
                // case 'ArrowLeft':
                // case 'ArrowRight':
                case 'Tab':
                // case 'KeyZ':
                // case "Enter":
                case 'ShiftRight':
                case 'ShiftLeft':
                    e.preventDefault();
                    break;
            }
        })
    }

    initForm() {
        this.conDetailForm = this.formBuilder.group(
            {
                truckHandle: new FormControl(),
                containerNo: new FormControl(),
                freightNo: new FormControl(),
                quantity: new FormControl(),
                quantityUnitTypeID: new FormControl(),
                containerSize: new FormControl(),
                gw: new FormControl(),
                gwUnitTypeID: new FormControl(),
                cbm: new FormControl(),
                etaborderDate: new FormControl(),
                pickupDate: new FormControl(),
                deliveryDate: new FormControl(),
                clearanceDate: new FormControl(),
                ladenDepo: new FormControl(),
                emptyDepo: new FormControl(),
                preladenDepo: new FormControl(),
                preemptyDepo: new FormControl(),
                pickUpLocation: new FormControl()
            }
        )
    }

    ngAfterViewInit(): void {
        setTimeout(() => {
            this.getTotalQYGWCBM();
        }, 2000)
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    checkAllTruckHandle() {
        this.dataSource.forEach(con => con.truckHandle = this.truckHandle);
    }

    // =================== onclick add container=====================
    onClick_AddContainer() {
        let con = new ContainerModel();
        // con.truckHandle = this.truckHandle;
        con.containerNo = this.containerNo;
        con.freightNo = this.freightNo;
        con.containerStatusID = Criterial.containerStatus_Pending;
        con.containerSize = this.containerSize;
        con.quantity = this.quantity != undefined ? this.quantity : 0;
        con.key = ComponentUtilities.UUID();
        con.quantityUnitTypeID = this.quantityUnitTypeID;
        con.pickUpDate = this.pickupDate;
        con.deliveryDate = this.deliveryDate;
        con.etaborderDate = this.etaborderDate;
        con.clearanceDate = this.clearanceDate;
        con.quantityUnitType = this.quantityUnitTypeList.filter(rs => rs.ID == this.quantityUnitTypeID)[0];
        con.gwUnitTypeID = this.gwUnitTypeID;
        con.gwUnitType = this.gwUnitTypeList.filter(rs => rs.ID == this.gwUnitTypeID)[0];
        con.gw = this.gw != undefined ? this.gw : 0;
        con.cbm = this.cbm != undefined ? this.cbm : 0;

        let ladenDepo = this.dryportTruckList.filter(res => res.khName == this.ladenDepo)[0];
        let emptyDepo = this.dryportTruckList.filter(res => res.khName == this.emptyDepo)[0];

        ladenDepo != undefined ? con.ladenDepo = ladenDepo.khName : con.ladenDepo = '';
        emptyDepo != undefined ? con.emptyDepo = emptyDepo.khName : con.emptyDepo = '';

        con.pickUpLatitude = this.pickUpLatitude;
        con.pickUpLongitude = this.pickUpLongitude;

        let status = this.onValidateContainer(con);
        if (status) {
            this.dataSource.push(con);
            this.getTotalQYGWCBM();
            this.matSnackbar.open("Success", "success", {
                duration: 3000,
            });

            this.containerNo = '';
            this.freightNo = '';
            this.quantity = 0;
            this.gw = 0;
            this.cbm = 0;
            this.etaborderDate = '';
            this.pickupDate = '';
            this.deliveryDate = '';
            this.clearanceDate = '';
            this.emptyDepo = '';
            this.ladenDepo = '';
            this.conDetailForm.value.ladenDepo = '';
            this.conDetailForm.value.emptyDepo = '';
            this.pickUpLatitude = null;
            this.pickUpLongitude = null;
            this.loadPreData();
        }
    }

    onValidateContainer(container: ContainerModel) {
        let status = true;
        let isExistingData = this.dataSource.filter(con => con.containerNo == container.containerNo);
        let freightNo = "freightNo";
        let pickupDate = new Date(container.pickUpDate);
        let deliveryDate = new Date(container.deliveryDate);

        if (!this.customer) {
            status = false;
            this.matSnackbar.open("Customer is not selected, please select", "Close");
        }

        if (this.customer) {
            let isfreightNo = this.customer?.mandatoryData.filter(el => el.name.toLowerCase().includes(freightNo.toLowerCase()) && el.module.toLowerCase().includes(this.module.toLowerCase()) && el.requiredItem == true && el.isActive == true);
            if (isfreightNo.length > 0 && !container.freightNo) {
                this.matSnackbar.open("FreightNo# can't be empty", "Close");
                status = false;
            }
        }

        if (isExistingData.length > 0 && !this.notPaste) {
            status = false;
            this.matSnackbar.open("Container is existing at : " + isExistingData[0].containerNo, "Close");
        }

        if (container.containerNo == undefined || container.containerNo == "") {
            this.matSnackbar.open("Container# can't be empty", "Close");
            status = false;
        }

        if (container.quantity == undefined || container.quantity <= 0) {
            this.matSnackbar.open("Quantity must be greater than zero!", "Close");
            status = false;
        }

        if (container.gw == undefined || container.gw <= 0) {
            this.matSnackbar.open("GW must be greater than zero!", "Close");
            status = false;
        }

        if (container.cbm == undefined || container.cbm <= 0) {
            this.matSnackbar.open("CBM must be greater than zero", "Close");
            status = false;
        }

        if (deliveryDate < pickupDate) {
            this.matSnackbar.open("Delivery Date must be grater than or equal Pick up date!", "Close");
            status = false;
        }

        return status;
    }

    // ======================Remove container==========================
    onClick_deleteContainer(element: ContainerModel) {
        let indexArray = this.dataSource.indexOf(element)
        if (this.dataSource[indexArray].ID == undefined) {
            this.dataSource.splice(indexArray, 1)
            this.matSnackbar.open("Deleted", "success", {
                duration: 4000,
            });
        }
        else {
            this.dataSource[indexArray].isActive = 0;
            this.dataSource = this.dataSource.filter(res => res.isActive == 1);
            this.matSnackbar.open("Deleted", "success", {
                duration: 4000,
            });
        }
        this.getTotalQYGWCBM();

        let isExisting = this.backUpContainer.filter(con => con.containerNo == element.containerNo)
        if (isExisting.length == 0) {
            this.backUpContainer.push(element)
        }
    }

    /**On back methods */
    onBackContainer() {
        if (this.backUpContainer.length > 0) {
            this.backUpContainer.forEach(con => {
                con.isActive = 1
                let isExisting = this.dataSource.filter(c => c.containerNo.toLocaleLowerCase().trim() == con.containerNo.toLocaleLowerCase().trim())
                if (isExisting.length == 0) {
                    this.dataSource.push(con)
                    this.getTotalQYGWCBM();
                }
            })

            this.backUpContainer = [];
        }

    }

    // =====================calculate total QTY, CBM, GW========================
    getTotalQYGWCBM() {
        this.totalCBM = 0;
        this.totalQuantity = 0;
        this.totalGW = 0;

        this.dataSource.forEach(ele => {
            this.totalQuantity = this.totalQuantity + Number(ele.quantity);
            this.totalCBM = this.totalCBM + Number(ele.cbm);
            this.totalGW = this.totalGW + Number(ele.gw);

            this.totalQuantity = Number(this.totalQuantity.toFixed(6));
            this.totalCBM = Number(this.totalCBM.toFixed(6));
            this.totalGW = Number(this.totalGW.toFixed(6));
        })
    }

    rowSelected: ContainerModel;
    onEditEven(row: ContainerModel) {
        //==========coppy and paste don't create new row============
        this.isCoppy = true;
        this.isEditingStatus = false;
        // this.loadPreData();
        row.pickUpDate = this._dateFormatPipe.formatdate(row.pickUpDate, 'yyyy-MM-ddThh:mm');
        row.deliveryDate = this._dateFormatPipe.formatdate(row.deliveryDate, 'yyyy-MM-ddThh:mm');
        row.etaborderDate = this._dateFormatPipe.formatdate(row.etaborderDate, 'yyyy-MM-ddThh:mm');
        row.clearanceDate = this._dateFormatPipe.formatdate(row.clearanceDate, 'yyyy-MM-ddThh:mm');

        if (this.rowSelected == undefined) {
            this.rowSelected = row
        }
        if (this.rowSelected == row) {
            this.rowSelected.editing = true
        }
        else {
            this.rowSelected.editing = false
            row.editing = true
            this.rowSelected = row
        }

        this.setViewFocus();
    }

    onCellClick(row: ContainerModel) {
        if (this.rowSelected != undefined) {
            // apply pre data
            this.dataSource.find(el => el == this.rowSelected).quantityUnitType = this.quantityUnitTypeList.find(el => el.ID == this.rowSelected.quantityUnitTypeID)
            this.dataSource.find(el => el == this.rowSelected).gwUnitType = this.gwUnitTypeList.find(el => el.ID == this.rowSelected.gwUnitTypeID)
            // this.dataSource.filter(el => el == this.rowSelected)[0].cbmUnitType = this.cbmUnitTypeList.filter(el => el.ID == this.rowSelected.cbmUnitTypeID)[0]

            if (this.rowSelected.editing &&
                this.rowSelected.ladenDepo != null &&
                this.rowSelected.emptyDepo != null
            ) {

                let laden = this.dryportTruckList.filter(el => el.khName.toLocaleLowerCase().trim() == this.rowSelected.ladenDepo.toLocaleLowerCase().trim())
                let empty = this.dryportTruckList.filter(el => el.khName.toLocaleLowerCase().trim() == this.rowSelected.emptyDepo.toLocaleLowerCase().trim())

                this.dataSource.find(el => el == this.rowSelected).ladenDepo = (laden.length == 1 && laden.length > 0) ? laden[0].khName : ''
                this.dataSource.find(el => el == this.rowSelected).emptyDepo = (empty.length == 1 && empty.length > 0) ? empty[0].khName : ''
            }

        }
        this.dataSource.filter(el => {
            if (el.containerNo != row.containerNo) {
                el.editing = false
                this.getTotalQYGWCBM();
            }
        })

        if (this.rowSelected != undefined) {
            if (this.rowSelected.editing == false) {
                this.isEditingStatus = true;
                // this.loadPreData();
            }
        }
    }

    //click save container
    onEnter(row: ContainerModel) {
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

        this.getTotalQYGWCBM();
    }

    focusout(row) {
        row.editing = false
    }

    numberOnly(event): boolean {
        const charCode = (event.which) ? event.which : event.keyCode;
        if (charCode > 31 && (charCode < 46 || charCode > 57)) {
            return false;
        }
        return true;
    }

    // ==================Add data==================
    onPaste() {
        this.isCoppy = false;
        this.notPaste = true;
        this.isOnMultipleDrop = false
    }

    onNotPaste() {
        this.notPaste = false;
    }

    // ==========================On data paste event==========================
    onDataPaste($event: any) {
        let isNotMatchContainer = true;
        let existingData = false;
        let countExit = 0;
        if (this.notPaste) {
            let pos = this.cellCursor.selected as Range;
            let dataPaste = $event.dataPaste;
            if (dataPaste[0][0] != "" || dataPaste[0][0] == '\r') {
                dataPaste.splice(-1, 1);
            }

            if (pos == undefined || dataPaste == undefined) return
            if (pos.start.col == undefined) return;

            // =========================Row of index================================
            for (let rowIndex = 0; rowIndex < dataPaste.length; rowIndex++) {
                let m: ContainerModel;
                let isExisting: any = [];
                // m = this.dataSource.filter(el => el.containerNo == dataPaste[rowIndex][0])[0] // old version
                // console.log(dataPaste[rowIndex].length);

                if (dataPaste[rowIndex][1] != undefined) {
                    isExisting = this.dataSource.filter(el => el.containerNo.toLocaleLowerCase().trim() == dataPaste[rowIndex][1].toLocaleLowerCase().trim());
                }

                if (dataPaste[rowIndex].length == 2) {
                    for (let index = 1; index <= this.dataSource.length; index++) {
                        if (index == dataPaste[rowIndex][0] && isExisting.length == 0) {
                            m = this.dataSource[index - 1]
                            m.containerNo = ('' + dataPaste[rowIndex][1]).replace(",", "").trim();
                            // console.log(m.containerNo);
                        }
                    }

                } else {
                    m = this.dataSource.find(el => el.containerNo.toLocaleLowerCase().trim() == dataPaste[rowIndex][0].toLocaleLowerCase().trim()) // new version
                }

                /**
                 * Check the container if no ID create new one else edit
                 */
                if (m == undefined) {
                    m = new ContainerModel();
                    m.key = ComponentUtilities.UUID();
                }

                // console.log(isExisting);

                if (dataPaste[rowIndex].length > 2) {
                    // past new container information
                    if (dataPaste[rowIndex].length < 15 && dataPaste[rowIndex].length > 2) {
                        // ========================Column of index================================
                        for (let colIndex = 0; colIndex < dataPaste[rowIndex].length; colIndex++) {
                            // if (dataPaste[rowIndex][colIndex] == '') continue
                            let valCol = ('' + dataPaste[rowIndex][colIndex]).replace(",", "").trim();
                            // console.log(valCol);

                            switch (colIndex) {
                                case 0:
                                    m.containerNo = valCol
                                    break;
                                case 1:
                                    m.freightNo = valCol
                                    break;
                                case 2:
                                    m.quantity = '' + valCol == '' ? 1 : NumberFormat.isNumber(valCol) == true ? Number(valCol) : 0;
                                    break;
                                case 3:
                                    m.quantityUnitType = dataPaste[rowIndex][3].trim();
                                    break;
                                case 4:
                                    m.containerSize = dataPaste[rowIndex][4].trim();
                                    break;
                                case 5:
                                    m.gw = '' + valCol == '' ? 1 : NumberFormat.isNumber(valCol) == true ? Number(valCol) : 0;
                                    break;
                                case 6:
                                    m.gwUnitType = dataPaste[rowIndex][6].trim();
                                    break;
                                case 7:
                                    m.cbm = NumberFormat.isNumber(valCol) == true ? Number(valCol) : 0;
                                    break;
                                case 8:
                                    m.etaborderDate = dataPaste[rowIndex][8].trim();
                                    break;
                                case 9:
                                    m.clearanceDate = dataPaste[rowIndex][9].trim();
                                    break;
                                case 10:
                                    m.pickUpDate = dataPaste[rowIndex][10].trim();
                                    break;
                                case 11:
                                    m.deliveryDate = dataPaste[rowIndex][11].trim();
                                    break;
                                case 12:
                                    m.preladenDepo = '' + valCol
                                    break;
                                case 13:
                                    m.preemptyDepo = '' + valCol
                                    break;
                            }
                        }

                        //================Replace The container By index===============
                    } else if (dataPaste[rowIndex].length >= 15) {
                        for (let colIndex = 1; colIndex <= this.dataSource.length; colIndex++) {
                            if (colIndex == dataPaste[rowIndex][0] && isExisting.length == 0) {
                                dataPaste[rowIndex].splice(0, 1);
                                m = this.dataSource[colIndex - 1];
                                m.ladenDepo = '';
                                m.emptyDepo = '';

                                for (let colIndex = 0; colIndex < dataPaste[rowIndex].length; colIndex++) {
                                    let valCol = ('' + dataPaste[rowIndex][colIndex]).replace(",", "").trim();
                                    // console.log(valCol);

                                    switch (colIndex) {
                                        case 0:
                                            m.containerNo = valCol
                                            break;
                                        case 1:
                                            m.freightNo = valCol
                                            break;
                                        case 2:
                                            m.quantity = '' + valCol == '' ? 1 : NumberFormat.isNumber(valCol) == true ? Number(valCol) : 0;
                                            break;
                                        case 3:
                                            m.quantityUnitType = dataPaste[rowIndex][3].trim();
                                            break;
                                        case 4:
                                            m.containerSize = dataPaste[rowIndex][4].trim();
                                            break;
                                        case 5:
                                            m.gw = '' + valCol == '' ? 1 : NumberFormat.isNumber(valCol) == true ? Number(valCol) : 0;
                                            break;
                                        case 6:
                                            m.gwUnitType = dataPaste[rowIndex][6].trim();
                                            break;
                                        case 7:
                                            m.cbm = NumberFormat.isNumber(valCol) == true ? Number(valCol) : 0;
                                            break;
                                        case 8:
                                            m.etaborderDate = dataPaste[rowIndex][8].trim();
                                            break;
                                        case 9:
                                            m.clearanceDate = dataPaste[rowIndex][9].trim();
                                            break;
                                        case 10:
                                            m.pickUpDate = dataPaste[rowIndex][10].trim();
                                            break;
                                        case 11:
                                            m.deliveryDate = dataPaste[rowIndex][11].trim();
                                            break;
                                        case 12:
                                            m.preladenDepo = '' + valCol
                                            break;
                                        case 13:
                                            m.preemptyDepo = '' + valCol
                                            break;
                                    }
                                }
                            }
                        }
                    }

                    //============Check values if undefined========
                    if (m.quantityUnitType == undefined) {
                        m.quantityUnitTypeID = this.quantityUnitTypeList[0].ID
                        m.quantityUnitType = this.quantityUnitTypeList[0]
                    } else {
                        for (let index in this.quantityUnitTypeList) {
                            if (dataPaste[rowIndex][3].toLowerCase().trim() == this.quantityUnitTypeList[index].value.toLowerCase().trim()) {
                                m.quantityUnitType = this.quantityUnitTypeList[index]
                                m.quantityUnitTypeID = this.quantityUnitTypeList[index].ID
                            }
                        }
                    }

                    if (m.containerSize != undefined) {
                        let iscontainer = true;
                        for (let index in this.containerSizeList) {
                            if (dataPaste[rowIndex][4].toLowerCase().trim() == this.containerSizeList[index].value.toLowerCase().trim()) {
                                iscontainer = false
                                m.containerSize = this.containerSizeList[index].value
                                this.containerSize = this.containerSizeList[index].value
                            } else if (iscontainer) {
                                m.containerSize = ''
                                this.containerSize = ''
                            }
                        }
                    } else if (dataPaste.length > 1) {
                        m.containerSize = this.containerSizeList[0].value
                        this.containerSize = this.containerSizeList[0].value
                    }

                    if (m.gwUnitType == undefined) {
                        m.gwUnitType = this.gwUnitTypeList[0]
                        m.gwUnitTypeID = this.gwUnitTypeList[0].ID
                    } else {
                        for (let index in this.gwUnitTypeList) {
                            if (dataPaste[rowIndex][6].toLowerCase().trim() == this.gwUnitTypeList[index].value.toLowerCase().trim()) {
                                m.gwUnitType = this.gwUnitTypeList[index]
                                m.gwUnitTypeID = this.gwUnitTypeList[index].ID
                            }
                        }
                    }

                    if (m.preladenDepo != undefined) {
                        for (let index in this.dryportTruckList) {
                            if (dataPaste[rowIndex][12].toLocaleLowerCase().trim() == this.dryportTruckList[index].khName.toLocaleLowerCase().trim()) {
                                m.ladenDepo = this.dryportTruckList[index].khName.trim()
                            }
                        }
                    }

                    if (m.preemptyDepo != undefined) {
                        for (let index in this.dryportTruckList) {
                            if (dataPaste[rowIndex][13].toLocaleLowerCase().trim() == this.dryportTruckList[index].khName.toLocaleLowerCase().trim()) {
                                m.emptyDepo = this.dryportTruckList[index].khName.trim()
                            }
                        }
                    }

                    if (m.quantity == undefined || m.quantity <= 0) {
                        m.quantity = 1;
                    }

                    if (m.gw == undefined || m.gw <= 0) {
                        m.gw = 1;
                    }

                    if (m.cbm == undefined || m.cbm <= 0) {
                        m.cbm = 1;
                    }
                }

                let index: any = []
                if (m.containerNo != undefined) {
                    index = this.dataSource.findIndex(el => el.containerNo.toLocaleLowerCase().trim() == m.containerNo.toLocaleLowerCase().trim())
                    // isExisting = this.dataSource.filter(el => el.containerNo.toLocaleLowerCase().trim() == m.containerNo.toLocaleLowerCase().trim())
                }

                // ======================Existing data==========================
                if (isExisting.length > 0) {
                    countExit++;
                    existingData = true;
                    this.matSnackbar.open("Container has been replace!", "success", {
                        duration: 4000,
                    });
                } else {
                    if (m.containerNo == '' || dataPaste[rowIndex][0] == '\r') {
                        this.matSnackbar.open("Container# can't be null", "Invalid", {
                            duration: 4000,
                        });
                    }
                }

                // =================Add the container with data past==================
                let status = this.onValidateContainer(m);
                if (status) {
                    if (
                        ((index == -1 && dataPaste.length != 1) || (index == -1 && this.isCoppy == false && dataPaste[rowIndex].length != 1)) &&
                        (m.containerNo != "" && dataPaste[rowIndex][0] != '\r') &&
                        (m.containerSize != '' && m.quantityUnitType.value != undefined && m.gwUnitType.value != undefined)
                    ) {

                        this.dataSource.push(m);
                        if (isNotMatchContainer && existingData == false) {
                            this.matSnackbar.open("Success", "success", {
                                duration: 3000,
                            });
                        }

                    } else {
                        this.dataSource[index] = m
                        if (dataPaste[rowIndex].length > 2 &&
                            (this.containerSize == '' || m.quantityUnitType.value == undefined ||
                                m.gwUnitType.value == undefined)
                        ) {
                            isNotMatchContainer = false
                        }
                    }
                }

                this.getTotalQYGWCBM();
                this.resetContainerPassValue();
            }
        } else if ($event.dataPaste[0].length != 1) {
            this.resetContainerPassValue();
            this.getTotalQYGWCBM();
            this.matSnackbar.open("Wrong input Container#, Please input in CTN No", "Invalid", {
                duration: 4000,
            });
        }
    }

    resetContainerPassValue() {
        setTimeout(() => {
            this.containerNo = "";
            this.freightNo = "";
            this.quantity = 0;
            this.gw = 0;
            this.cbm = 0;
            this.emptyDepo = "";
            this.ladenDepo = "";
        }, 100)
    }

    onKeyPressEvent($event) {
        //  console.log($event);
        switch ($event.key) {
            case 'Enter':

                let con = this.dataSource.filter(e => e.containerNo.trim().toLowerCase() == $event.cellVal.trim().toLowerCase());

                if (con.length > 0) {
                    // con[0].etaborderDate = this._dateFormatPipe.formatdate(con[0].etaborderDate, 'yyyy-MM-ddThh:mm');
                    // con[0].pickUpDate = this._dateFormatPipe.formatdate(con[0].pickUpDate, 'yyyy-MM-ddThh:mm');
                    // con[0].deliveryDate = this._dateFormatPipe.formatdate(con[0].deliveryDate, 'yyyy-MM-ddThh:mm');
                    // con[0].clearanceDate = this._dateFormatPipe.formatdate(con[0].clearanceDate, 'yyyy-MM-ddThh:mm');
                    // con[0].editing = true;
                    // this.setViewFocus();
                    // this.isEditingStatus = true;
                    // this.loadPreData();
                }
                else {
                    // if user press enter again
                    con = this.dataSource.filter(e => e.editing == true);
                    if (con.length > 0) {
                        con[0].editing = false;
                        let laden = this.dryportTruckList.filter(len => len.khName == con[0].ladenDepo)
                        let empty = this.dryportTruckList.filter(len => len.khName == con[0].emptyDepo)
                        con[0].ladenDepo = laden.length > 0 ? laden[0].khName : ''
                        con[0].emptyDepo = empty.length > 0 ? empty[0].khName : ''
                    }
                }
                this.getTotalQYGWCBM();
                break;
            case 'Tab':
                let conTab = this.dataSource.filter(e => e.editing == true);
                if (conTab.length > 0) {
                    this.setViewFocus();
                }

                this.setViewFocus(); // add setViewFocus

                break;

            case 'ArrowUp':
                // console.log(this.currentFocus)
                break;

            case 'ArrowDown':
                // console.log(this.currentFocus)
                break;

            case 'ArrowLeft':
                this.setViewFocus();
                break;

            case 'ArrowRight':
                this.setViewFocus();
                break;

            case 'KeyZ':
                this.onBackContainer();
                break;

        }
    }

    setViewFocus() {
        setTimeout(() => {
            try {
                this.table.nativeElement.tBodies[0].rows[this.cellCursor.selected.cursor.row]
                    .cells[this.cellCursor.selected.cursor.col]
                    .children[0].focus()
                // holde current focus
                this.currentFocus = this.cellCursor.selected.cursor
            } catch (error) {
            }
        }, 250)
    }


    //  load predata
    loadPreData() {
        this.predataService.getPreDefinedsByCriterial(Criterial.container_size).pipe(takeUntil(this.destroy$)).subscribe(res => {
            if (res.status == StatusCode.success && res.body.length > 0) {
                this.containerSizeList = res.body;
                this.conDetailForm.get("containerSize").setValue(this.containerSizeList[0].value);
            }
        })

        this.predataService.getPreDefinedsByCriterial(Criterial.quantity_unit_type).pipe(takeUntil(this.destroy$)).subscribe(res => {
            if (res.status == StatusCode.success && res.body.length > 0) {
                this.quantityUnitTypeList = res.body;
                this.conDetailForm.get("quantityUnitTypeID").setValue(this.quantityUnitTypeList[0].ID);
            }
        })

        this.predataService.getPreDefinedsByCriterial(Criterial.gw_unit_type).pipe(takeUntil(this.destroy$)).subscribe(res => {
            if (res.status == StatusCode.success && res.body.length > 0) {
                this.gwUnitTypeList = res.body;
                this.conDetailForm.get("gwUnitTypeID").setValue(this.gwUnitTypeList[0].ID);
            }
        })
    }

    // get drop of laden & empty
    onGetAllDryPortList() {
        this.dryportService.getAllDryPortList().pipe(takeUntil(this.destroy$)).subscribe(res => {
            if (res.status == StatusCode.success && res.body.length > 0) {
                this.dryportTruckList = res.body;
                if (this.isEditingStatus) {
                    this.filterDryportLaden = this.conDetailForm.get('ladenDepo').valueChanges.pipe(
                        startWith(''),
                        map(value => typeof value === 'string' ? value : value ? value.name : ''),
                        map(name => name ? this.onfilterladencontainer(name) : this.dryportTruckList.slice())
                    )

                    this.filterDryportEmpty = this.conDetailForm.get('emptyDepo').valueChanges.pipe(
                        startWith(''),
                        map(value => typeof value === 'string' ? value : value ? value.name : ''),
                        map(name => name ? this.onfilteremptycontainer(name) : this.dryportTruckList.slice())
                    )

                } else {
                    this.filterDryportLaden = this.conDetailForm.get('preladenDepo').valueChanges.pipe(
                        startWith(''),
                        map(value => typeof value === 'string' ? value : value ? value.name : ''),
                        map(name => name ? this.onfilterladencontainer(name) : this.dryportTruckList.slice())
                    )

                    this.filterDryportEmpty = this.conDetailForm.get('preemptyDepo').valueChanges.pipe(
                        startWith(''),
                        map(value => typeof value === 'string' ? value : value ? value.name : ''),
                        map(name => name ? this.onfilteremptycontainer(name) : this.dryportTruckList.slice())
                    )
                }
            }
        })
    }

    onfilterladencontainer(laden: string): DryPortModel[] { return this.dryportTruckList.filter(len => (len.khName + "" + len.engName).toLowerCase().includes(laden.toLowerCase())) }
    onfilteremptycontainer(empty: string): DryPortModel[] { return this.dryportTruckList.filter(em => (em.khName + "" + em.engName).toLowerCase().includes(empty.toLowerCase())) }

    displayFnLadenContainer(ladendryport: DryPortModel) { return ladendryport ? ladendryport : undefined; }
    displayFnEmptyContainer(emptydryport: DryPortModel) { return emptydryport ? emptydryport : undefined; }

    onCheckDepo() {
        this.isEditingStatus = true;
        this.onGetAllDryPortList();
    }

    onCheckPreDepo() {
        this.isEditingStatus = false;
        this.onGetAllDryPortList();
    }

    // ==================================MULTI DROP DELIVER=====================================
    multiDelivery: MultipleDelivery[] = []
    refCon: { ID: number | undefined; key: string }
    public minMultiDropDate = new Date()

    onClick() {
        this.eventBus.cast('cellCursor', { hasFocus: false, mdclick: true });
    }

    // click open multiple delivery
    onClick_openMultiDelivery(container: ContainerModel) {

        setTimeout(() => {
            this.eventBus.cast('cellCursor', { hasFocus: false, mdclick: true });
        }, 100)

        this.containerNoDialog = container.containerNo;
        this.multiDelivery = container.multiDelivery;
        this.refCon = { ID: container.ID, key: container.key }

        this.dialog.open(MultipleDropComponent, {
            width: '90%',
            maxWidth: '90%',
            position: {
                left: '115px'
            },
            panelClass: 'full-screen-dialog',
            data: {
                dataSource: this.dataSource,
                containerNo: container.containerNo,
                container: container,
                refCon: this.refCon
            },
            disableClose: false
        });

        // dialogRef.afterClosed().subscribe(result => {
        //     if (result) {
        // let indexCon = this.dataSource.findIndex(item => item.key == this.refCon.key);
        // this.multiDelivery = result;
        // this.dataSource[indexCon].multiDelivery = this.multiDelivery;
        //     } else {
        //         console.log("Dialog was closed without data.");
        //     }
        // })

        // const index = this.dataSource.findIndex(item => item.key == this.refCon.key);
        // $("#multiDropDialog").modal('toggle');
        // $(this).css("z-index", parseInt($('.modal-backdrop').css('z-index')) + 1);

        // if delivery is not empty, then use cache data only
        // if (container.ID != undefined) {
        //     this.minMultiDropDate = this.dataSource[index].deliveryDate
        //     this.containerService.getMultiDropByContainers(container.ID, '1').subscribe(res => {
        //         if (res.status == StatusCode.success) {
        //             if (res.body.length > 0) {

        //                 this.multiDeliverys = []
        //                 if (this.dataSource[index].multiDelivery != undefined) {
        //                     let newData = this.dataSource[index].multiDelivery.filter(f => f.ID == undefined)
        //                     this.dataSource[index].multiDelivery = newData
        //                 }
        //                 else {
        //                     this.dataSource[index].multiDelivery = []
        //                 }

        //                 res.body.forEach(ele => {
        //                     ele.key = ComponentUtilities.UUID()
        //                     this.dataSource[index].multiDelivery.push(ele)
        //                 })
        //                 this.multiDeliverys = this.dataSource[index].multiDelivery
        //                 this.updateEditCacheMultiDelivery('')
        //             }
        //             else {
        //                 if (container.multiDelivery == undefined || container.multiDelivery.length == 0) {
        //                     this.dataSource[index].multiDelivery = []
        //                     this.multiDeliverys = []
        //                 }
        //                 else {
        //                     this.multiDeliverys = container.multiDelivery
        //                     this.dataSource[index].multiDelivery = JSON.parse(JSON.stringify(container.multiDelivery)) as MultipleDelivery[]
        //                 }
        //             }

        //         }
        //         else {

        //             let mulTil = this.dataSource[index].deliveryDate;

        //             if (mulTil != undefined) {
        //                 Object.assign(this.multiDeliverys, this.dataSource[index].multiDelivery)
        //                 this.minMultiDropDate = this.dataSource[index].deliveryDate
        //             }
        //             else {
        //                 this.dataSource[index].multiDelivery = []
        //                 this.minMultiDropDate = new Date()
        //             }
        //         }

        //     });

        // }
        // else {
        //     if (container.multiDelivery == undefined || container.multiDelivery.length == 0) {
        //         this.dataSource[index].multiDelivery = []
        //         this.multiDeliverys = []
        //     }
        //     else {
        //         this.multiDeliverys = container.multiDelivery
        //         this.dataSource[index].multiDelivery = JSON.parse(JSON.stringify(container.multiDelivery)) as MultipleDelivery[]
        //     }
        // }
    }

    // ============================Multiple drop datapaste==============================
    OnMultipledrop() {
        this.isOnMultipleDrop = true
    }

    // Past multiple drop
    onMultipleDrop($event) {
        let dataPaste = $event.dataPaste;
        if (dataPaste[0].length != 1 && this.isOnMultipleDrop) {
            if (dataPaste[0][0] != "" || dataPaste[0][0] == '\r') {
                dataPaste.splice(-1, 1)
            }

            for (let rowIndex in dataPaste) {
                let multi = new MultipleDelivery();
                multi.isActive = 1
                multi.contactName = dataPaste[rowIndex][0]
                multi.phoneContact = dataPaste[rowIndex][1]
                multi.address = dataPaste[rowIndex][2]
                multi.deliveryDate = dataPaste[rowIndex][3]

                if (multi.contactName == '' || dataPaste[rowIndex][0] == '\r') {
                    this.matSnackbar.open("Something wrong when add multi droup", "Invalid", {
                        duration: 4000,
                    });
                }

                if (dataPaste[rowIndex].length >= 3 &&
                    ((dataPaste[rowIndex][0] != '\r' && dataPaste[rowIndex][0] != '') &&
                        (dataPaste[rowIndex][1] != '\r' && dataPaste[rowIndex][1] != '') &&
                        (dataPaste[rowIndex][2] != '\r' && dataPaste[rowIndex][2] != '') &&
                        (dataPaste[rowIndex][3] != '\r' && dataPaste[rowIndex][3] != ''))
                ) {

                    // push multiple to container
                    if (this.isAllContainer) {
                        this.dataSource.forEach(con => {
                            multi.key = ComponentUtilities.UUID();
                            if (con.multiDelivery.length < 1) {
                                con.multiDelivery.push(multi);
                                this.updateEditCacheMultiDelivery(multi.key);
                                this.matSnackbar.open("Success", "success", {
                                    duration: 4000,
                                });
                            }
                        })

                    } else {
                        const index = this.dataSource.findIndex(item => item.key == this.refCon.key);
                        if (this.dataSource[index].multiDelivery.length < 1) {
                            multi.key = ComponentUtilities.UUID();
                            this.dataSource[index].multiDelivery.push(multi)
                            this.multiDelivery = this.dataSource[index].multiDelivery
                            this.updateEditCacheMultiDelivery(multi.key)
                            this.matSnackbar.open("Success", "success", {
                                duration: 4000,
                            });

                        } else {
                            this.matSnackbar.open("You can not add multiple more than one!", "Invalid", {
                                duration: 4000,
                            });
                        }
                    }
                }
                this.resetMultiple();
            }
        }
    }

    resetMultiple() {
        setTimeout(() => {
            this.contactName = ""
            this.phoneContact = ""
            this.deliveryAddress = ""
            this.multipleDeliverDate = ""
        }, 100)
    }

    // ======================Multi Delivery=========================
    onClick_AddMultiDelivery() {
        if (this.contactName && this.phoneContact && this.deliveryAddress && this.multipleDeliverDate) {
            // add multiple drop
            if (this.isAllContainer) {
                this.dataSource.forEach(con => {
                    let multi = new MultipleDelivery();
                    multi.contactName = this.contactName
                    multi.phoneContact = this.phoneContact
                    multi.address = this.deliveryAddress
                    multi.deliveryDate = this.multipleDeliverDate
                    multi.key = ComponentUtilities.UUID()
                    multi.isActive = 1
                    if (con.multiDelivery.length < 1) {
                        con.multiDelivery.push(multi);
                    }
                })

                // this.matSnackbar.open("Success", "success", {
                //     duration: 3000,
                // });

            } else {
                let multi = new MultipleDelivery();
                multi.contactName = this.contactName
                multi.phoneContact = this.phoneContact
                multi.address = this.deliveryAddress
                multi.deliveryDate = this.multipleDeliverDate
                multi.key = ComponentUtilities.UUID()
                multi.isActive = 1
                const index = this.dataSource.findIndex(item => item.key == this.refCon.key);
                if (this.dataSource[index].multiDelivery.length < 1) {
                    this.dataSource[index].multiDelivery.push(multi)
                    this.multiDelivery = this.dataSource[index].multiDelivery
                    this.updateEditCacheMultiDelivery(multi.key)
                    this.matSnackbar.open("Success", "success", {
                        duration: 3000,
                    });

                } else {
                    this.matSnackbar.open("You can not add multiple more than one!", "Invalid", {
                        duration: 4000,
                    });
                }
            }
        }
    }

    updateEditCacheMultiDelivery(mKey): void {
        const index = this.dataSource.findIndex(item => item.key == this.refCon.key);
        this.dataSource[index].multiDelivery.forEach(item => {

            if (!this.editCacheMultiDelivery[item.key]) {
                this.editCacheMultiDelivery[item.key] = {
                    edit: false,
                    data: item
                };
            }
        });

        //Object.assign(this.dataSource[index].multiDelivery,this.multiDeliverys)
    }

    // ===============================Delete Multi drop===========================
    onClick_deleteMultiDelivery(row: MultipleDelivery) {
        let indexCon = this.dataSource.findIndex(item => item.key == this.refCon.key);
        let indexMultiple = this.multiDelivery.indexOf(row);

        if (this.multiDelivery[indexMultiple].ID == undefined) {
            this.multiDelivery.splice(indexMultiple, 1)
            this.matSnackbar.open("Deleted", "success", {
                duration: 4000,
            });

        } else {

            this.multiDelivery[indexMultiple].isActive = 0;
            this.multiDelivery = this.multiDelivery.filter(res => res.isActive == 1);
            this.dataSource[indexCon].multiDelivery = this.multiDelivery;
            this.matSnackbar.open("Deleted", "success", {
                duration: 4000,
            });
        }
    }


    onOpenPickUpMap(row: ContainerModel | null) {
        this.pickUpMapTargetRow = row;
        this.pickUpMapTargetLabel = row ? (row.containerNo || 'Row') : 'New Row';
        this.ladenDepo = row ? (row?.ladenDepo || '').toString() : '';
        this.pickUpTempLat = row ? row.pickUpLatitude : this.pickUpLatitude;
        this.pickUpTempLng = row ? row.pickUpLongitude : this.pickUpLongitude;
        this.pickUpTempAddress = '';

        $('#pickUpMapDialog').modal('show');
        setTimeout(() => {
            this.initPickUpMap();
            if (this.pickUpTempLat) this.updateTempAddress();
        }, 300);
    }

    private async reverseGeocode(lat: number, lng: number): Promise<string> {
        try {
            const res = await fetch(
                `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=en`
            );
            const data = await res.json();
            return data.display_name || '';
        } catch {
            return '';
        }
    }

    private async updateTempAddress() {
        if (!this.pickUpTempLat || !this.pickUpTempLng) {
            this.pickUpTempAddress = '';
            return;
        }
        this.pickUpTempAddressLoading = true;
        this.cdr.detectChanges();
        this.pickUpTempAddress = await this.reverseGeocode(this.pickUpTempLat, this.pickUpTempLng);
        this.pickUpTempAddressLoading = false;
        this.cdr.detectChanges();
    }

    async onPickUpLocationHover(row: ContainerModel) {
        if (!row.pickUpLatitude || !row.pickUpLongitude) return;
        const key = `${row.pickUpLatitude},${row.pickUpLongitude}`;
        if (!this.rowAddressCache.has(key)) {
            const addr = await this.reverseGeocode(row.pickUpLatitude, row.pickUpLongitude);
            this.rowAddressCache.set(key, addr);
            (row as any)._pickUpAddress = addr;
            this.cdr.detectChanges();
        }
    }

    private pickUpPinIcon(): any {
        return L.divIcon({
            html: `<span class="material-icons map-pin-icon map-pin-active">place</span>`,
            className: 'map-pin-wrapper',
            iconSize: [36, 36],
            iconAnchor: [18, 36],
            popupAnchor: [0, -36]
        });
    }

    private initPickUpMap() {
        if (this.pickUpMap) { this.pickUpMap.remove(); this.pickUpMap = null; this.pickUpMarker = null; }

        const lat = this.pickUpTempLat || 11.5564;
        const lng = this.pickUpTempLng || 104.9282;

        this.pickUpMap = L.map('pickUpMap').setView([lat, lng], 14);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap', maxZoom: 19
        }).addTo(this.pickUpMap);

        if (this.pickUpTempLat) {
            this.pickUpMarker = L.marker([this.pickUpTempLat, this.pickUpTempLng], { draggable: true, icon: this.pickUpPinIcon() }).addTo(this.pickUpMap);
            this.pickUpMarker.on('dragend', (e: any) => {
                this.pickUpTempLat = +e.target.getLatLng().lat.toFixed(7);
                this.pickUpTempLng = +e.target.getLatLng().lng.toFixed(7);
                this.updateTempAddress();
            });
        }

        this.pickUpMap.on('click', (e: any) => {
            this.pickUpTempLat = +e.latlng.lat.toFixed(7);
            this.pickUpTempLng = +e.latlng.lng.toFixed(7);
            if (this.pickUpMarker) {
                this.pickUpMarker.setLatLng([this.pickUpTempLat, this.pickUpTempLng]);
            } else {
                this.pickUpMarker = L.marker([this.pickUpTempLat, this.pickUpTempLng], { draggable: true, icon: this.pickUpPinIcon() }).addTo(this.pickUpMap);
                this.pickUpMarker.on('dragend', (ev: any) => {
                    this.pickUpTempLat = +ev.target.getLatLng().lat.toFixed(7);
                    this.pickUpTempLng = +ev.target.getLatLng().lng.toFixed(7);
                    this.updateTempAddress();
                });
            }
            this.updateTempAddress();
        });
    }

    onConfirmPickUpLocation() {
        const label = `${this.pickUpTempLat?.toFixed(5)}, ${this.pickUpTempLng?.toFixed(5)}`;
        if (this.pickUpMapTargetRow) {
            this.pickUpMapTargetRow.pickUpLatitude = this.pickUpTempLat;
            this.pickUpMapTargetRow.pickUpLongitude = this.pickUpTempLng;
        } else {
            this.pickUpLatitude = this.pickUpTempLat;
            this.pickUpLongitude = this.pickUpTempLng;
        }
        this.onClosePickUpMap();
    }

    onClearPickUpLocation() {
        // 1. Clear the temporary map variables
        this.pickUpTempLat = null;
        this.pickUpTempLng = null;

        // 2. Remove the marker from the Leaflet map
        if (this.pickUpMarker) {
            this.pickUpMarker.remove();
            this.pickUpMarker = null;
        }

        // 3. IMPORTANT: Update the actual data row so the change persists
        if (this.pickUpMapTargetRow) {
            this.pickUpMapTargetRow.pickUpLatitude = null;
            this.pickUpMapTargetRow.pickUpLongitude = null;
        } else {
            // If you're adding a new row (not editing an existing one)
            this.pickUpLatitude = null;
            this.pickUpLongitude = null;
        }
    }

    onClosePickUpMap() {
        $('#pickUpMapDialog').modal('hide');
        if (this.pickUpMap) { this.pickUpMap.remove(); this.pickUpMap = null; this.pickUpMarker = null; }
    }

    onClick_OpenPickUpInGoogleMaps(row: ContainerModel) {
        const url = `https://www.google.com/maps/search/?api=1&query=${row.pickUpLatitude},${row.pickUpLongitude}`;
        window.open(url, '_blank');
    }

    onClick_OpenPickUpNewRowInGoogleMaps() {
        const url = `https://www.google.com/maps/search/?api=1&query=${this.pickUpLatitude},${this.pickUpLongitude}`;
        window.open(url, '_blank');
    }

    onClick_ClearNewPickUpLocation() {
        this.pickUpLatitude = null;
        this.pickUpLongitude = null;
    }

    onClick_ClearPickUpRowLocation(row: ContainerModel) {
        if (row) {
            // Reset the coordinates and location label for this specific row
            row.pickUpLatitude = null;
            row.pickUpLongitude = null;
        }
    }


}
