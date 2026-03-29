import { CustomerModel } from "./customer.model";
import { BusinessPartnerModel } from "./businesspartner.model";
import { TruckModel } from "./truck.model";
import { PreData } from './pre.data';
import { CarrierModel } from "./carrier.model";
import { UserModel } from './user.model';
import { PortModel } from "./port.model";
import { ContainerModel } from './container.model';
import { BillingModuleRequest } from "./billing.model";
import { SubCustomerModel } from "./sub_customer.model";
import { DutyTaxModel } from "./duty_tax.model";
import { ThcRequestModuleRequest } from "./thcRequest.model";

export class BookingModel {
  ID: number
  operationID: number
  CKSNFile: string
  clientName: String
  fileTypeID: Number
  customerID: number // customer
  shipperExporterSellerID: number
  consigneeID: number
  notifyPartyID: number
  containerNo: String
  containerSize: String // predata use value only
  statusCargo: number
  BLNo: String
  //  lclID:number
  lcl: boolean = false
  mbl: string = "N/A"
  hbl: string = "N/A"
  bookingNumber: string = "N/A"
  quantity: number
  gw: String
  cbm: String
  dimension: String = "N/A"
  commodity: string = "N/A"
  selling: number
  agentID: number // businessPartner
  borderID: number // predata
  portID: number // port  model
  brokerID: number // broker
  broker2ID: number // broker
  modeID: number  // predata
  incotermID: number //predata
  permitByID: number //predata
  carrierID: number // carrier

  polID: number   // predata
  etdPOL: Date

  podID: number  // predata
  etaPOD: Date

  vassel: String

  // distinationID:number
  etaDestination: Date

  ETABorder: Date
  ETAPNH: Date
  ETAPort: Date

  docRLS: Date
  docBroker: Date
  clearance: Date

  bookingTruck: Date
  dateIssue: Date
  dem: number = 0
  demDue: Date
  demFreeLeft: number
  combileDetWithDem: boolean = false

  // CNEE:String

  finalDestination: String

  deliveryContactName: String
  deliveryAddress: String
  deliveryContactPhone1: String
  deliveryContactPhone2: String
  deliveryTimeArrival: Date

  billingInfo: String
  billTypeID: number
  contractNo: String
  remarks: string
  // finalDistination:String
  docSubmitDate: Date
  docRLSDate: Date
  docBrokerDate: Date

  truckID: number
  extraDeliveryFee: number
  dlv: String
  MTBorder: Date
  MTNotifyAgent: Date
  agentPickUp: Date

  det = 0
  detDue: Date = null
  detFreeLeft: number

  createDate: String;
  bookingStatusID: number
  isActive: number

  shipperExporterSeller?: CustomerModel
  customer?: CustomerModel
  consignee?: CustomerModel
  notifyParty?: CustomerModel

  truck?: TruckModel
  businessPartner?: BusinessPartnerModel
  carrier?: CarrierModel
  port?: PortModel
  border?: PreData
  // broker?:BrokerModel
  broker?: BusinessPartnerModel
  broker2?: BusinessPartnerModel
  mode?: PreData
  // pol?:PreData
  // pod?:PreData
  pol?: PortModel
  pod?: PortModel
  incoterm?: PreData
  permitBy?: PreData
  // distination:PreData
  billType?: PreData
  operation?: UserModel
  container?: ContainerModel[] = []
  modify_by: any
  modify_date: Date
  bookingremark: string
  billing?: BillingModuleRequest[] = []
  subCustomer?: SubCustomerModel[] = []
  dutyTax?: DutyTaxModel[] = []
  carrierTHC?: ThcRequestModuleRequest[] = []
  fileType?: PreData
  jobNumber: string = "N/A";
  isBuyDutyTax: boolean = false;
  isBuyDutyTaxType: boolean = false;
  isDownload: boolean = false;
}

