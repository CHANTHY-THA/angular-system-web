import { CostServiceItemModel } from "./cost_service_item.model";

export class CostServiceModel {
  ID: number;
  costID: number;
  costServiceItemID: number;
  amount: number;
  remark: string;
  createdDate: Date;
  isActive: boolean = true;
  editing: boolean = false;
  costServiceItem?: CostServiceItemModel;
}
