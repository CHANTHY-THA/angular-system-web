import { PreData } from 'src/app/model/pre.data';
export class CarrierModel {
    ID: number
    name: string = "N/A"
    company: string
    position = ''
    fax: string = ''
    handPhone: string = ''
    telephone = ''
    email: string
    address: string = ''
    description: string = ''
    website: string = ''
    create: Date
    status: number
    iata: string
    code: string
    typeID: number
    type?: PreData
}