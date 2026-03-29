import { GroupModel } from './group.model';
import { OfficeModel } from './office.model';
import { PreData } from './pre.data';
export class UserModel {
    ID: number;
    userName: string = "";
    password: string = "";
    userImage: string = "";
    firstName: string = "";
    lastName: string = "";
    gender: string = "Male"; // male else female
    dob: Date;
    nationalIDCard: string = "";
    email: string = "";
    personalEmail: string;
    telephone1: string;
    telephone2: string;
    city: string = "NA";
    province: string = "NA";
    district: string = "NA";
    commune: string = "NA";
    village: string = "NA";
    homeNo: string = "NA";
    streetNo: string = "NA";
    lengthOfService: string;
    positionID: string;
    dateJoined: Date;
    groupID: number;
    created: Date;
    isActive: number;
    group: GroupModel;
    position: PreData;
    office: OfficeModel;
    officeID: number;
    signatureName: String;
    expirationDate: Date;
    neverExpiredPassword: boolean = false;
}