import { FleetViewGroupModel } from "./fleet_view_group.model";
import { PageModel } from "./page.model";
import { UserModel } from "./user.model";

export class FleetViewModel {
    ID: number;
    userID: number;
    pageID: number;
    status: number;
    created: Date;
    user?: UserModel
    page?: PageModel
    fleetGroup?: FleetViewGroupModel[] = [];
}