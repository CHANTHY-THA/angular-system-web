export class FileUploadModel {
    ID?: number;
    serviceID: string;
    fileName: string;
    pathName: string;
    size: number;
    created: Date;
    file?: File;
    url?: string;
}
