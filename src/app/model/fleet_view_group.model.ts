import { FleetViewModel } from "./fleet_view.model";

export class FleetViewGroupModel {
    ID: number;
    fleetViewID: number;
    header: string;
    isView: boolean = false;
    status: number;
    created: Date;
    fleet?: FleetViewModel
}