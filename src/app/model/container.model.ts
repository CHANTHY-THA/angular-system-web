import { PreData } from "./pre.data";
import { TruckModel } from './truck.model';
import { BookingModel } from './booking.model';
import { UserModel } from './user.model';
import { MultipleDelivery } from "./multipleDelivery.model";
import { BusinessPartnerModel } from "./businesspartner.model";
import { ContainerDieselModel } from "./container_diesel.model";
import { ContainerCostModel } from "./container_cost.model";

export class ContainerModel {
    ID: number
    containerNo: string
    containerSize: string
    containerStatusID: number
    gw: number
    gwUnitTypeID: number
    cbm: number
    cbmUnitTypeID: number
    quantity: number
    quantityUnitTypeID: number
    quantityUnitTypeDescription: String
    bookingID: number
    customerToReceive: String
    customerReceiveContact: String
    destination: String
    deliveryDate: Date
    clearanceDate: Date
    truckID: number
    bizPartnerID: number
    plateNumber: string
    brand: string
    model: string
    driverName: String
    driverTel: String
    driverID: number
    containerStatus: PreData
    extraDeliveryFee: number
    dlv: String
    etaborderDate: Date
    pickUpDate: any
    pickUpFrom: String
    emptyReturn: Date
    ladenDepo: String
    emptyDepo: String
    preladenDepo: String
    preemptyDepo: String
    emptyNotifyAgent: Date
    agentPickUpEmpty: Date
    isActive: number = 1
    // det:number
    demDue: Date
    detDue: Date
    detFreeLeft: number
    driver: UserModel
    truck: TruckModel
    bizpartner: BusinessPartnerModel
    // driver:UserModel
    active: number
    created: Date
    booking: BookingModel
    cbmUnitType: PreData
    gwUnitType: PreData
    quantityUnitType: PreData
    multiDelivery?: MultipleDelivery[] = []
    key: string
    modify_by: any
    modify_date: any
    bookingFile: any
    editing: boolean = false
    trailerNo: string
    freightNo: string
    truckHandle: boolean = true;
    serviceID: string
    diesel?: ContainerDieselModel[] = [];
    cost: ContainerCostModel;

    pickUpLatitude: number;
    pickUpLongitude: number;
}