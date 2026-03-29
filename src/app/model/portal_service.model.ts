import { PortalServiceItemModel } from "./partner_service_item.model";

export class PortalServiceModel {
  ID: number;
  partnerPortalID: number;
  portalTemplateID: number;
  sopID: number;
  cost: number = 0;
  quantity: number = 1;
  description: string;
  type: string;
  isFlexible: boolean = false;
  createdDate: Date;
  isActive: boolean;
  serviceOperation?: PortalServiceItemModel;
  editing: boolean;
}
