import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { BaseService } from '../base.service';
import { HttpClient } from '@angular/common/http';
import { Api } from '../../utilities/api';
import { ResponseBody } from '../../utilities/responsebody';
import { JWTHelper } from 'src/app/utilities/jwt';
import { FleetBizPartnerModel } from 'src/app/model/fleet_bizPartner';
import { FileUploadModel } from 'src/app/model/file_upload.model';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class FileUploadService extends BaseService {

  constructor(
    private http: HttpClient,
    router: Router,
    jwtService: JWTHelper
  ) { super(router, jwtService); }

  saveMultipleFiles(files: File[], serviceID: string, pathName: string): Observable<ResponseBody<any>> {
    const formData = new FormData();

    files.forEach((file) => {
      formData.append('files', file, file.name);
    });
    // Append serviceID once
    formData.append('serviceID', serviceID);
    formData.append('pathName', pathName);
    return this.http.post<ResponseBody<any>>(Api.saveFilesUpload, formData);
  }

  getFilesByServiceID(serviceID: string): Observable<ResponseBody<any>> {
    return this.http.get<ResponseBody<any>>(`${Api.getFilesByServiceID}/${serviceID}`);
  }

  removeFilesByID(ID: number): Observable<ResponseBody<any>> {
    return this.http.post<ResponseBody<any>>(Api.removeFilesByID, { ID: ID });
  }

  getFilesUploadByName(pathName: string, fileName: string) {
    return this.http.get(Api.getFilesUploadByName, {
      params: {
        pathName,
        fileName
      },
      responseType: 'blob'
    });
  }


}
