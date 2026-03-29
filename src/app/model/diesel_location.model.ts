import { PreData } from "./pre.data";

export class DieselLocationModel {
  ID: number;
  borderID: number;
  location: string;
  litter: number;
  modify_by: string;
  isActive: boolean = true;
  createdDate: Date;
  editing: boolean = false;
  border?: PreData
}
